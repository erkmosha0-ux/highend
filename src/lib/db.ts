import { PrismaClient } from '@prisma/client'

// HIGHEND CAR PROTECTION — Prisma client
//
// يدعم وضعين:
//  1) محلي (dev): DATABASE_URL = "file:/path/to/custom.db"  →  PrismaClient العادي (SQLite)
//  2) إنتاج (Vercel + Turso): DATABASE_URL = "libsql://...turso.io?authToken=..."
//     →  نستخدم @prisma/adapter-libsql ليتواصل مع Turso (SQLite سحابي)
//
// لازم DATABASE_URL يبدأ بـ "libsql:" عشان نشغّل الـ adapter.
// الـ schema نفسه بيفضل provider = "sqlite" (Turso متوافق 100% مع SQLite).

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL ?? ''
  const isTurso = url.startsWith('libsql://') || url.startsWith('libsql:')

  if (isTurso) {
    // وضع الإنتاج: Turso عبر libSQL adapter
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaLibSql } = require('@prisma/adapter-libsql')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createClient } = require('@libsql/client')
    const libsql = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN ?? undefined,
    })
    const adapter = new PrismaLibSql(libsql)
    return new PrismaClient({ adapter, log: [] })
  }

  // وضع التطوير المحلي: SQLite file عادي
  return new PrismaClient({ log: [] })
}

// NOTE: log: [] (no query logging) to avoid memory bloat in dev server (OOM fix)
export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
