import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { clearSession, issueSession, requireAuth } from '../middleware/auth.js'
import { calculateStreaks, getWeekDates } from '../lib/dates.js'
import { completionSchema, dateSchema, habitSchema, habitUpdateSchema, loginSchema, monthSchema, registerSchema } from '../validation.js'

const parse = (schema, value) => schema.parse(value)
const publicUser = ({ id, name, email }) => ({ id, name, email })

export function createApiRouter(prisma) {
  const router = Router()
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false })
  router.get('/health', (_request, response) => response.json({ status: 'ok' }))

  router.post('/auth/register', authLimiter, async (request, response) => {
    const input = parse(registerSchema, request.body)
    const passwordHash = await bcrypt.hash(input.password, 12)
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash },
      select: { id: true, name: true, email: true },
    })
    issueSession(response, user.id)
    response.status(201).json({ user })
  })

  router.post('/auth/login', authLimiter, async (request, response) => {
    const input = parse(loginSchema, request.body)
    const user = await prisma.user.findUnique({ where: { email: input.email } })
    const passwordMatches = user && await bcrypt.compare(input.password, user.passwordHash)
    if (!passwordMatches) {
      const error = new Error('Email or password is incorrect.')
      error.status = 401
      error.code = 'INVALID_CREDENTIALS'
      throw error
    }
    issueSession(response, user.id)
    response.json({ user: publicUser(user) })
  })

  router.post('/auth/logout', (_request, response) => {
    clearSession(response)
    response.status(204).end()
  })

  router.get('/auth/me', requireAuth, async (request, response) => {
    const user = await prisma.user.findUnique({ where: { id: request.userId }, select: { id: true, name: true, email: true } })
    if (!user) return response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Please sign in again.' } })
    response.json({ user })
  })

  router.use(requireAuth)

  router.get('/habits', async (request, response) => {
    const habits = await prisma.habit.findMany({
      where: { userId: request.userId, archived: false },
      orderBy: { createdAt: 'asc' },
      include: { completions: { orderBy: { date: 'desc' } } },
    })
    response.json({ habits })
  })

  router.post('/habits', async (request, response) => {
    const input = parse(habitSchema, request.body)
    const habit = await prisma.habit.create({ data: { ...input, userId: request.userId } })
    response.status(201).json({ habit })
  })

  router.patch('/habits/:habitId', async (request, response) => {
    const input = parse(habitUpdateSchema, request.body)
    const result = await prisma.habit.updateMany({
      where: { id: request.params.habitId, userId: request.userId, archived: false },
      data: input,
    })
    if (result.count === 0) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Habit not found.' } })
    const habit = await prisma.habit.findUnique({ where: { id: request.params.habitId }, include: { completions: true } })
    response.json({ habit })
  })

  router.delete('/habits/:habitId', async (request, response) => {
    const result = await prisma.habit.deleteMany({ where: { id: request.params.habitId, userId: request.userId } })
    if (result.count === 0) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Habit not found.' } })
    response.status(204).end()
  })

  router.put('/habits/:habitId/completions/:date', async (request, response) => {
    const date = parse(dateSchema, request.params.date)
    const { completed } = parse(completionSchema, request.body)
    const habit = await prisma.habit.findFirst({ where: { id: request.params.habitId, userId: request.userId, archived: false }, select: { id: true } })
    if (!habit) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Habit not found.' } })

    if (completed) {
      await prisma.completion.upsert({
        where: { habitId_date: { habitId: habit.id, date } },
        create: { habitId: habit.id, date },
        update: {},
      })
    } else {
      await prisma.completion.deleteMany({ where: { habitId: habit.id, date } })
    }
    response.json({ habitId: habit.id, date, completed })
  })

  router.get('/dashboard', async (request, response) => {
    const today = request.query.date ? parse(dateSchema, request.query.date) : new Date().toISOString().slice(0, 10)
    const habits = await prisma.habit.findMany({
      where: { userId: request.userId, archived: false },
      orderBy: { createdAt: 'asc' },
      include: { completions: { orderBy: { date: 'desc' } } },
    })
    const weekDates = getWeekDates(today)
    const items = habits.map((habit) => {
      const dates = habit.completions.map((completion) => completion.date)
      return { ...habit, completedToday: dates.includes(today), ...calculateStreaks(dates, today) }
    })
    const week = weekDates.map((date) => ({
      date,
      completed: habits.reduce((count, habit) => count + Number(habit.completions.some((item) => item.date === date)), 0),
    }))
    const completedToday = items.filter((habit) => habit.completedToday).length
    response.json({
      date: today,
      habits: items,
      summary: {
        total: habits.length,
        completed: completedToday,
        percent: habits.length ? Math.round((completedToday / habits.length) * 100) : 0,
        activeStreaks: items.filter((habit) => habit.current > 0).length,
      },
      week,
    })
  })

  router.get('/analytics/month', async (request, response) => {
    const month = parse(monthSchema, String(request.query.month || new Date().toISOString().slice(0, 7)))
    const start = `${month}-01`
    const [year, monthNumber] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
    const end = `${month}-${String(daysInMonth).padStart(2, '0')}`
    const habits = await prisma.habit.findMany({
      where: { userId: request.userId, archived: false },
      select: { id: true, completions: { where: { date: { gte: start, lte: end } }, select: { date: true } } },
    })
    const days = Array.from({ length: daysInMonth }, (_, index) => {
      const date = `${month}-${String(index + 1).padStart(2, '0')}`
      const completed = habits.reduce((count, habit) => count + Number(habit.completions.some((item) => item.date === date)), 0)
      return { date, completed, total: habits.length, percent: habits.length ? Math.round(completed / habits.length * 100) : 0 }
    })
    response.json({ month, days })
  })

  return router
}
