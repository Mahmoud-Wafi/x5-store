# X5 Store — Design system

> دليل الـUI/UX الكامل: [docs/UI-UX-GUIDE.md](docs/UI-UX-GUIDE.md)

المتجر عربي (مصري) RTL: `<html lang="ar" dir="rtl">`. مفيش نصوص إنجليزي في الواجهة.
**قاعدة الفلوس:** أي سعر/خصم/شحن/عربون بيتحسب في الباك إند بس. الفرونت بيعرض الأرقام اللي جاية من الـAPI.
(`discountPercent()` في `lib/format.ts` للعرض فقط.)

## Tokens (`frontend/tailwind.config.ts`)

### الألوان
| Ramp | 50 → 900 | ملاحظات |
|---|---|---|
| `navy` | 600 = `#464763` (أساسي)، 900 = `#232438` (نص) | الهيكس الأصلي للبراند متحفظ عليه |
| `yellow` | 400 = `#F3C045` (أساسي) | لون الـCTA |
| `neutral` | 0 `#FFFFFF` … 900 `#232438` | حدود وخلفيات |
| semantic | `success` `#1F8A4C`، `warning` `#B7791F`، `danger` `#C53030`، `info` `#2B6CB0` | كل واحد له `-bg` و`-fg` |

أسماء دلالية: `surface` (DEFAULT/muted/sunken)، `line` (DEFAULT/strong)، `ink` (DEFAULT/muted/subtle).
`brand.*` alias قديم لسه بتستخدمه شاشات الأدمن، وهيتشال لما تتحول.

### الخطوط والتايب سكيل
Alexandria (عناوين، 800/900) + IBM Plex Sans Arabic (نص، 400/500/700). بنحمّل الأوزان المستخدمة بس.
- `letter-spacing: 0` في كل مكان (التباعد بيكسر وصلات الحروف العربي).
- body `line-height: 1.75`، العناوين 1.25–1.35.

| Token | الحجم | line-height |
|---|---|---|
| `caption` | 13px | 1.6 |
| `sm` | 15px | 1.7 |
| `base` | 16px | 1.75 |
| `lg` | 18px | 1.7 |
| `xl` | 20px | 1.5 |
| `2xl` / `3xl` / `4xl` | 24 / 30 / 36px | 1.35 / 1.3 / 1.25 |
| `display-sm` / `display` / `display-lg` | clamp 32–44 / 40–60 / 48–80px | 1.15 / 1.1 / 1.05 |

الأرقام: `.num` / `.price` = `tabular-nums`. صيغة الأرقام: لاتيني (`ar-EG-u-nu-latn`)، القروش بتظهر لما تكون موجودة بس، العملة "ج.م".

### المسافات والأبعاد
- مسافة الأقسام `py-section`: 56px موبايل / 96px من 768px (`--section-y`).
- `--gutter`: 16px / 24px. أقصى عرض: `max-w-shell` 80rem، `narrow` 64rem، `prose` 42rem.
- Radius: `xs` 4، `sm` 6، `DEFAULT` 8، `md` 10، `lg` 14، `xl` 18، `2xl` 24. الكبير للكروت والـSheet والصور، `md` للحقول والزراير، `full` للـpills والنقط.
- ظلال ناعمة بلون الحبر: `xs`، `sm`، `card`، `md`، `lift` (للـhover والعناصر الطافية)، وحلقة الفوكس `shadow-focus` (navy) و`shadow-focus-dark` (أصفر على الخلفيات الداكنة).
- Z-index: `header` 40، `tabbar` 45، `scrim` 50، `sheet` 60، `toast` 80.

### الفوكس والـa11y
`:focus-visible` حلقة واضحة على كل العناصر (من `globals.css`)، و`.on-dark` بيقلبها أصفر. أهداف اللمس 44px على الأقل (`h-11`).

## الهوية البصرية (X5)

**الفكرة: "الصورة أولًا".** المتجر إطار هادي حوالين ناس حقيقيين لابسين قطع حقيقية. الصور بتعمل الشخصية، والواجهة بتفضل في الخلفية. المراجع: زارا وCOS للتحرير والصور الكاملة والمسافات، وDeFacto وSplash لوضوح الأسعار وشريط العروض، وOunass للأناقة والهدوء.

| العنصر | القرار |
|---|---|
| اللوجو | X بالحبر `#232438` و5 بالأصفر `#F3C045`، بخط Alexandria 900، في نص الهيدر |
| الألوان | أبيض وحبر `#232438` ورمادي بارد فاتح للخلفيات. الأصفر في أربع حاجات بس: الـ5 في اللوجو، زرار "أضف للسلة"، علامات المنتج، وخط القسم النشط. سعر الخصم بالأحمر |
| الخطوط | Alexandria للوجو والعناوين الكبيرة بس. IBM Plex Sans Arabic لكل حاجة تانية بوزن 400 و500 و700 |
| الأشكال | اتجاه ناعم: زوايا مدوّرة (14–18px للكروت والصور، 8–10px للحقول والزراير، pills للتنقل والـchips)، وظل خفيف `card`/`lift`. الهيدر زجاجي `surface-glass`. خطوط `line` الرفيعة للفصل |
| الصور | بورتريه 3:4 دايمًا. الصور حقيقية من تصوير العميل، من غير فلاتر ولا خلفيات مرسومة |
| الزراير | الأساسي حبر مصمت. "أضف للسلة" الأصفر هو الزرار الوحيد الملون. الثانوي بإطار حبر |
| الصفحة الرئيسية | شريط إعلان رفيع، هيدر بلوجو في النص، هيرو نص + بورتريه، ثلاث بورتريهات طويلة للأقسام (العلامة المميزة)، ريلز منتجات مضغوطة، بند أحبر واحد، فوتر |
| النبرة | مصري بسيط ومباشر. بدون مبالغة ولا شعارات |

**قواعد:** مفيش نص بحروف كبيرة (العربي ملوش)، ومفيش أرقام ترقيم للأقسام، والظل خفيف وبلون الحبر بس (مفيش ظل أسود تقيل)، ومفيش جراديانت كديكور (الاستثناء: `promo-surface` لشريط العروض و`hero-grid-pattern` لنقط الأقسام الداكنة). أي لون جديد لازم يتضاف كتوكن الأول.

## مفردات الحركة (`lib/motion.ts` + `globals.css`)

| العنصر | القيمة |
|---|---|
| Easing | `ease.out = [0.22, 1, 0.36, 1]`، `ease.inOut = [0.65, 0, 0.35, 1]` (CSS: `--ease-out`, `--ease-in-out`, `--ease-spring`) |
| المدد | `fast` 160ms، `base` 240ms، `slow` 400ms، `hero` 700ms |
| Spring (Sheets) | stiffness 380، damping 34، mass 0.9 |
| Stagger | 40ms بين العناصر، بحد أقصى 12 عنصر |
| دخول الصفحة | fade + translateY قصيرة، 240ms ease-out |
| Hover الكارت | الصورة scale 1.03 + رفع الظل، 200ms، ومفيش hover على اللمس |
| Skeleton | shimmer من اليمين للشمال |

**تقليل الحركة:** `MotionConfig reducedMotion="user"` في `Providers.tsx` + بلوك `prefers-reduced-motion` عام في `globals.css`. كل حركة بتتحول لـopacity أو لا شيء.
**منع الـlayout shift:** أي صورة ليها `aspect-ratio` محجوز، ومفيش حركة على ارتفاع نص.

## جرد الكومبوننتات (`components/ui/`)

| الملف | الكومبوننتات |
|---|---|
| `Button.tsx` | `Button` (primary / secondary / ghost / danger، sm / md / lg، loading، icon، fullWidth)، `IconButton`، `buttonClasses()`، `Spinner` |
| `Field.tsx` | `Input`، `Textarea`، `Select`، `Field` (label + hint + error + ربط aria)، `Checkbox` |
| `Badge.tsx` | `Badge` (neutral، brand، navy، success، warning، danger، info) |
| `Price.tsx` | `Price` (السعر + الأصلي متشطّب + نسبة الخصم) |
| `Skeleton.tsx` | `Skeleton` |
| `Layout.tsx` | `Container`، `Section`، `Breadcrumbs` |
| `EmptyState.tsx` | `EmptyState` |
| `Dialog.tsx` | `Dialog` (مودال متوسّط: حبس فوكس، Escape، قفل سكرول، رجوع الفوكس) |
| `Sheet.tsx` | `Sheet` (bottom sheet موبايل / panel جانبي من 768px، قفل سكرول، حبس فوكس، Escape، رجوع الفوكس) |
| `Toast.tsx` | `ToastProvider`، `useToast()` (`aria-live`) |
| `Controls.tsx` | `QuantityStepper`، `ColorSwatch`، `SizePicker` |
| `Pagination.tsx` | `Pagination` (على next/previous بتوع DRF) |
| `Picture.tsx` | صورة بـ`srcset` 400/800/1600 |
| `icons.tsx` | مجموعة أيقونات SVG |

## جرد الحركة الفعلي (Section 4)

| الحركة | المكان | تحت reduced-motion |
|---|---|---|
| دخول الصفحة (fade + translateY) | `PageEnter` في `components/motion` | بتبقى بدون transform |
| كشف عند السكرول | `Reveal`، `Stagger` / `StaggerItem` (فاصل 40ms) | العناصر ظاهرة فورًا |
| الهيرو: crossfade + scale بطيء + كروت منتجات متتابعة، أوتو-بلاي 6s، بيقف عند hover/focus/لمس، السحب لليمين = التالي (RTL) | `HeroCarousel` | الأوتو-بلاي بيقف والتبديل بدون حركة |
| Hover كارت المنتج (scale 1.03 + ظل) | `.card-hover` في `globals.css`، لـ`hover:hover` و`pointer:fine` بس | مفيش |
| الهيدر: تصغير عند السكرول + blur | `Header` | بدون انتقال |
| عدّاد السلة بيعمل bump | `Header` (`data-cart-count`) | مفيش |
| الطيران للسلة | `FlyToCart` (نسخة من الصورة بتطير لـ`data-cart-target`) | مفيش clone |
| زرار الإضافة: roll لـ"تمت الإضافة" | `PurchasePanel` | تبديل نص فوري |
| Sheets / Dialogs: spring | `Sheet`، `Dialog` | fade بس |
| معرض المنتج: سحب + lightbox zoom | `ProductGallery` | بدون انتقال |
| Skeleton shimmer | `.skeleton` | `animation: none` |
| Toast | `Toast.tsx` | fade |

## لوحة التحكم (`components/admin/ui.tsx`)

- `ResponsiveTable`: جدول من 768px، وكروت متكدّسة أقل من كده.
- `DialogProvider` + `useDialogs()`: `confirm()` و`prompt()` بترجّع Promise وبتحل محل `window.confirm/prompt/alert`.
- الـAdminGate: شريط علوي + Sheet للقايمة على الموبايل، وسايدبار على الديسكتوب.
- فيه كلاسات `brand-*` قديمة لسه مستخدمة في شوية فورمز، والـalias متسايب في `tailwind.config.ts`.

## قواعد لازم تتحترم

- الفرونت ما بيحسبش فلوس: السعر والخصم والشحن والعربون كله من `/api/cart/price` و`/api/orders`.
- الـserver components تستورد `buttonClasses` من `ui/buttonStyles.ts` مش من `Button.tsx` (ملف `"use client"`).

## نتائج التدقيق وقواعد الإتاحة (WCAG 2.1 AA)

| البند | القاعدة | القيمة |
|---|---|---|
| نص ثانوي (`ink-muted`) | 4.5:1 على الأبيض | 6.24 |
| نص خافت و placeholder (`neutral-500` = `#6B6B7E`) | 4.5:1 | 5.21 على الأبيض، 4.59 على الرمادي الفاتح |
| حدود الحقول والأزرار (`line-strong` = `#85859A`) | 3:1 (1.4.11) | 3.61 |
| أبيض على الحبر، والحبر على الأصفر | 4.5:1 | 15.21 و9.01 |
| الخصم الأحمر على الأبيض | 4.5:1 | 5.47 |
| أهداف اللمس | 44×44px للأزرار والتنقل (الروابط جوه الجمل مستثناة) | الهيدر، البريد كرمب، الفلتر، الكمية، الحذف، روابط الفوتر |
| الفوكس | حلقة ظاهرة على كل عنصر | `:focus-visible` عام، متفحوصة بالكيبورد |

**الأركان:** مقياس الـradius أعلاه. `rounded-full` للـpills (التنقل، الـchips، البحث) والنقط والعدّادات.
**فلاتر الكوليكشن:** `/api/filters?collection=<slug>` بيرجّع المقاسات والألوان والأسعار الموجودة في القسم ده بس.

## لوحة الأدمن (نفس الهوية)

- السايد بار والشريط العلوي `navy-900` مع لوجو X5؛ البند النشط عليه خط أصفر `border-s-[3px]` (الأصفر للتأشير بس).
- الأزرار: الأساسي حبر (`navy-900`) بزوايا `md`، الثانوي بإطار حبر، "تعديل" رابط مسطّر هادي بدل زرار تقيل. كل الأهداف 44px.
- الحقول `rounded-md` وحدّها `line-control` `#85859A` (تباين 3.61:1 على الأبيض، يحقق 3:1 للـUI). `line-strong` `#B5B5C6` (2.02:1) للفواصل والـchips الزخرفية بس، ممنوع على حدود الحقول.
- المنتجات: عمود صورة مصغّرة (`url_400`). الطلبات: فلاتر في صف واحد، والجدول بعرض كامل ولوحة التفاصيل بتظهر بس لما تختار أوردر.
- التقارير: كروت أرقام بإطار (من غير خلفية غامقة)، وأعمدة الرسم حبر.
- ممنوع: ألوان `gray-*` أو `brand-*` في الأدمن، وظلال تقيلة. الظل `xs`/`sm` مسموح.

## المرحلة A (تنفيذ docs/REDESIGN-BRIEF.md)

- **بيانات البراند:** `lib/brand.ts` (واتساب 01284036110، العنوان: شارع الشعراوي، أبو المطامير، البحيرة). رقم إنستا باي وفودافون كاش في `StoreSettings` (migration `core.0003`) وبيتعدل من الإعدادات.
- **التنقل:** `MegaMenu` تحت الهيدر على الديسكتوب (روابط + 4 منتجات، بيتفتح بالماوس والفوكس ويقفل بـEsc)، و`SearchBox` (combobox بنتائج بصور وبحث سابق).
- **الكارت:** صورة hover (لو في صورة تانية)، دواير ألوان (لو أكتر من لون)، `QuickAdd` (Sheet للمقاس واللون). الـAPI بيرجّع `hover` و`colors` (إضافة).
- **صفحة المنتج:** accordion بـ`<details>`، "شبيه بيه"، "شوهد مؤخرًا" (slugs محليًا + `?slugs=` في الـAPI، والأسعار من السيرفر).
- **الثقة/SEO:** صفحة من نحن، JSON-LD (ClothingStore، Product، BreadcrumbList)، sitemap لكل المنتجات.
- **ممنوع تخترع سياسات:** مدة التوصيل ومدة/شروط الاستبدال متشالة لحد ما صاحب البراند يحددها (فيه TODO في صفحتي الشحن والاستبدال).

## اتجاه "الناعم" (تحديث ديسمبر 2026)

اعتمد العميل اتجاه ناعم بدل المربع، وده اللي بيحكم أي شغل جديد:
- **الخلفيات:** `surface` أبيض، `surface-muted` `#FAF9F6` للأقسام البديلة، `sunken` للفراغات.
- **الحدود:** `line` `#E8E8EE` (1.22:1، فاصل بس). `line-strong` `#B5B5C6` (2.02:1، زخرفي). `line-control` `#85859A` (3.61:1) لأي حد لازم يتشاف: حقول، OTP، checkbox.
- **الهيدر:** `surface-glass` (أبيض 86% + blur 14px)، لوجو في البداية، nav pill (`rounded-full bg-surface-muted ring-1`)، بحث، قلب المفضلة، زرار "دخول" pill، السلة.
- **أسطح خاصة (`globals.css`):** `.hero-grid-pattern` نقط على الأقسام الداكنة، `.promo-surface` أصفر متدرج لشريط الإعلان، `.card-hover` (الصورة scale 1.045 للـhover:hover بس).
- **المفضلة:** `store/wishlist.ts` (محلي، `x5-wishlist`)، `WishlistButton` على الكارت والـPDP، صفحة `/wishlist`.
- **القاعدة:** الأولوية للصور؛ الزوايا والظل بيخدموا التجميع مش الزينة. أي لون/ظل/radius جديد يتضاف كتوكن.

## المرحلة B (حساب العميل والمفضلة)

- `/account`: طلباتي (من `/api/me/orders`، الضغط بيفتح تتبّع الطلب `/orders/<رقم>`) وعناويني (`/api/me/addresses`). الدخول OTP، ولو مش مسجّل بيظهر دعوة للدخول.
- المفضلة: محلية للزائر، ولما العميل يسجّل دخول `WishlistSync` بيدمجها مع السيرفر (`/api/me/wishlist`) وبيجيب الأسعار طازة بـ`?slugs=`.
- الهوم: شريط "الأكثر مبيعًا" من `sort=best` (طلبات فعلية غير ملغية/مرتجعة، بيختفي لو مفيش مبيعات)، و"وصل حديثًا" بيستثني الأطفال (`exclude_gender=kids`).
