import { Router } from "express";
import { db } from "../db";
import { AppError } from "../errors";
import { sendOk } from "../response";
import { changeStatusSchema, friendIdSchema, friendRequestSchema, pageSchema } from "../Schema/friendSchemas";

// Mounted behind requireAuth in app.ts, so res.locals.userId is always set here.
export const friendRouter = Router()

const FRIENDS_PER_PAGE = 10

// Body: { username }, the exact username in any letter case.
friendRouter.post('/friend-req', async(req, res)=>{
    const result = friendRequestSchema.safeParse(req.body)
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message)
    }
    const userId = res.locals.userId

    const {rows: users} = await db.query(
        "select id from users where lower(username) = lower($1)",
        [result.data.username],
    )
    if(!users[0]){
        throw new AppError(404, "user_not_found", "That user doesn't exist")
    }
    const friendId = users[0].id
    if(friendId === userId){
        throw new AppError(400, "self_request", "You can't send a friend request to yourself")
    }

    const {rows} = await db.query(`
        select status from friendships
        where (requester_id=$1 and addressee_id=$2) or (requester_id=$2 and addressee_id=$1)
    `, [userId, friendId])
    if(rows[0]?.status === 'accepted'){
        throw new AppError(409, "already_friends", "You are already friends")
    }
    if(rows[0]){
        throw new AppError(409, "request_exists", "There is already a pending request between you")
    }

    try {
        await db.query(`
            insert into friendships(requester_id, addressee_id)
            values($1, $2)
        `, [userId, friendId])
    } catch (err: any) {
        // Both players sent a request at the same moment: the unique index lets only one in.
        if(err.code === "23505" && err.constraint === "friendships_pair_unique"){
            throw new AppError(409, "request_exists", "There is already a pending request between you")
        }
        // The account was deleted just after we looked it up.
        if(err.code === "23503" && err.constraint === "friendships_addressee_id_fkey"){
            throw new AppError(404, "user_not_found", "That user doesn't exist")
        }
        throw err
    }
    sendOk(res, {"message":"Friend Request Sent Successfully"}, 201)
})

// Pending requests, newest first: the ones I received and the ones I sent.
friendRouter.get('/requests', async(_req, res)=>{
    const userId = res.locals.userId
    // The join finds "the other user" of each request, so one query gets every username.
    const {rows} = await db.query(`
        select u.id, u.username, f.created_at, f.addressee_id = $1 as is_received
        from friendships f
        join users u on u.id = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
        where (f.requester_id = $1 or f.addressee_id = $1) and f.status = 'pending'
        order by f.created_at desc, f.id desc
    `, [userId])
    const toRequest = (row: any)=>({id: row.id, username: row.username, created_at: row.created_at})
    sendOk(res, {
        received: rows.filter((row)=>row.is_received).map(toRequest),
        sent: rows.filter((row)=>!row.is_received).map(toRequest),
    })
})


friendRouter.delete('/friend-req/:id', async(req, res)=>{
    const result = friendIdSchema.safeParse(req.params)
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message)
    }
    const {rows} = await db.query(`
        delete from friendships
        where requester_id=$1 and addressee_id=$2 and status='pending'
        returning id
    `, [res.locals.userId, result.data.id])
    if(!rows[0]){
        throw new AppError(404, "request_not_found", "Friend request doesn't exist")
    }
    sendOk(res, {"message":"Friend Request Cancelled"})
})


friendRouter.patch('/change-status/:id/:status', async(req, res)=>{
    const result = changeStatusSchema.safeParse(req.params)
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message)
    }
    const {id: requesterId, status} = result.data
    const userId = res.locals.userId

    const sql = status === 'accepted'
        ? `update friendships
           set status = 'accepted', accepted_at = now()
           where requester_id=$1 and addressee_id=$2 and status='pending'
           returning id`
        : `delete from friendships
           where requester_id=$1 and addressee_id=$2 and status='pending'
           returning id`
    const {rows} = await db.query(sql, [requesterId, userId])
    if(!rows[0]){
        throw new AppError(404, "request_not_found", "Friend request doesn't exist")
    }

    sendOk(res, {
        "message": status === 'accepted' ? "Friend Request Accepted Successfully" : "Request Rejected"
    })
})

friendRouter.delete('/remove-friend/:id', async(req, res)=>{
    const result = friendIdSchema.safeParse(req.params)
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message)
    }
    const {rows} = await db.query(`
        delete from friendships
        where ((requester_id=$1 and addressee_id=$2) or (requester_id=$2 and addressee_id=$1))
            and status='accepted'
        returning id
    `, [res.locals.userId, result.data.id])
    if(!rows[0]){
        throw new AppError(404, "friend_not_found", "You are not friends with that user")
    }
    sendOk(res, {"message":"Friend Removed"})
})

// One page of friends with their usernames, newest first. ?page=2 for the next ones.
friendRouter.get('/get-friends', async(req, res)=>{
    const result = pageSchema.safeParse(req.query)
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message)
    }
    const {page} = result.data
    // Asks for one row more than a page: if it comes back, there is a next page.
    const {rows} = await db.query(`
        select u.id, u.username, f.accepted_at
        from friendships f
        join users u on u.id = case when f.requester_id = $1 then f.addressee_id else f.requester_id end
        where (f.requester_id = $1 or f.addressee_id = $1) and f.status = 'accepted'
        order by f.accepted_at desc, f.id desc
        limit $2 offset $3
    `, [res.locals.userId, FRIENDS_PER_PAGE + 1, (page - 1) * FRIENDS_PER_PAGE])
    sendOk(res, {
        "Friends": rows.slice(0, FRIENDS_PER_PAGE),
        page,
        has_next: rows.length > FRIENDS_PER_PAGE,
        "message":"Friends Fetched Successfully"
    })
})
