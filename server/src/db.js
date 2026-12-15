import 'dotenv/config'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient } from '@prisma/client'

export function createPrismaClient() {
  const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL })
  return new PrismaClient({ adapter })
}

export const prisma = createPrismaClient()
