# X5 Store — Design system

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
- Radius: `xs` 4، `sm` 8، `md` 12، `lg` 20، `xl` 28.
- ظلال: `shadow-sm`، `shadow-md`، حلقة الفوكس `shadow-focus` (navy) و`shadow-focus-dark` (أصفر على الخلفيات الداكنة).
- Z-index: `header` 40، `tabbar` 45، `scrim` 50، `sheet` 60، `toast` 80.

### الفوكس والـa11y
`:focus-visible` حلقة واضحة على كل العناصر (من `globals.css`)، و`.on-dark` بيقلبها أصفر. أهداف اللمس 44px على الأقل (`h-11`).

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
