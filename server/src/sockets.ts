import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'
import { readAccessToken } from './utils/tokens'
import { db } from './db'
import { AppError } from './errors'
import { createRoom, findRoom, getRoom, joinRoom, leaveRoom, type Player, type Room } from './rooms'
import { addTurn, getMatchPlayers, removePlayer, startMatch } from './match'
import { directionSchema, rulesSchema, skinSchema } from './Schema/matchSchemas'
import { sanitizeOnlineRules } from '@web/lib/engine'



function getCookie(header: string | undefined, name: string) {
  const pair = header?.split('; ').find((part) => part.startsWith(`${name}=`))
  return pair?.slice(name.length + 1)
}


function answer(reply: unknown, action: () => unknown) {
  if (typeof reply !== 'function') return
  try {
    reply({ success: true, data: action() })
  } catch (err) {
    if (err instanceof AppError) {
      reply({ success: false, error: { code: err.code, message: err.message } })
    } else {
      console.error(err)
      reply({ success: false, error: { code: 'internal_error', message: 'Something went wrong' } })
    }
  }
}

const tabsOf = (userId: string) => `user:${userId}` // Socket.IO room with only this player's connections

let gameServer: Server | undefined

/** After a logout: closes the player's connection. A device that is still logged in connects again. */
export function endGameConnection(userId: string) {
  gameServer?.in(tabsOf(userId)).emit('session:ended')
  gameServer?.in(tabsOf(userId)).disconnectSockets()
}

export function startSockets(httpServer: HttpServer, graceMs = 5000) {
    const away = new Map<string, NodeJS.Timeout>() // user id -> timer that removes them

    const io = new Server(httpServer, {
        cors: { 
            origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', 
            credentials: true 
        },
    })
    gameServer = io

    io.use(async(socket, next)=>{
        const token = getCookie(socket.handshake.headers.cookie, 'access_token')
        if(!token) return next(new Error('not_logged_in'))
        try{
            socket.data.userId = readAccessToken(token)
        }
        catch{
            return next(new Error('invalid_token'))
        }

        try {
            const { rows } = await db.query('SELECT username FROM users WHERE id = $1', [socket.data.userId])
            if (rows.length === 0) return next(new Error('invalid_token'))
            socket.data.username = rows[0].username
        } catch {
            return next(new Error('server_error'))
        }
        next()  
        
    })

    io.on('connection', (socket)=>{
        
        const player:Player = {userId:socket.data.userId, username:socket.data.username, skin:'classic'}

        function enter(room:Room){
            socket.data.roomCode = room.code
            socket.join(room.code)
            io.to(room.code).emit('room:update', room)
        }

        function leave(){
            const code = socket.data.roomCode;
            if(!code) return
            socket.data.roomCode = undefined
            socket.leave(code)
            removePlayer(code, player.userId)
            const room = leaveRoom(code, player.userId)
            if(room) io.to(room.code).emit('room:update', room)
        }


        /** The room this player hosts, if its rules may change or a match may start now. */
        function hostedLobby():Room{
            const code = socket.data.roomCode
            const room = code? getRoom(code):undefined
            if(!room) throw new AppError(409, 'not_in_room', 'Join a room first')
            if(room.hostId !== player.userId) throw new AppError(403, 'not_host', 'Only the host can do this')
            if(room.status === 'playing') throw new AppError(409, 'match_running', 'The match has already started')
            return room
        }

        // The newest tab takes over: close this player's older connection.
        const myTabs = tabsOf(player.userId)
        io.in(myTabs).disconnectSockets()
        socket.join(myTabs)

        // Back in time: cancel the timer and take the old place again.
        clearTimeout(away.get(player.userId))
        away.delete(player.userId)
        const oldRoom = findRoom(player.userId)
        if (oldRoom) {
            enter(oldRoom)
            const players = getMatchPlayers(oldRoom.code)
            if (players) socket.emit('match:players', players)
        }

        socket.on('room:create', (reply)=>{
            answer(reply, ()=>{
                leave()
                const room = createRoom(player)
                enter(room)
                return room
            })
        })

        socket.on('room:join', (code, reply)=>{
            answer(reply, ()=>{
                if(typeof(code) !== 'string') throw new AppError(400, 'validation_failed', "Enter a valid room code")
                const room = joinRoom(player, code)
                if(socket.data.roomCode !== room.code) leave()
                enter(room)
                return room
            })
        })

        socket.on('room:leave', (reply)=>{
            answer(reply, leave)
        })


        socket.on('room:rules', (data, reply)=>{
            answer(reply, ()=>{
                const room = hostedLobby()
                const rules = rulesSchema.safeParse(data)
                if(!rules.success) throw new AppError(400, 'validation_failed', 'These rules are not valid')
                room.rules = sanitizeOnlineRules(rules.data)
                io.to(room.code).emit('room:update', room)
            })
        })

        socket.on('player:skin', (data, reply)=>{
            answer(reply, ()=>{
                const skin = skinSchema.safeParse(data)
                if(!skin.success) throw new AppError(400, 'validation_failed', 'Unknown skin')
                // After a reconnect, the place in the room is still the old player object.
                const room = findRoom(player.userId)
                const seat = room?.players.find((p)=>p.userId === player.userId)
                const changed = seat?.skin !== skin.data
                player.skin = skin.data
                if(!room || !seat || !changed) return
                seat.skin = skin.data
                io.to(room.code).emit('room:update', room)
            })
        })

        socket.on('match:start', (reply)=>{
            answer(reply, ()=>{
                const room = hostedLobby()
                if (room.players.length < 2) throw new AppError(409, 'not_enough_players', 'You need at least 2 players')
                void startMatch(io, room)
            })
        })

        socket.on('match:turn', (data)=>{
            const dir = directionSchema.safeParse(data)
            const code = socket.data.roomCode
            if(dir.success && code) addTurn(code, player.userId, dir.data)
        })

        socket.on('disconnect', () => {
            if (!socket.data.roomCode) return
            const timer = setTimeout(() => {
                away.delete(player.userId)
                leave()
            }, graceMs)
            away.set(player.userId, timer)
        })

    })

    
    return io
}

