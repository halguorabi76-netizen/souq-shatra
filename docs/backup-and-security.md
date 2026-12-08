# الحماية والنسخ الاحتياطي

## الفحص الآلي (`.github/workflows/checks.yml`)
يعمل مع كل طلب دمج (PR) ومع كل تحديث للفرع الرئيسي:
- **اختبارات الموقع.**
- **بناء التطبيقين:** إذا نقص ملف تحتاجه صفحة، يفشل البناء.
- **فحوص قاعدة البيانات:** تُطبَّق كل ملفات SQL على قاعدة مؤقتة.

إذا فشل الفحص يظهر ✗ أحمر في طلب الدمج. لا تدمج قبل ✓.

## النسخ الاحتياطي (`.github/workflows/backup.yml`)
- كل يوم جمعة: نسخة من قاعدة البيانات **مشفّرة**، تبقى ٩٠ يوماً.
- يمكن تشغيله يدوياً: Actions → backup → Run workflow.
- تشمل النسخة الحسابات والمتاجر والمنتجات والطلبات. **لا تشمل** ملفات الصور.

### الإعداد (مرة واحدة، يقوم به المالك فقط)
أضف سرّين في GitHub من Settings → Secrets and variables → Actions → New repository secret:
1. `SUPABASE_DB_URL`: من Supabase اضغط **Connect** ثم انسخ نص **Session pooler** وضع كلمة سر قاعدة البيانات مكان `[YOUR-PASSWORD]`.
2. `BACKUP_PASSPHRASE`: عبارة طويلة تختارها أنت واحفظها في مكان آمن. بدونها لا يمكن فتح النسخة أبداً.

لا تضع هذين النصين في أي ملف أو رسالة.

### الاسترجاع (عند الحاجة فقط)
1. نزّل الملف من صفحة تشغيل `backup` في تبويب Actions.
2. فكّ التشفير: `gpg -d souq-shatra-XXXX.dump.gpg > db.dump`
3. استرجعه إلى مشروع **تجريبي** أولاً: `pg_restore --no-owner --no-privileges -d "<connection string>" db.dump`

## التحقق بخطوتين (MFA)
فعّله على كل حساب يملك الموقع:
- **GitHub:** Settings → Password and authentication → Two-factor authentication.
- **Supabase:** Account → Security → Multi-factor authentication.
- **Gmail:** myaccount.google.com → Security → 2-Step Verification.

احفظ رموز الاسترداد (Recovery codes) خارج الهاتف.
