# Arabia Store

Monorepo: `backend/` (Django 5 + DRF) و`frontend/` (Next.js 14). تشغيل عادي من غير دوكر.

## المتطلبات
Python 3.12+ · Node 20+ · PostgreSQL 16 · Redis (للـCelery والكاش)

## تشغيل الباك
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # ويندوز: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # عدّل DATABASE_URL
createdb x5store                                      # أو من pgAdmin
python manage.py migrate
python manage.py createsuperuser
python manage.py import_catalog --reset                 # الكتالوج الحقيقي: 16 منتج، 104 variant، 20 صورة حقيقية (docs/catalog)
# python manage.py seed_demo --reset                    # بديل: ديمو بصور مرسومة بالكود
python manage.py runserver                            # http://localhost:8000
```
في تيرمنالين تانيين (اختياري لحد ما تحتاج الواتساب والتقفيل التلقائي):
```bash
celery -A config worker -l info
celery -A config beat -l info
```
من غير Redis: شغّل بـ `CELERY_ALWAYS_EAGER=1` وغيّر CACHES لـ locmem.
الـOTP في التطوير بيتطبع في تيرمنال runserver.

## تشغيل الفرونت
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                                           # http://localhost:3000
```
الفرونت بيمرر `/api` و`/admin/api` للـDjango (next.config.mjs)، فالكوكيز بتشتغل من نفس الأصل.

## الاختبارات
`cd backend && python manage.py test apps`

## بيانات الديمو
`seed_demo --reset` بيعمل 18 منتج (رجالي وأطفال، شتا وصيف) بأسماء وأسعار وألوان ومقاسات ومخزون، وصور **مرسومة بالكود** (مش صور حقيقية)، وبانرات وشحن لـ12 محافظة، وبيكتب `docs/demo-products.csv` (293 صف) تقدر تستورده من شاشة المنتجات.
لما تجهّز منتجاتك الحقيقية: اعمل CSV بنفس الأعمدة (`name, collection, color, size, stock, price`) واستورده، وارفع صورك من شاشة تعديل المنتج.

## الأدمن
- ادخل على `http://localhost:3000/admin` بحساب `createsuperuser` (لازم is_staff).
- المدفوعات: صورة التحويل كبيرة وتأكيد بضغطة، وبعدها بيفتح واتساب برسالة جاهزة. الرفض بيسأل عن السبب ويفتح واتساب بيه.
- المنتجات: فورم مع variants ورفع صور (بتتحول webp 400/800/1600) واستيراد CSV (`name, collection, color, size, stock, price`).
- العروض: فورم مع معاينة حيّة على اليمين بنفس دالة الحساب بتاعة السيرفر، وتحذير تحت التكلفة والتعارض.
- البانرات: كل سلايد ليه مصدر أوتوماتيك (وصل حديثًا / عليه خصم / الأكثر مبيعًا / كوليكشن) أو منتجات بإيدك.

## الهيرو الأوتوماتيك
`GET /api/banners` بيرجع السلايدات الشغالة ومنتجاتها محسوبة وقت الطلب. المنتج المخفي أو اللي مخزونه خلص مبيظهرش، والسلايد الأوتوماتيك الفاضي بيختفي، والبانر بينتهي لوحده بـ`end_at`.
الفرونت بيبدّل السلايدات لوحده (كل `autoplay_seconds`)، وبيقف عند الماوس واللمس، ويحترم `prefers-reduced-motion`.

## قرارات لازم تتأكد منها
- **سقف الخصم العام** الافتراضي 80% (`StoreSettings.max_cart_discount_percent`) عشان عرض 70% على كوليكشن يشتغل.
- **الباندل**: القطع اللي بتدخل الباندل هي الأعلى سعرًا، والعميل بيدفع أعلى `bundle_pay` منها، والزيادة بسعرها العادي.
- **بوسطا**: `apps/shipping/bosta.py` غير مجرّب على حساب حقيقي. راجع الحقول مع توثيق بوسطا قبل ما تحط `BOSTA_API_KEY`.
- **رفع الصور على R2**: مكتوب ومش متجرّب. من غير `R2_ENDPOINT_URL` الصور بتتحفظ في `backend/media`. صور التحويل خاصة وبتتقدم للأدمن بس.
- لو Celery مش شغّال: الشارات بتتجدد لوحدها كل دقيقة، لكن الواتساب والتقفيل التلقائي محتاجين worker وbeat.
