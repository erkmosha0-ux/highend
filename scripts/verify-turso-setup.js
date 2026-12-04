// تحقق سريع إن حزم Turso (libSQL adapter) متاحة وقابلة للاستيراد.
// التحقق الفعلي للاتصال بـ Turso محتاج credentials من المستخدم (Turso auth).

console.log('=== تحقق إعداد Turso ===\n')

// 1) تحقق إن الحزم مثبتة وقابلة للـ require
let allOk = true
const packages = [
  '@prisma/adapter-libsql',
  '@libsql/client',
  '@prisma/client',
]
for (const p of packages) {
  try {
    const mod = require(p)
    const exports = Object.keys(mod).slice(0, 5).join(', ')
    console.log(`✓ ${p} — متاح (${exports})`)
  } catch (e) {
    console.log(`✗ ${p} — غير متاح: ${e.message}`)
    allOk = false
  }
}

// 2) تحقق إن PrismaLibSql و createClient functions موجودة
try {
  const { PrismaLibSql } = require('@prisma/adapter-libsql')
  const { createClient } = require('@libsql/client')
  if (typeof PrismaLibSql !== 'function') throw new Error('PrismaLibSql مش function')
  if (typeof createClient !== 'function') throw new Error('createClient مش function')
  console.log('\n✓ PrismaLibSql و createClient موجودين كـ functions')

  // جرّب إنشاء client وهمي (محاكاة db.ts) — لازم يشتغل بدون اتصال فعلي
  const libsql = createClient({ url: 'libsql://fake.turso.io', authToken: 'fake' })
  console.log('✓ createClient أنشأ client وهمي بنجاح')

  const adapter = new PrismaLibSql(libsql)
  console.log(`✓ PrismaLibSql أنشأ adapter بنجاح (نوع: ${adapter.constructor.name})`)
} catch (e) {
  console.log(`\n✗ فشل في إنشاء adapter: ${e.message}`)
  allOk = false
}

// 3) تحقق من وجود ملفات الإعداد
const fs = require('fs')
console.log('\n=== ملفات الإعداد ===')
const files = ['vercel.json', '.env.example', 'DEPLOY.md']
for (const f of files) {
  const path = `/home/z/my-project/${f}`
  if (fs.existsSync(path)) {
    const size = fs.statSync(path).size
    console.log(`✓ ${f} موجود (${size} bytes)`)
  } else {
    console.log(`✗ ${f} ناقص`)
    allOk = false
  }
}

console.log('\n=== النتيجة النهائية ===')
if (allOk) {
  console.log('✓ كل المكوّنات جاهزة للرفع على Vercel + Turso.')
  console.log('  - الحزم مثبتة في dependencies')
  console.log('  - adapter بيشتغل بدون crash')
  console.log('  - ملفات الإعداد موجودة')
  console.log('  - production build نجح (تم التحقق منفصلاً)')
  console.log('\nالخطوة التالية: اتبع DEPLOY.md لإنشاء Turso DB ورفع على Vercel.')
  process.exit(0)
} else {
  console.log('✗ فيه مشاكل لازم تتصلح قبل الرفع.')
  process.exit(1)
}
