// The one live connection to our server, used by online matches. The browser sends the login
// cookies when it connects, and the server checks them once (server/src/sockets.ts).

import { io } from "socket.io-client"
import { API_URL } from "./client"

/** Does nothing until a screen calls `connect()`. */
export const gameSocket = io(API_URL, { withCredentials: true, autoConnect: false })

/** The server refused the login. Any other connection error means it can't be reached. */
export const isLoginError = (err: Error) => err.message === "not_logged_in" || err.message === "invalid_token"
