import 'dotenv/config'
import { mkdir, open } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const connectionString = process.env.DATABASE_URL
if (!connectionString?.startsWith('file:')) {
  throw new Error('DATABASE_URL must use a file: SQLite URL for this project.')
}

const databasePath = resolve(process.cwd(), connectionString.slice('file:'.length).split('?')[0])
await mkdir(dirname(databasePath), { recursive: true })
const databaseFile = await open(databasePath, 'a')
await databaseFile.close()
