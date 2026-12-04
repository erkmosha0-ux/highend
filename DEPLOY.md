# دليل الرفع على استضافة مجانية (Vercel + Turso)

التطبيق بيستخدم **SQLite** محلياً، وده مش بيشتغل على استضافات زي Vercel لأن ملفاتها بتتمسح مع كل تشغيل. الحل المجاني الأمثل:

| المكوّن | الوظيفة | الخطة المجانية |
|---|---|---|
| **Turso** | قاعدة بيانات SQLite سحابية | 500 قاعدة بيانات × 9GB |
| **Vercel** | استضافة تطبيق Next.js | غير محدود (Hobby plan) |

الإعداد جاهز بالفعل في المشروع (المكوّنات + الكود). اتبع الخطوات تحت.

---

## 1) إنشاء قاعدة بيانات Turso

سجّل حساب على https://turso.tech (تسجيل دخول بـ GitHub).

ثبّت الـ CLI (اختياري لكن أسرع):

```bash
# على جهازك المحلي
curl -sSfL https://get.tur.so/install.sh | bash
turso auth login
```

أنشئ قاعدة بيانات:

```bash
turso db create highendcar
```

اعرف رابط قاعدة البيانات والتوكن:

```bash
turso db show highendcar --url
# → libsql://highendcar-<your-org>.turso.io

turso db tokens create highendcar
# → eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9... (توكن طويل)
```

احتفظ بالقيمتين دول — هتحتاجهم في خطوة Vercel.

---

## 2) إنشاء الـ schema في Turso

من جوه مجلد المشروع على جهازك، استبدل `.env` مؤقتاً بقيم Turso عشان تـ push الـ schema:

```bash
# مؤقتاً في .env (احذفه أو رجّعه بعد الخطوة دي)
DATABASE_URL="libsql://highendcar-<your-org>.turso.io"
TURSO_AUTH_TOKEN="<التوكن-من-الخطوة-السابقة>"

# اضغط الـ schema على Turso
bun run db:push
```

ده هيقلب كل الـ 31 جدول (Users, Customers, Jobs, Treasury, ...) على قاعدة بيانات Turso.

> لو حبيت تضيف بيانات تجريبية (seed) بعد كده، شغّل سكربت الـ seed وأنت شغال بقيم Turso.

---

## 3) رفع الكود على GitHub

```bash
git init          # لو المشروع مش git repo لسه
git add .
git commit -m "Ready for Vercel deploy"
git branch -M main
git remote add origin https://github.com/<username>/highendcar.git
git push -u origin main
```

> ملف `.env` متجاهل في `.gitignore`، فمش هيترفع. تمام.

---

## 4) الرفع على Vercel

1. روح على https://vercel.com وسجّل/ادخل بـ GitHub.
2. اضغط **Add New → Project** واختار الـ repo اللي رفعته.
3. Vercel هيتكشّف الإعدادت تلقائياً (Framework: Next.js).
4. في صفحة **Settings → Environment Variables**، ضيف المتغيرات دي:

   | Key | Value | Environments |
   |---|---|---|
   | `DATABASE_URL` | `libsql://highendcar-<your-org>.turso.io` | Production, Preview, Development |
   | `TURSO_AUTH_TOKEN` | `<التوكن-من-الخطوة-1>` | Production, Preview, Development |

5. اضغط **Deploy**. الـ build هياخد حوالي 2-4 دقايق.
6. لما يخلّص، هتلاقي اللينك النهائي زي `https://highendcar.vercel.app`.

---

## 5) التحقق

افتح اللينك اللي Vercel إدّاه. لازم:
- الصفحة الرئيسية تفتح من غير أخطاء.
- السايد بار يفتح، وأقسام المحاسبة/الخزائن تشتغل.

لو ظهر خطأ `PrismaClientInitializationError` → المتغيرات في Vercel ناقصة أو غلط. لو ظهر `relation does not exist` → نسيت تعمل `db:push` على Turso (الخطوة 2).

---

## ملاحظات

- **الـ API routes** عندها `maxDuration: 60` ثانية (في `vercel.json`) — كافي لكل العمليات.
- **التحديثات الـ schema المستقبلية**: لما تضيف/تعدّل جدول في `prisma/schema.prisma`، شغّل `bun run db:push` محلياً وأنت شغال بقيم Turso، وبعدها كل deploy جديد على Vercel هيلاقي الـ schema محدّث.
- **الباك أب**: Turso بيأخذ snapshots تلقائياً؛ تقدر تصدّر نسخة كمان بـ `turso db shell highendcar ".dump"`.
- **التطوير المحلي لسه شغّال**: لو `DATABASE_URL` يبدأ بـ `file:`، التطبيق بيستخدم SQLite محلي زي ما كان. لو يبدأ بـ `libsql:`، بيستخدم Turso. الكود في `src/lib/db.ts` بيفرّق تلقائياً.

---

## لو فضلت عايز استضافة ذاتية (self-host) بدل Vercel

في الحالة دي، فعّل `SELF_HOST=true` في `.env` عشان يبني نسخة standalone:

```bash
SELF_HOST=true bun run build:standalone
bun .next/standalone/server.js
```

بس Vercel + Turso أنصح بيه أكتر لأنه مجاني بالكامل وبدون إدارة سيرفر.
