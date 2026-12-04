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
  // Vercel + Turso integration بيحط الرابط في TURSO_DATABASE_URL
  const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || ''
  const isTurso = url.startsWith('libsql:')

  if (isTurso) {
    // الـ schema (provider = sqlite) بيطلب DATABASE_URL يبدأ بـ file:
    // مع الـ adapter الاتصال الفعلي بيروح لـ Turso، فالقيمة دي مجرد placeholder.
    if (!process.env.DATABASE_URL?.startsWith('file:')) {
      process.env.DATABASE_URL = 'file:/tmp/unused.db'
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@prisma/adapter-libsql')
    const LibSqlAdapter = mod.PrismaLibSQL ?? mod.PrismaLibSql
    const adapter = new LibSqlAdapter({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN ?? undefined,
    })
    return new PrismaClient({ adapter, log: [] })
  }

  // وضع التطوير المحلي: SQLite file عادي
  return new PrismaClient({ log: [] })
}

// NOTE: log: [] (no query logging) to avoid memory bloat in dev server (OOM fix)
export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
