// بيعمل الجداول الناقصة في Turso من prisma/schema.prisma (بيشتغل مع كل build على Vercel).
// آمن: بيستخدم IF NOT EXISTS، فمش بيلمس جداول أو بيانات موجودة.
// ملحوظة: مش بيعدّل أعمدة جداول موجودة — لو غيّرت جدول قديم لازم migration يدوي.
import { execSync } from 'node:child_process'
import { createClient } from '@libsql/client'

const url =
  process.env.TURSO_DATABASE_URL ||
  (process.env.DATABASE_URL?.startsWith('libsql:') ? process.env.DATABASE_URL : '')

if (!url) {
  console.log('[turso-sync] مفيش رابط Turso — تخطّي')
  process.exit(0)
}

const sql = execSync(
  'prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script',
  { encoding: 'utf8' },
)

const statements = sql
  .replace(/CREATE TABLE "/g, 'CREATE TABLE IF NOT EXISTS "')
  .replace(/CREATE UNIQUE INDEX "/g, 'CREATE UNIQUE INDEX IF NOT EXISTS "')
  .replace(/CREATE INDEX "/g, 'CREATE INDEX IF NOT EXISTS "')
  .split(/;\s*(?:\r?\n|$)/)
  .map((s) => s.replace(/^--.*$/gm, '').trim())
  .filter(Boolean)

const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
await db.batch(statements, 'write')
console.log(`[turso-sync] تمام — ${statements.length} أمر اتنفذ على Turso`)
