import { app } from './app'
import { startSockets } from './sockets'

const port = Number(process.env.PORT ?? 4000)

const httpServer = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`)
})

startSockets(httpServer)
