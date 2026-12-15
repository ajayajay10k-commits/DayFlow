import { z } from 'zod'

const categories = [
  'Physical health',
  'Mental wellness',
  'Memory improvement',
  'Learning and education',
  'Fitness',
  'Personal development',
]

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}, 'Enter a valid calendar date.')

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase())
const password = z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be no more than 72 UTF-8 bytes.')

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email,
  password,
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be no more than 72 UTF-8 bytes.'),
})

export const habitSchema = z.object({
  name: z.string().trim().min(1).max(70),
  description: z.string().trim().max(180).default(''),
  category: z.enum(categories),
  color: z.string().regex(/^#[\da-fA-F]{6}$/).default('#49a88f'),
})

export const completionSchema = z.object({ completed: z.boolean() })

export const habitUpdateSchema = habitSchema.partial().refine((value) => Object.keys(value).length > 0, 'Provide at least one habit field to update.')

export const dateSchema = isoDate

export const monthSchema = z.string().regex(/^\d{4}-\d{2}$/).refine((value) => {
  const [year, month] = value.split('-').map(Number)
  return month >= 1 && month <= 12 && year >= 1000 && year <= 9999
}, 'Enter a valid month.')
