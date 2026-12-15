import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'
import { createPrismaClient } from '../db.js'

const prisma = createPrismaClient()
const app = createApp(prisma)
const signup = { name: 'Dayflow Learner', email: 'learner@example.com', password: 'a-long-test-password-12' }

beforeEach(async () => {
  await prisma.completion.deleteMany()
  await prisma.habit.deleteMany()
  await prisma.user.deleteMany()
})

afterAll(async () => { await prisma.$disconnect() })

describe('DayFlow REST API', () => {
  it('protects personal data until the visitor signs in', async () => {
    const response = await request(app).get('/api/dashboard')
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  it('registers a user, creates a habit, records a completion, and returns dashboard progress', async () => {
    const agent = request.agent(app)
    const registration = await agent.post('/api/auth/register').send(signup)

    expect(registration.status).toBe(201)
    expect(registration.body.user.email).toBe(signup.email)
    expect(registration.headers['set-cookie'][0]).toContain('HttpOnly')

    const habitResponse = await agent.post('/api/habits').send({ name: 'Morning walk', category: 'Fitness' })
    expect(habitResponse.status).toBe(201)
    const habitId = habitResponse.body.habit.id
    const date = '2026-12-15'

    const completion = await agent.put(`/api/habits/${habitId}/completions/${date}`).send({ completed: true })
    expect(completion.body.completed).toBe(true)

    const dashboard = await agent.get(`/api/dashboard?date=${date}`)
    expect(dashboard.status).toBe(200)
    expect(dashboard.body.summary).toMatchObject({ total: 1, completed: 1, percent: 100 })
    expect(dashboard.body.habits[0].current).toBe(1)
  })

  it('does not let one account access another account’s habits', async () => {
    const owner = request.agent(app)
    await owner.post('/api/auth/register').send(signup)
    const habit = await owner.post('/api/habits').send({ name: 'Private walk', category: 'Fitness' })
    const otherUser = request.agent(app)
    await otherUser.post('/api/auth/register').send({ ...signup, email: 'another@example.com' })

    const response = await otherUser.delete(`/api/habits/${habit.body.habit.id}`)
    expect(response.status).toBe(404)
  })

  it('allows a signed-in user to edit and delete their habit', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(signup)
    const created = await agent.post('/api/habits').send({ name: 'Morning walk', category: 'Fitness' })
    const updated = await agent.patch(`/api/habits/${created.body.habit.id}`).send({ name: 'Evening walk' })
    expect(updated.status).toBe(200)
    expect(updated.body.habit.name).toBe('Evening walk')

    const deleted = await agent.delete(`/api/habits/${created.body.habit.id}`)
    expect(deleted.status).toBe(204)
    expect((await agent.get('/api/habits')).body.habits).toHaveLength(0)
  })

  it('signs in with the saved account and clears the session on logout', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(signup)
    const login = await agent.post('/api/auth/login').send({ email: signup.email, password: signup.password })
    expect(login.status).toBe(200)
    expect((await agent.get('/api/auth/me')).body.user.email).toBe(signup.email)

    await agent.post('/api/auth/logout')
    expect((await agent.get('/api/dashboard')).status).toBe(401)
  })

  it('returns monthly completion totals for the calendar', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(signup)
    const habit = await agent.post('/api/habits').send({ name: 'Read', category: 'Learning and education' })
    await agent.put(`/api/habits/${habit.body.habit.id}/completions/2026-12-15`).send({ completed: true })

    const response = await agent.get('/api/analytics/month?month=2026-12')
    expect(response.status).toBe(200)
    expect(response.body.days.find((day) => day.date === '2026-12-15')).toMatchObject({ completed: 1, total: 1, percent: 100 })
  })

  it('rejects invalid registration data with a useful validation response', async () => {
    const response = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short' })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
