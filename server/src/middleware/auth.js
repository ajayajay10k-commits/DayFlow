import jwt from 'jsonwebtoken'
import { config } from '../config.js'

export const authCookieName = 'dayflow_session'

export function issueSession(response, userId) {
  const token = jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d', issuer: 'dayflow' })
  response.cookie(authCookieName, token, {
    httpOnly: true,
    secure: config.production,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })
}

export function clearSession(response) {
  response.clearCookie(authCookieName, {
    httpOnly: true,
    secure: config.production,
    sameSite: 'lax',
    path: '/',
  })
}

export function requireAuth(request, _response, next) {
  const token = request.cookies?.[authCookieName]
  if (!token) return next(unauthorized())

  try {
    const payload = jwt.verify(token, config.jwtSecret, { issuer: 'dayflow' })
    request.userId = payload.sub
    return next()
  } catch {
    return next(unauthorized())
  }
}

function unauthorized() {
  const error = new Error('Please sign in to continue.')
  error.status = 401
  error.code = 'UNAUTHORIZED'
  return error
}
