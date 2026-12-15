import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { createApiRouter } from './routes/api.js'
import { errorHandler, notFound } from './middleware/errors.js'

export function createApp(prisma) {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: config.clientOrigin, credentials: true }))
  app.use(express.json({ limit: '20kb' }))
  app.use(cookieParser())
  app.use('/api', createApiRouter(prisma))
  app.use('/api', notFound)
  if (config.production) {
    const clientDist = resolve(dirname(fileURLToPath(import.meta.url)), '../../client/dist')
    app.use(express.static(clientDist, { maxAge: '1h' }))
    app.get(/.*/, (request, response, next) => {
      if (request.method === 'GET' && request.accepts('html')) return response.sendFile(resolve(clientDist, 'index.html'))
      return next()
    })
  }
  app.use(notFound)
  app.use(errorHandler)
  return app
}
