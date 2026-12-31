# مركز تحصيل الأوردرات COD (`COD-Payment-Center`)

![version](https://img.shields.io/badge/worker-v3.38.0-blue)

**بتعمل إيه:** الموظف بيسجّل تحصيل/استرداد فلوس أوردرات الدفع عند الاستلام لكل مندوب، ويشوف سجل الحركة كامل.
**مين بيستخدمها:** حسابات · مخزن
**الإصدار:** Worker `v3.38.0` — **الريبو ده Worker وبس** (الواجهة في ريبو المركز، ونسختها `v1.89.0` = `TOOL_VERSION` بتاع الهب)

## 🔴 الريبو ده Worker وبس — الواجهة في `Delivery-COD-Operations-Center` (14-11-2026)

**قرار أحمد 14-11-2026:** `index.html` **اتحذف** من الريبو ده، وواجهة الأداة بقت **صفحة جوّه**
`Delivery-COD-Operations-Center` — `COD-Payment-Center.html` — بدخول واحد وسر واحد للمركز كله،
**زي باقي الأدوات** (`Partial-Delivery` · `Bosta-Orders-Upload`).

```
الواجهة (الوحيدة) : https://ecommoda-dev.github.io/Delivery-COD-Operations-Center/COD-Payment-Center.html
الرابط القديم    : https://ecommoda-dev.github.io/COD-Payment-Center/   ← ⛔ 404 بلا تحويل (قرار أحمد)
```

- ✅ **الـ Worker ما اتلمسش:** `cod-payment-center-worker` لسه واحد في الريبو ده، والراوتينج المختلط
  (`pay`/`refund`/`preview`/`getCourierOrders` **POST + `action` في الجسم**) و`§TODAY-IMPORT` اللي بيقرا
  صفوف `order_status` **زي ما هم**. صفوف D1 `tool='cod_payment'` نفسها.
- ✅ **مفيش نسخة تانية من الواجهة تفترق** — درس R1 مش منطبق على الأداة دي بعد كده. وبيقفل الاتنين اللي كانوا
  مفتوحين في الواجهة المستقلة (`CAIRO_OFFSET_HOURS = 3` ثابتة · صفر مهلة على `apiRequest`): الملف اتحذف، ونسخة
  المركز كانت أصلاً متصلّحة (`Intl` على `Africa/Cairo` + مهلة ٩٠ ثانية).
- 🔴 **أي تعديل في الواجهة بيتعمل في ريبو المركز مباشرة** (`COD-Payment-Center.html`) — ⛔ **مفيش مولّد** يتشغّل
  للصفحة دي (`docs/port-standalone.py` هناك مابقاش بيولّدها). وأي تعديل في **عقد** الـ Worker مع الصفحة
  (`action` · شكل الرد · `extra`) لازم ينزل على الريبوهين في نفس التمريرة، ويترفع `ECO_WORKERS.codPayment.min`
  في `shared/hub-config.js` بالمركز لو الصفحة اتعتمدت على سلوك جديد — **وانشر الـ Worker قبل الصفحة**.
- ⚠️ **رقم نسخة الواجهة دلوقتي هو `TOOL_VERSION` بتاع المركز** (`v1.89.0` وقت التعديل ده)، مش `v3.9.0` — ده
  كان رقم الواجهة المستقلة (مات بحذفها). والأقسام التاريخية تحت اللي بتقول «الواجهة v3.x» بتوصف الوضع وقتها.

### 🔴 المطلوب منك هنا — تدوير السر

`WORKER_SECRET` على `cod-payment-center-worker` لازم يتدوّر لقيمة مجموعة
**`delivery_cod_ops`** (قرار أحمد ②: الـ Workers تنضم للمجموعة بدل ما المركز
يخزّن تلات أسرار).

- ⛔ **قبل التدوير:** صفحة المركز بترجّع `401` على كل نداء.
- ✅ **وبعد التدوير:** مفيش حاجة تتلزق في أي مكان تاني — الواجهة المستقلة (اللي كانت محتاجة القيمة الجديدة في
  ⚙️ إعداداتها بمفتاح `cod_payment_center_worker_secret`) اتحذفت. المفتاح ده في `localStorage` على الأجهزة
  القديمة **مهجور**، ومفتاح المركز هو `delivery_cod_ops_worker_secret`.
- 🔴 **ولازم تتسجّل في `ecommoda-constants` → `references/secret-groups.md`**
  (قاعدة ٢): الـ Worker ده بقى **عضو في مجموعة `delivery_cod_ops`**.
  عضو غير مسجّل = إجراء التدوير بيتكسر **بصمت**.
  ✅ ومعاه: `cod_payment_center_worker_secret` يتعلّم **مهجور** في نفس الملف.

### ما كان مختلف في الواجهة المستقلة (تاريخي — اتحذفت)

| كانت هنا | في المركز |
|---|---|
| شاشة دخول بالـ PIN + `get_employees` | `requireSession()` — الدخول مرة واحدة في المركز |
| `LS_SECRET = 'cod_payment_center_worker_secret'` | سر مجموعة `delivery_cod_ops` |
| `TOOL_VERSION = 'v3.4.0'` في الهيدر | نسخة الهب |
| كتلة توكنز ٥٦ متغيّر | `shared/core.css` |
| إزاحة توقيت ثابتة · صفر مهلة | `Intl`/`Africa/Cairo` · مهلة ٩٠ ثانية |
| صف `login` في D1 باسم `cod_payment` | صف `login` باسم `delivery_cod_ops_center` |

> ⚠️ **وعدّاد `login` بتاع `tool='cod_payment'` واقف عند رقمه** (مفيش واجهة بتكتبه) — مش عطل، بس أي استعلام
> بيعدّ دخول الأداة دي لازم يعرف. صفوف `payment`/`refund` **ما اتغيّرتش**.

## 🧪 خلاصة تجربة اسم الـ gateway في تحصيل REST (16-11-2026 · اتلغت — كانت `gwTestPay`)

رسالة التحصيل «Marked the manual payment as received» قالب = `Marked the {gateway} payment as received` (متأكَّد من الأدمن: Other ← manual · COD ← "Cash on Delivery (COD)"). اللي اتجرّب على REST `transactions.json`:
- `capture` على أوردر عنده معاملة **PENDING يدوية لسه فيها رصيد** ← شوبيفاي بتربطها بيه (`parentTransaction`) وبتورّث gateway منه وبتتجاهل `gateway` المبعوت (#65984: COD).
- لما الـ pending يخلص (أو مفيش — زي #51153 بعد تعديل الاستبدال) ← `parentTransaction: null` والـ gateway `manual`. **اسم حر (`XYZ`) اتحوّل لـ `manual`** — مش بيتحفظ.
- `kind: 'sale'` ← مرفوض (`sale is not a valid transaction`).
- ⚠️ **ما اتجرّبش:** `gateway` = اسم طريقة دفع يدوية **معرّفة** (`Cash on Delivery (COD)` أو طريقة مخصصة من Settings ← Payments ← Manual payment methods) بعد ما الـ pending يخلص. لو اتقبل فهو الطريقة الوحيدة لتغيير الجملة. لو اتعمد في الإنتاج: `Treasury-Ledger` (`CASH_GATEWAY_RE`) لازم الاسم يحتوي `cash on delivery`/`cod`/`manual`، و`createRefund` لسه `manual`.
- مفيش حقل رسمي لتخصيص الـ Message، ومفيش mutation لتعليقات الـ timeline (الـ MCP: `OrderTransactionInput` بلا `message` · `orderCreateManualPayment` بيحتاج Plus للمبلغ).

## 🔓 Worker v3.38.0 — المسجّل مسبقًا بيظهر في قوايم المندوب مع دورة S2 شغّالة (31-12-2026 · #72147)

- **العطل:** #72147 (مسجّل مسبقًا · S1 = Delivered · S2 = Ready) كان مقفول في «تسليمات اليوم» ومختفي من البحث المباشر و«جاهز للتحصيل»، ويتضاف يدويًا عادي (`preview` بيرجّع `s2: null` للمسجّل مسبقًا).
- ✅ `shapeCourierOrder`: المسجّل مسبقًا **وS1 = Delivered** مستثنى من شرط S2. متبقي S2 فاضل على شوبيفاي (`classifyPreReg`).
- ✅ `getReadyForCollection`: S1 = `Delivered` بس (Returned كان بيظهر «جاهز» والتحصيل بيرفضه ويقفل الجلسة).
- ⛔ صفر تغيير في `preview`/`pay`/`refund`. الصفحة (الهب `v2.43.0`) فيها نفس الاستثناء في `importCalcStatusError`. `codPayment.min` ما اترفعش.
- فحص: `ready-collect-check.mjs`. ⚠️ ما اتجرّبش على Worker منشور.

## ✏️ Worker v3.37.1 — رسالة منع التسجيل المسبق مابقتش بتنصح بإعادة «التسليم الجزئي» (30-12-2026 · #68362)

- 🔴 **الحالة:** تسليم جزئي يوم 08-12 (`partial-delivery-worker` 1.6.0) نفّذ استرداد 1,750 على شوبيفاي ورجّع «فشل» ← `preReg:19188133200194` فضل 5,775 والمدفوع الصافي 4,025. المنع (`checkPreRegVsNetPayment`) اشتغل صح، لكن رسالته قالت «شغّل التسليم الجزئي تاني».
- ⛔ **النصيحة دي مش قابلة للتنفيذ:** صفحة التسليم الجزئي بتقفل القطعة المحذوفة، والـ Worker بيرفض `S1 = Delivered · S2 = Returned` قبل ما يوصل لـ `repairAlreadyRemoved`. اتصلّح المفتاح يدويًا على KV.
- ✅ الرسالة الجديدة: ماتحصّلش · صحّح `preReg:<id>` (`amount` · `subtotal` · `lineItems`) يدويًا بعد التأكد من المبلغ اللي المندوب حصّله. **صفر تغيير في المنطق** · `codPayment.min` ما اترفعش (الصفحة بتعرض النص زي ما هو).
- 🟡 **مفتوح:** مسار الإصلاح في `Partial-Delivery` (`already`) عمليًا مش بيتوصله من الواجهة — لو اتقرر يشتغل، التعديل هناك (الأهلية + زرار في الصفحة).

## 🧰 Worker v3.37.0 — مواءمة مع `ecommoda-worker-builder` v4.6.1 (28-12-2026)

- ⛔ **صفر تغيير في أي مسار تحصيل/استرداد** (`createRefund` · `createTransaction` · المفاتيح · حارس الصف المكرر · `GQL_RETRY_DELAYS_MS`) — التعديلات على الدوال المشتركة والسجل والتشخيص بس.
- 🛡️ حارس `WORKER_SECRET` الغايب قبل فحص الـ Bearer (Step 8) — سر غايب/فاضي = `500` `{ ok:false, step:'env' }` بدل ما `"Bearer undefined"` يعدّي.
- 🔁 `getAccessToken`: إعادة محاولة (`OAUTH_MAX_ATTEMPTS = 3` · backoff 400/700ms × المحاولة) على فشل الشبكة و`429`/`5xx` بس — `4xx` فشل فوري زي ما كان. نفس العقد (`access_token || null`) ونفس رسايل الخطأ. نداء التوكن **قبل** أي ميوتيشن.
- 📏 `shopifyGQL` بتلتقط `extensions.cost` (`throttleStatus` + `actualQueryCost`) — للقياس بس، صفر أثر على الرد. والـ URL من ثابت `SHOPIFY_API_VERSION` واحد مع `diag`. ⚠️ REST `createTransaction` لسه مكتوب فيه `2026-10` حرفيًا (مسار دفع — ما اتلمسش)؛ أي ترقية إصدار جاية تعدّل الاتنين.
- 🩺 `?action=diag`: سطر «تطبيق شوبيفاي (Custom App)» + «شوبيفاي API version» (المطلوب · الفعلي من هيدر `X-Shopify-API-Version`) + سطرين **معلومة** من غير `ok` (`throttleStatus` · `actualQueryCost`) — والـ `ok` العام بقى `ok !== false`. شكل `checks` (مصفوفة `{label, ok, detail}`) ما اتغيّرش، و`diagRows` في المركز بيعرض سطر من غير `ok` كـ ℹ️.
- 📋 `get_logs`: `sortBy` (`date`·`time`·`employee`·`orderName`·`result`) و`sortDir` (`asc`/`desc`) اختياريين بقائمة بيضاء — من غيرهم (زي الصفحة دلوقتي) الترتيب `timestamp DESC, id DESC` (نفس القديم + كاسر تعادل). `limit`/`offset` بحراسة `Number.isFinite` + clamp (افتراضي ١٠٠ · سقف ١٠٠ · offset ≥ ٠). `get_logs_export` ما اتغيّرش.
- 🧪 `check-log-values.mjs` → v3.2 · الفحوصات كلها عدّت (بندا النسخة في `bosta-cash-cycle-check.mjs` و`order-kind-check.mjs` اتحدّثوا لـ`v3.37.0`). `codPayment.min` مش محتاج يترفع (مفيش عقد جديد الصفحة معتمدة عليه).
- ⚠️ ما اتجرّبش على شوبيفاي ولا D1 حقيقيين — بعد النشر: `?action=diag` من المركز (السطرين الجداد + ℹ️) وصفحة سجل واحدة.

## 🔁 Worker v3.36.0 — Shopify Admin API 2026-01 → 2026-10 + `@idempotent` على `refundCreate` (27-12-2026)

- 🔴 **`refundCreate` بقى بـ `@idempotent(key: $k)`** (`createRefund`) — إلزامي من 2026-04: من غيره `BAD_REQUEST` top-level ومفيش استرداد (و2026-01 بيتنقل لوحده لـ 2026-04 بعد 16-01-2027). الـ directive مقبول على 2026-01 — commit الإصلاح (`fix(2026-10)`) منفصل عن commit الإصدار عشان يتختبر الأول.
  - المفتاح بيتولّد **عند المنادي مرة واحدة** (قبل retry بتاع `shopifyGQL` — `GQL_RETRY_DELAYS_MS` ما اتغيّرتش) و`createRefund` بترمي لو فاضي. صفر وقت/عشوائي (قرار أحمد 19-11-2026):

    | المنادي | المفتاح |
    |---|---|
    | `refund` اليدوي | `cod-refund:{order}:req:{requestId}` لو الصفحة بعتت `requestId` — وإلا `cod-refund:{order}:{amount}:{parentId=amount,…}` |
    | `bostaPay` + `bostaPayS1` (نفس `bostaRefundNote`) | `bosta-refund:{order}:{tracking}:{type}` |
    | `bostaPartialPay` (`partialNote`) | `bosta-partial:{order}:{tracking}:{amountP}` |

  - ⚠️ **الصفحة (`COD-Payment-Center.html` في المركز) لسه مابتبعتش `requestId`** — فالاسترداد اليدوي شغّال على المفتاح الاحتياطي. أثره: استردادين **مقصودين** بنفس المبلغ ونفس التوزيع على نفس الأوردر خلال ٢٤ ساعة ← التاني بيرجّع الأول (replay) ومفيش استرداد جديد — الـ Worker بيرجّع `status:'warning'` + `replayed:true` ونص تحذير، ومن غير صف D1 تاني لو صف الـ refund ده متسجّل (حارس الصف المكرر تحت). إضافة `requestId` (`crypto.randomUUID()` مرة لكل ضغطة) في صفحة المركز بتقفل ده — الـ Worker جاهز ومش محتاج `codPayment.min`.
  - `userErrors { field message }` **من غير `code`** (إضافته بترفض الاستعلام كله). MISMATCH بيتعرف بنص «different request payload» ← رسالة «اتستخدم قبل كده بمدخلات مختلفة — راجع الأوردر».
  - **replay** = الـ refund الراجع `createdAt` بتاعه أقدم من بداية النداء بأكتر من ١٠ ث (`REFUND_REPLAY_SKEW_MS` — هامش فرق الساعة؛ كانت ١٢٠ ث فـ replay بعد دقيقة كان بيعدّي كاسترداد جديد).
  - 🔴 **حارس الصف المكرر (`refundLogDedupe`) — في الـ ٤ منادين (يدوي · `bostaPay` · `bostaPayS1` · `bostaPartialPay`):** كل صف `refund` جديد بعد `createRefund` بيشيل `extra.refundId`. قبل الكتابة بندوّر على صف `refund` لنفس الأوردر بنفس الـ id (`refundId` أو الحقول الأقدم `shopifyRefundId` / `partialRefund.shopifyRefundId` — بالرقم العددي، extra بيتقرا في JS): موجود ← **مفيش صف تاني** (`alreadyLogged:true` — الخزنة كانت هتعدّ الاسترداد مرتين) · مش موجود ← صف واحد. replay وقراءة السجل فشلت ← مفيش صف + `uncertain` (الإعادة آمنة: نفس المفتاح = نفس الـ refund)؛ refund جديد وقراءة السجل فشلت ← الصف بيتكتب عادي.
  - «Order is temporarily unavailable to be modified.» ← **مش فشل نهائي**: بنقرا `order.refunds` (بعد 1.5 ثم 3 ثواني) ونقارن المبلغ + الملاحظة + حداثة الإنشاء. مطابق ← «اتعمل من طلب متوازي» **بلا صف D1** (الطلب التاني هو اللي بيكتب صفه — منعًا للعدّ مرتين في الخزنة) · مش مطابق ← «راجع استردادات الأوردر قبل أي إعادة».
- 🔄 **الإصدار المثبّت `2026-10`:** `shopifyGQL` (`graphql.json`) + `createTransaction` (REST `transactions.json` — اتجرّب حيًا على 2026-10 بلا تعديل، `shopify-graphql-helper` Step 5).
- ✅ **الفحص على 2026-10:** 16 مستند GraphQL (probe) كلهم عدّوا — `refundCreate` نفسه الـ MCP بيرفضه قبل التحقق (سياسة أمان)، فاتراجع بالـ schema (`RefundInput` · `Refund.createdAt` · `UserError` بلا `code`) + الـ directive اتأكد بـ probe على ميوتيشن تانية. فلاتر البحث (`custom.courier` · `custom.manual_status` · `return_status`) اتجرّبت قراءة حيّة. مفيش `displayFulfillmentStatus`/`barcode`/`fulfillableQuantity`/`paymentPending`/`orderUpdate` في الكود.
- فحص: `idempotent-refund-check.mjs` **35** (حد الـ replay ١٠ ث · حارس الصف المكرر · `extra.refundId`) + الفحوصات القديمة (بندا النسخة اتحدّثوا لـ`v3.36.0`). ⚠️ ما اتجرّبش على شوبيفاي حقيقية — **أول اختبار حي:** استرداد يدوي صغير على 2026-01 (قبل الـ bump) ثم بعده، واسترداد بوسطة واحد؛ وراجع إن الـ refund واحد بس على شوبيفاي.

## 🛡️ Worker v3.35.0 — شبكة أمان التسجيل المسبق بقت مبنية على شوبيفاي (09-12-2026 · #69516)

- 🔴 **العطل:** `checkPartialDeliveryMismatch` (v3.30.0) كانت بتعتمد على صفوف D1 (`result ∈ success/warning` + `extra.removedItems`). على #69516 التسليم الجزئي نفّذ استرداد 2,800 على شوبيفاي ورجّع «فشل»
  (صف `remove_failed` · `result=error` ← بيتستبعد)، والمحاولة التانية سجّلت `warning` بلا `removedItems` ← الشبكة ما مسكتش، وأداة التحصيل عرضت 8,075 (صافي المندوب 8,000) والمدفوع الصافي الفعلي 5,275.
  السبب الأصلي في `partial-delivery-worker` (≤ 1.6.0: `LEGACY_RESTOCK` مرفوض + اعتبار `userErrors` فشل كامل) واتصلّح في **1.7.0**.
- ✅ **`checkPreRegVsNetPayment`:** لو فيه **أي** صف `tool='partial_delivery'` للأوردر بعد وقت التسجيل المسبق (أي نتيجة) **و** `pending.amount` > `netPaymentSet` الفعلي على شوبيفاي ← `preRegBlock` (preview) / `blocked:true` (pay) بسبب مكتوب
  بالمبلغين وبيقول يعيد «التسليم الجزئي» (v1.7.0 بيكمّل الناقص تلقائيًا) أو يصحّح KV. بتتنادى من `checkPartialDeliveryMismatch` فمتوصّلة في نفس المكانين.
- ⛔ **ضيّق عن قصد:** مفيش صف تسليم جزئي = مفيش فحص ولا نداء شوبيفاي — منع عام على «المبلغ > المدفوع الصافي» كان هيطلّع إنذار كاذب على استرداد خدمة عملاء شرعي بعد التسجيل المسبق (دورة S2). فشل D1/شوبيفاي = بلا منع (فحص إضافي).
- 🔴 صفر تغيير في عقد الخزنة ولا أي حقل موجود · `codPayment.min` ما اترفعش (الصفحة بتعرض `preRegBlock` أصلاً).
- فحص: `prereg-net-check.mjs` **7** + الفحوصات القديمة (بندا النسخة اتحدّثوا لـ`v3.35.0`). ⚠️ ما اتجرّبش على شوبيفاي/D1 حقيقيين.

## 🧹 Worker v3.33.0 — «تسليمات اليوم» بتشيل الأوردر الخالص (02-12-2026 · طلب أحمد)

- **العطل:** `getCourierOrdersToday` بيقرا من D1 (أوردرات اتسجّلت Delivered النهارده) **من غير أي فلتر مالي** — فالأوردر اللي اتحصّل خلاص (رصيده صفر) كان بيظهر «✓ مؤهل» ومحدَّد في «تحصيل المناديب»، بعكس «جاهز للتحصيل» وبحث شوبيفاي المباشر (الاتنين بيفلتروا `pending|partially_paid`). `importCalcStatusError` في الصفحة بيفحص S1/S2 بس.
- ✅ **القاعدة (`isSettledNormalOrder`):** الأوردر بيتشال لو الثلاثة مع بعض: الرصيد الحقيقي (`courierBalance`) = 0 · مش مسجّل مسبقًا · **S2 فاضي**. بيفضل: رصيد > 0 · رصيد < 0 (مستحق استرداد) · مسجّل مسبقًا · أي S2 حتى برصيد صفر (احتمال «أجر مشوار فقط» v3.28.0 — `preview` يحسم).
- الرد فيه `settledSkipped` (عدد المشال) — حقل إضافي. صفر تغيير في عقد أي حقل موجود، و`codPayment.min` ما اترفعش.
- ⚠️ **حدود:** أوردر S2 = Returned ورصيده صفر وأجره اتسجّل قبل كده لسه بيظهر (`preview` بيقول `already_recorded`) — تفريقه محتاج D1 لكل أوردر (N+1). والواجهة ما اتعدّلتش (طبقة «مدفوع بالفعل» في `importCalcStatusError` اتعرضت ومستنية قرار).
- فحص: `today-settled-check.mjs` **10** + الفحوصات القديمة (بندا النسخة اتحدّثوا لـ`v3.33.0`). ⚠️ ما اتجرّبش على شوبيفاي/D1 حقيقيين — أول اختبار: مندوب عنده تسليمات اليوم محصَّلة (مثلاً Ashraf mahmoud 01-12) ← المفروض القايمة تطلع «لا توجد أوردرات».

## 🚚 Worker v3.32.0 — الشحن الإضافي: جلسة لوحدها + حارس «المبلغ > 0» (01-12-2026 · طلب أحمد)

- 🆕 **`extraShipping`** (POST + `action` · `orderId` مطلوب · **D1 بس، صفر كتابة على شوبيفاي**) — جلسة شحن إضافي من غير أي أوردر تحصيل/استرداد. قبل كده مستحيلة: الشحن الإضافي مش بيتكتب كصف، هو بيتنسخ جوّه `extra` على صفوف التحصيل/الاسترداد، والخزنة (`Treasury-Ledger`) بتبني الجلسات من صفوف `payment`/`refund` بس.
- ✅ **الحل (اختيار أحمد ②): صف علامة لكل أوردر شحن إضافي** — `type='payment'` · `value_after=0` · `extra.courierCollect=0` · `extra.noCollection=true` · `extra.extraShippingOnly=true` · `extra.extraShippingAmount` · ونسخة الجلسة (`extraShipping[]` · `extraShippingTotal` · `batchExpected` · `sessionPaymentMethods`) على كل صف. الصفحة بتنده الأكشن مرة لكل بند بنفس `batchId`.
  - **الخزنة ما اتغيّرتش** (متأكَّد من قراءة كودها): `buildSession` بيقبل `courierCollect=0`، المتوقع = 0 − مجموع الشحن الإضافي، `batchExpected.orders` = عدد الأوردرات الإضافية، و`buildEntries` بيكتب حركة صفر على أوردر العلامة + حركة `−المبلغ` (Extra Shipping) على كل أوردر. ⚠️ **أثر معروف:** سطر «CASH_IN 0.00» زيادة لكل أوردر في سجل الأوردر على شوبيفاي (`custom.treasury_log`).
  - **التحققات قبل أي كتابة:** المبلغ > 0 · الأوردر في `sessionMeta.extraShipping` بنفس المبلغ · `batchExpected` متسق (orders = عدد البنود · collect = 0 · net = −الإجمالي) · الأوردر موجود على شوبيفاي وله مندوب · **مندوب الأوردر = مندوب الجلسة** (قرار أحمد: توحيد المندوب) · إعادة الإرسال آمنة (نفس `batchId` + الأوردر ← `already:true` بلا كتابة · نافذة 3 أيام) · فشل قراءة شوبيفاي أو D1 = وقف نضيف.
  - لو صف اتكتب وصف فشل: الخزنة بتعلّم الجلسة «ناقصة» (`batchExpected.orders` > الصفوف). الإعادة بنفس `batchId` بتكمّل الباقي (`already` للي اتكتب).
- 🔴 **حارس `extraShippingGuard` على `pay` و`refund`** (قبل أي كتابة — شوبيفاي · KV · D1): بند شحن إضافي مبلغه ≤ 0 أو فاضي · الإجمالي ≠ مجموع البنود · بند مكرر · نفس أوردر الصف نفسه = `blocked:true`. السبب: الخزنة بتحجب الجلسة كلها بـ «بند شحن إضافي ناقص أو مبلغه مش صالح» — صفحة قديمة كانت بتسجّل مبلغ فاضي والخزنة بتحجب بعدها بلا ما حد ياخد باله.
- 🔴 **`codPayment.min = 3.32.0` — انشر الـ Worker قبل الصفحة** (على Worker أقدم جلسة الشحن الإضافي لوحده بتفشل «action غير معروف» ومبلغ الصفر بيعدّي).
- فحص: `extra-shipping-check.mjs` **39** + الفحوصات القديمة (بندا النسخة اتحدّثوا). ⚠️ ما اتجرّبش على شوبيفاي/D1/الخزنة حقيقيين — أول جلسة حقيقية: أوردر واحد بمبلغ صغير، وراجع في الخزنة إنها ظهرت «صالحة» بمتوقع سالب.

## 🗓️ Worker v3.31.0 — أرضية 01-10-2026 + `getReadyForCollection` (01-12-2026 · طلب أحمد)

- 🔴 **`getCourierOrders`** (بحث المندوب من شوبيفاي مباشرة) بقى بيبدأ من **`COLLECT_MIN_CREATED`** = 01-10-2026 بتوقيت القاهرة (`2026-09-30T21:00:00Z`، كان `2026-04-01`). أي أوردر أقدم مابيتجابش. القيمة ثابتة لأن أكتوبر لسه UTC+3.
- 🆕 **`getReadyForCollection`** (POST + `action` · قراءة بس · بلا باراميترات) — لتاب «جاهز للتحصيل» في المركز: كل أوردرات **كل المناديب** (ماعدا Bosta) الجاهزة للتحصيل من 01-10-2026. نفس شكل رد `getCourierOrders` + `byCourier {مندوب:{count,total}}` + `readyAt` + `minCreatedAt`.
  - الاستعلام: `financial_status:pending|partially_paid` + S1 Delivered/Returned + المندوب من قيم choices (من غير Bosta). + المسجّلين مسبقًا (`PRE_REG_KV`) بـ`nodes(ids:)` (مدفوعين على شوبيفاي فمش بيظهروا في الفلتر المالي).
  - القبول: `canMarkAsPaid` أو مسجّل مسبقًا، و S2 فاضي/Returned (نفس `shapeCourierOrder` المشتركة مع `getCourierOrders`).
  - ⛔ مفيش «مستحق استرداد» (كان هيحتاج مسح كل المدفوع) · سقف 30 صفحة (`truncated:true`).
- 🔴 `codPayment.min = 3.31.0` — انشر الـ Worker قبل الصفحة. فحص: `ready-collect-check.mjs` **12** + الفحوصات القديمة (بندا النسخة اتحدّثوا). ⚠️ ما اتجرّبش على شوبيفاي حقيقية — تكلفة الاستعلام مش مقيسة.

## 🛡️ Worker v3.30.0 — شبكة أمان ضد فشل تصحيح `partial-delivery-worker` (30-11-2026 · #67763)

- 🔴 **الحادثة (#67763):** أوردر اتسجّل عليه تحصيل مسبق بسعر منتجين قبل ما المندوب يرجّع، واتضح إن منتج منهم ما اتسلّمش.
  أداة التسليم الجزئي (القديمة، قبل `partial-delivery-worker` v1.6.0) شالته بتعديل أوردر + استرداد منفصل — شوبيفاي سجّل
  الفرق كـ«فرق استرداد» وقفل `canMarkAsPaid`، فمبلغ التسجيل المسبق في `PRE_REG_KV` فضل القديم ومفيش طريقة تحصّل أي
  مبلغ باقي. **الإصلاح الجذري في `partial-delivery-worker` ≥ 1.6.0** (ريبو `Partial-Delivery`) — بيشيل المنتج باسترداد
  على نفسه بدل تعديل الأوردر، وبيصحّح `PRE_REG_KV` بعد تحقق إلزامي.
- 🆕 **`checkPartialDeliveryMismatch` (قراءة بس):** شبكة أمان لو التصحيح هناك فشل بعد ما الاسترداد نجح على شوبيفاي (أو
  أي مسار تاني سابه الحذف بلا تصحيح) — `PRE_REG_KV` بيفضل بالمبلغ القديم. الدالة بتقارن آخر صف `partial_delivery`
  ناجح/بتحذير لنفس الأوردر بعد وقت التسجيل المسبق مع `pending.lineItems` (بالـ SKU)؛ لو المنتج المحذوف لسه مذكور في
  المبلغ، بترجّع رسالة منع **قبل أي كتابة**.
- ✅ **متوصّلة في `preview` (`preRegBlock`) و`pay` (`blocked:true`)** لمسار الأوردر المسجّل مسبقًا بس. ⚠️ **مش متوصّلة في
  `getCourierOrders`/`getCourierOrdersToday`** (قوايم جملة — N+1 على D1 لكل أوردر) — نقطة الحسم الحقيقية قبل أي كتابة
  هي `preview`/`pay`، فالقايمة ممكن تعرض مبلغ قديم في الحالة النادرة دي بس (عرض بس، مفيش كتابة من هناك أصلًا).
- 🔴 **صفر تغيير في عقد الخزنة ولا في أي حقل موجود** — إضافة بحتة (قراءة بس). `codPayment.min` في هب الشحن **ما اترفعش**:
  الصفحة (`COD-Payment-Center.html`) ما اتعدّلتش ومش معتمدة على سلوك جديد.
- ⚠️ **ما اتجرّبش على صف تصحيح حقيقي** — `partial-delivery-worker` v1.6.0 لسه ما نزلتش حيًا وقت كتابة ده. التفاصيل
  الكاملة والسلوك المؤكَّد حيًا على شوبيفاي (الفرق بين Order Edit واسترداد مباشر) في `CLAUDE.md` بتاع `Partial-Delivery`
  وفي ملف مُعَدّ لتحديث `ecommoda-constants`/`shopify-graphql-helper`.
- فحص: `order-kind-check` 25 · `bosta-cash-cycle-check` 293 (بندا النسخة اتحدّثوا لـ`v3.30.0`) · `free-shipping-check` 89 ·
  `bosta-partial-check` 97 · `check-log-values` ✓ — كلهم عدّوا.

## 🔁 Worker v3.29.1 — «تسليمات اليوم» بتستبعد الأوردر المتصحّح (29-11-2026 · طلب أحمد)

- `fetchTodayDeliveredOrderIds` بقى فيه `NOT EXISTS`: لو لنفس الأوردر صف `order_status` **أحدث** فيه `extra.flow='correction'` (تصحيح Delivered → Shipped من Order-Status-Updater v4.10.0) و`result ∈ success/warning` ← الأوردر مش بيتعرض. تسليم جديد بعد التصحيح (صف Delivered أحدث) بيرجّع طبيعي. اتجرّب على SQLite (٣ حالات).
- 🔴 عقد عابر للأدوات جديد: المفتاح `extra.flow='correction'` — تغييره في OSU لازم ينزل هنا. `codPayment.min` ما اترفعش (مفيش اعتماد من الصفحة). **انشر الـ Worker ده قبل Order-Status-Updater 4.10.0.**
- ⚠️ لسه مفتوح: إضافة أوردر متصحّح **بالرقم/السكان** يدويًا مابيتمنعش من هنا (حارس OSU بيمنع التصحيح لو اتحصّل، لكن العكس مش مغطّى).

## 🧮 Worker v3.29.0 — رسوم المرتجع المستحقة = الدورات بعد آخر تسجيل بس (25-11-2026 · قرار أحمد · #61997)

- **العطل:** `courierCollect = المتبقي − رسوم المرتجع`، ورسوم المرتجع كانت بتتجمّع من **كل** دورات الأوردر (`multiCycle`). #61997: 3 دورات × 75 (R1 13-11 · R2 21-11 · R3 24-11) والمتبقي 75 ← **75 − 225 = −150**. R1 اتخصم في جلسة 15-11 (1225 ← 1150)، وR1+R2 اتخصموا في جلسة 22-11 (275 ← 125 — R1 مرتين)، فالخصم التالت كان هيبقى تالت مرة. الصح: 75 − 75 (R3 بس) = **0**.
- ✅ **`getOrderDataById`:** بيقرا من D1 آخر صف `cod_payment` (`payment`/`refund`) لنفس الأوردر فيه `extra.hasReturn = 1`، وبيرجّع **`returnShippingDue`** = رسوم الدورات اللي `createdAt` بتاعها **بعد** وقت الصف ده. مفيش صف سابق بمرتجع = كل الدورات (زي الأول). `preview` بيرجّع `returnShippingDue` جنب `returnShipping`.
- ⛔ **`returnShipping` بيفضل الإجمالي كله** وسياسة الشحن المجاني (`courierFeePolicy` — رسوم > 0 = الحساب القديم) بتقرا منه هو، عشان تسجيل تاني على نفس الدورة (استكمال متبقي) ما يتحسبش «شحن مجاني» بأجر 75 بالغلط. اللي الواجهة بتخصمه من `courierCollect` هو `returnShippingDue`.
- ⚠️ **الأمان:** D1 ما ردّتش (أوردر عليه مرتجع) ← `preview` بيفشل بدل ما نخمّن (الرقم ده بيدخل الخزنة). أوردر بلا مرتجع ما بينداش D1. تاريخ دورة باظ = بتتعتبر جديدة.
- ⚠️ **حدود معروفة:** المقارنة بوقت آخر تسجيل مش بـ`returnId` (الصفوف الأقدم من v3.28.0 ما فيهاش `returnId`) · دورة اتفتحت بعد آخر تسجيل بس رسمها اتحصّل خارج الأداة بتتخصم · الصفوف القديمة اللي اتخصمت زيادة (#61997 جلسة 22-11: R1 مرتين) **ما اتلمستش**.
- 🔴 **`codPayment.min = 3.29.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** صفحة قديمة على Worker جديد بتفضل بتخصم الإجمالي (`returnShipping`) لحد ما تتحدّث.
- فحص: `free-shipping-check` **89** (+§⑩: #61997 · مفيش تسجيل سابق · آخر تسجيل بعد كل الدورات · أوردر بلا مرتجع · D1 وقعت) · `bosta-cash-cycle-check` 293 · `bosta-partial-check` 97 · `order-kind-check` 25 · `log-filters-check` 19. ⚠️ ما اتجرّبش على Worker منشور/D1 حقيقي (الاستعلام SQL اتجرّب قراءة على D1 الحقيقي لـ #61997 قبل التعديل — الصفوف التلاتة).

## 🚶 Worker v3.28.0 — «أجر مشوار فقط» + الشحن الأصلي مابقاش شرط على أجر المرتجع/الاستبدال (19-11-2026 · قرار أحمد · #65513)

- **الحالة:** #65513 — استبدال بنفس السعر (رصيد صفر · رسوم مرتجع صفر · شحن أصلي 75 · المرتجع CLOSED). S1 اتسجّل 2,600 (2,675 − 75) ومشوار S2 ما اتحسبش للمندوب (Saif) في أي مكان: v3.15.0 كانت بتدخل أجر المرتجع **بشرط رسوم مرتجع صفر _و_ شحن أصلي صفر** (الشرط التاني اتنسخ من قاعدة S1 في v3.14.0 — `commit 9c18087` — وسببه مش متسجّل)، و`orderFeePolicy` كانت بترجّع «لا شيء» لأي مرتجع رصيده صفر ← مفيش صف أصلاً.
- 🔴 **الشرط الخاطئ اتشال:** الحساب القديم للمرتجع/الاسترداد (`calcCourierCollect`) عمره ما بيخصم الشحن الأصلي — أجر S2 كان بييجي من «رسوم المرتجع» على شوبيفاي بس. فـ`courierFeePolicy` دلوقتي بتتجاهل `shippingAmount` لو `hasReturn`. **رسوم المرتجع > 0 لسه = الحساب القديم** (العميل دفع الأجر — مفيش أجر مرتين). الأوردر العادي (S1) بلا تغيير.
- 🆕 **«أجر مشوار فقط» (`feeOnly`):** مرتجع/استبدال **+ رصيد صفر + رسوم مرتجع صفر + مندوب عادي** (مش Showroom ولا Bosta ولا بلا مندوب) ← `orderFeePolicy` بترجّع `feeOnly:true` ثم **`feeOnlyCheck`** (D1) تحسم:
  | `feeOnlyState` | معناها |
  |---|---|
  | `ready` | المشوار خلص (**المرتجع `CLOSED` أو `S2 = Returned`**) ومفيش صف أجر لنفس المرتجع |
  | `trip_pending` | المرتجع لسه مفتوح والمشوار ما خلصش (S2 = Delivered مش كفاية — بوابة حالة الواجهة S2 فارغ/Returned) |
  | `already_recorded` | فيه صف `freeShipping.leg='return'` على الأوردر (`returnId` مطابق **أو بلا `returnId`** = صف أقدم — بنفترض إنه غطّى المشوار) |
  | `check_failed` | D1 ما ردّتش — مفيش تخمين (الصف مرتين = أجر مرتين) |
  `preview` بيرجّع `feeOnly` (true بس لو `ready`) و`feeOnlyState`/`feeOnlyMsg` والقاعدة العادية لو مش `ready`.
- 🆕 **التسجيل = `refund` بـ`feeOnly:true`** (من غير `refundAmount`/`saleTransactions`): الـ Worker بيعيد قراءة الأوردر **قبل أي كتابة** ويتأكد: لسه `feeOnly` · `ready` · **مندوب الأوردر على شوبيفاي = مندوب الجلسة** (الأجر للي عمل المشوار — #65513: S1 كان Kareem وS2 Saif) · التأكيد مطابق (`ack.feeOnly` كمان). بعدها **صف D1 بس** (صفر كتابة على شوبيفاي): `type='refund'` · `value_after=0` · `courierCollect = −75` (الخزنة بتدفع للمندوب) · `extra.feeOnly=true` · `extra.freeShipping = {leg:'return', returnId, feeOnly:true, courierFee:75, …}` · notes «أجر مشوار مرتجع/استبدال بلا تحصيل». لو D1 وقعت ⇒ `success:false` (مفيش أي أثر تاني، الإعادة آمنة).
- ✅ **`extra.freeShipping.returnId`** بقى بيتكتب على **كل** صف `leg='return'` من دلوقتي (معرّف أحدث دورة غير ملغاة) — ده مفتاح منع التكرار. `pay`/`refund` العاديين بيتمنعوا (`blocked`) لو الأوردر بقى `feeOnly` وقت الكتابة (رصيده اتصفّر).
- ⛔ **حدود معروفة:** (١) `getCourierOrders`/استيراد تسليمات اليوم **مابيجيبوش** أوردرات الرصيد صفر — الأوردر بيتضاف بالرقم/السكان بس · (٢) صفوف v3.15.0–v3.27.0 اللي اتسجّلت بلا `returnId` بتتعامل «بتغطّي أي مشوار» (محافظ) · (٣) صفوف الاستبدال القديمة اللي أجرها ضاع (شحن أصلي > 0) **ما اتلمستش** — قرار أحمد · (٤) `multiCycle` لسه بيجمّع رسوم المرتجع من كل الدورات.
- 🔴 **عقد الخزنة:** `Treasury-Ledger` **≥ 1.10.0** لازم ينزل **قبل** أول تسجيل — بتجمّع أجر `leg='return'` **فوق** شحن شوبيفاي (بدل ما تبدّله) وإلا الأوردر بيتعلّم `SHORT` 75. المفتاح الجديد إضافة بحتة (`feeOnly` · `returnId`).
- 🔴 **`codPayment.min = 3.28.0` في هب الشحن — انشر الـ Worker قبل الصفحة** (على Worker أقدم الأوردر بيتعلّم «مدفوع بالكامل» والأجر بيضيع).
- فحص: `free-shipping-check` **84** (+§⑨: #65513 · المرتجع مفتوح · Showroom/بلا مندوب/رسوم 75/Bosta · `already_recorded` · `check_failed` · تأكيد بلا feeOnly · مندوب الجلسة ≠ مندوب الأوردر · الصف والـ extra · فرق استبدال + شحن أصلي) · `bosta-cash-cycle-check` 293 · `bosta-partial-check` 97 · `order-kind-check` 25 · `log-filters-check` 19. استعلام منع التكرار اتجرّب قراءة على D1 الحقيقي (#65513 ← مفيش صف مانع). ⚠️ **ما اتجرّبش كتابة على D1 ولا Worker منشور.**

## 🔢 Worker v3.27.0 — «فحص شحنات بوسطة»: حد التفاصيل 8 + أرضية تاريخ الإنشاء 01-01-2026 (17-11-2026 · قرار أحمد · #57833)

- 🔴 **رسالة «تفاصيل الشحنة متجلبتش (أكتر من N شحنات)» قيد من كودنا (`BOSTA_MAX_FULL`) مش من بوسطة** — كان 5 فبقى **8** (نداء `GET /deliveries/business/{tn}` لكل شحنة، بالتوازي، مهلة 8 ث). ⚠️ حد الـ subrequests والتكلفة ما اتقاسوش على الإنتاج.
- ✅ **`BOSTA_S1_MIN_CREATED = 2025-12-31T22:00Z`** (= 01-01-2026 بتوقيت القاهرة): `bostaS1Check` بيتجاهل أي شحنة `createdAt` بتاعها قبل كده **قبل** الترتيب والحد (فالشحنات القديمة مابتاخدش من الـ 8). شحنة بلا `createdAt` بتفضل. الرد فيه `skippedOld` (عدد المتجاهَل) — حقل إضافي، `codPayment.min` ما اترفعش.
- فحص: `bosta-cash-cycle-check` **293** (+§⑰) · partial 97 · free-shipping 55 · order-kind 25 (اتصلّح بند النسخة القديم). ⚠️ ما اتجرّبش على بوسطة حقيقية.

## 🔎 Worker v3.26.0 — «فحص شحنات بوسطة»: شحنات اترفعت يدويًا بمرجع من غير `#` (17-11-2026 · #51153)

- **الحالة:** Exchange `9648268911` (إجمالي 0 · Net −143.64) اترفعت يدويًا من داشبورد بوسطة بمرجع `51153` بدل `#51153` فالبحث بالمرجع ما كانش بيلاقيها.
- ✅ `bostaS1Evaluate` بيبحث بالاتنين (`#N` وبعدها `N` الخام) ويدمج بلا تكرار برقم التتبع؛ فشل البحث التاني مابيوقّفش الفحص. الشحنة اللي جت من المرجع الخام عليها `refNoHash:true` وملاحظة. باقي الأحكام زي ما هي.
- 🔴 صفر تغيير في عقد الصفحة (حقل إضافي) — `codPayment.min` ما اترفعش. فحص: `bosta-cash-cycle-check` **290** (+§⑯: Exchange بإجمالي 0). ⚠️ ما اتجرّبش على بوسطة حقيقية — لو بحث المرجع الخام اتصرّف بشكل تاني (مثلاً partial match) راجع الشحنات الظاهرة.

## 💰 Worker v3.25.0 — «فحص شحنات بوسطة»: تحصيل على شوبيفاي لاستبدال بوسطة حصّلته ومفيش عليه تحصيل (16-11-2026 · قرار أحمد · #51153)

- **الحالة:** S1 1850 (SALE ناجحة 1850) + Exchange `5575612262` (950) + Exchange `4775948853` (100) — بوسطة حصّلت الاستبدالين ولا SALE على شوبيفاي، والمتبقي 1050 = مجموعهم. الملف بيمنع (950 ≠ 1050 والـ100 ≠ 1050)، والفحص كان بيمنع (قاعدة v3.20.0 محتاجة دليل SALE جزئي) ← تعليقة.
- ✅ **`bostaS1Check`:** S2 موجبة (مش RTO) · `saleSum ≤ المسجّل` · `0 < إجماليها < المتبقي` ← قابلة + `shopifyCapture {amount, outstanding, after}` و`needsCaptureConfirm`. إجماليها == المتبقي لسه «سجّله بملف الـ Cash-out العادي» (الـ100 بعد الـ950).
- ✅ **`bostaPayS1`:** `shopifyCapture:{ack}` — بلا `ack:true` ⇒ `needsCaptureConfirm` · `expected.shopifyCapture` (المتبقي) ≠ الحالي ⇒ `stale` — قبل أي كتابة. **`createTransaction` بمبلغ الشحنة على شوبيفاي الأول** (فشله = صفر كتابة) ثم صف D1 `leg_api` (`courierCollect` = Net). `extra.shopifyCaptured` = المبلغ · `shopifyCaptureCreated` · `shopifyCaptureTransactionId` · `shopifyOutstandingBefore/After`.
- ⚠️ مفيش رجوع من الأداة · لو D1 فشلت بعد التحصيل الإعادة آمنة (شوبيفاي بقت مغطّية فالفحص بيعدّي بلا تحصيل تاني).
- **الترتيب لـ#51153:** سجّل S1 ← الـ950 من النافذة (تحصيل + تأكيد) ← الـ100 من ملف MONCOD07SEP26 العادي (بقى == المتبقي).
- 🔴 `codPayment.min = 3.25.0` — انشر الـ Worker قبل الصفحة. فحص: `bosta-cash-cycle-check` **285** (+§⑮) · partial 97 · free-shipping 55 · order-kind 25. ⚠️ ما اتجرّبش على شوبيفاي حقيقية — أول تحصيل حقيقي = Exchange `5575612262` على #51153.

## 🚦 Worker v3.24.0 — «فحص شحنات بوسطة»: المندوب على شوبيفاي مش Bosta = تنبيه + تأكيد يدوي (16-11-2026 · قرار أحمد · #51802)

- **الحالة:** #51802 S1 `6169665882` (1325) — اتحصّل بالتسجيل المسبق، والمندوب على شوبيفاي «Mahmoud Samy» فكان ممنوع بـ«المندوب على شوبيفاي … مش Bosta».
- ✅ **`bostaS1Check`:** المندوب ≠ Bosta مابقاش `blocker` — بيرجّع `courierMismatch {shopify, expected}` و`needsCourierAck:true` وملاحظة. الشحنة جاية من بوسطة نفسها (بحث بالمرجع + رقم التتبع).
- ✅ **`bostaPayS1`:** `courierMismatch: { ack }` — بلا `ack:true` ⇒ `needsCourierAck` **قبل أي كتابة** (حتى `createRefund`) · `expected.courierMismatch` ≠ الحالي ⇒ `stale` · الرد `warning`. **بلا سبب إجباري** (تأكيد فقط).
- ✅ **الصف (D1 بس):** `courier` بيفضل `Bosta` (عقد الخزنة ما اتغيّرش) + `extra.courierMismatch=true` · `extra.shopifyCourier`.
- ⛔ **مسار ملف الـ Cash-out (`bostaValidate`/`bostaPay`) لسه بيمنع** — مفيش إقرار جوّه الدفعة؛ الموظف بيستخدم زرار «🔎 فحص شحنات بوسطة» على الصف.
- 🔴 `codPayment.min = 3.24.0` — انشر الـ Worker قبل الصفحة. الفحص: `bosta-cash-cycle-check` **271** (+§⑭) · `bosta-partial-check` 97 · `free-shipping-check` 55 · `order-kind-check` 25. ⚠️ ما اتجرّبش على Worker منشور/شوبيفاي حقيقية.
- ✅ اتحلّ في v3.25.0 (تحت) — كان: **#51153:** شحنتين Exchange (950 + 100) بوسطة حصّلتهم ولا SALE على شوبيفاي (المستحق 1050 = مجموعهم) ← الأداة بتمنعهم (قاعدة v3.20.0 محتاجة دليل SALE جزئي) والملف بيمنع (950 ≠ 1050). الخيارات في رد الجلسة.

## 🧮 Worker v3.23.0 — مسارات المناديب بتقرا الرصيد الحقيقي + «سبب» الاسترداد (16-11-2026 · #49667 · #65634)

- 🔴 **نفس عطل v3.22.0 في مسار المناديب:** `getOrderById` (preview/pay/refund) · `getPreRegPayState` · `getCourierOrders` · `getCourierOrdersToday` كانوا بيقروا `totalOutstandingSet` اللي بيتصفّر بعد أي استرداد جزئي. مثال **#65634**: مدفوع 165 · مرتجع قطعة · استرداد يدوي 18 ← `totalOutstanding = 0` و`refundDiscrepancy = +147` والعميل لسه له 147 — الأداة كانت بتقول «مدفوع بالكامل» وبتمنع الاسترداد.
- ✅ **`courierBalance(node, label)`** (= `bostaBalance().balanceP`: `currentTotal − netPayment`) — **بيرمي لو أي حقل ناقص** (مفيش صفر ضمني على مسار مالي؛ كان فيه `|| '0'` في `getOrderById` و`getCourierOrders`). الحقل `outstanding` في الرد/المنطق بيحتفظ باسمه لكن معناه بقى الرصيد الحقيقي (موجب = تحصيل · سالب = استرداد). الاستعلامات بقت بتجيب `currentTotalPriceSet` + `netPaymentSet` **بدل** `totalOutstandingSet` (حقل واحد زيادة لكل أوردر — تكلفة `getCourierOrders` غير مقيسة على الإنتاج).
- ⚠️ **أثر تشغيلي:** أوردر فيه فرق استرداد **مقصود** (رسوم/خصم اتحجز من العميل) هيبان له مستحق استرداد بقد الفرق في الجدول. الموظف هو اللي بيقرر. وأوردر `canMarkAsPaid=false` وبلا مستحق استرداد ما بيتغيّرش.
- ✅ **«سبب» الاسترداد على شوبيفاي (Refund reason):**
  | العملية | الملاحظة |
  |---|---|
  | ملف الـ Cash-out (صف سالب) | `Bosta <النوع> <التتبع>` (مثال `Bosta Exchange 4445297000`) — كانت فاضية «No reason provided». نفس نص نافذة «فحص شحنات بوسطة» (`bostaRefundNote`) فبتتعرف `exists` بعد كده |
  | «استرداد جزئي بوسطة» (الباقي) | `Bosta partial refund <التتبع> — remainder above the Bosta cash cap (2000.00 EGP) · transferred by <الموظف>` — **البادئة + التتبع هم مفتاح عدم التكرار** (`partialNote` · `isPartialRefundNote` · `hit = includes`) فما اتغيّروش، والتوضيح بعدهم |
- 🔴 **`codPayment.min = 3.23.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم مسار المناديب بيفضل بالمستحق الخام.
- الفحص: `free-shipping-check` **55** (+§⑧: #65634 «مستحق استرداد» · حقول ناقصة = خطأ) · `bosta-partial-check` **97** (+بند سبب الباقي) · `bosta-cash-cycle-check` **264** (+بند سبب الـ CRP) · `order-kind-check` 25 · `log-filters-check` ✓. الـ mocks في الفحصين القدام بقت بترجّع `currentTotalPriceSet`/`netPaymentSet` (`balNode`). ⚠️ **ما اتجرّبش على Worker منشور/شوبيفاي حقيقية** — أول اختبار: افتح #65634 في «تحصيل المناديب» (المفروض «مستحق استرداد 147»).
- ✅ **تصحيح لتجربة #65885 (v3.22.0):** بعد الاسترداد التاني الرصيد الحقيقي `= 0` (الإجمالي 1500 == netPayment 1500) — الـ +500 اللي فضل في `totalOutstanding` و`refundDiscrepancy` **أثر جانبي** لما استرداد بيجي بعد تعديل (المقترح بيعدّ المستحق السالب بس)، **مش** بند C مش مدفوع. زي ما الـ Admin قال «payable balance 500» وهو غلط — دليل إضافي إن `totalOutstanding` مش مصدر موثوق.

## 🧮 Worker v3.22.0 — «الرصيد الحقيقي للعميل» بدل `totalOutstandingSet` في مسارات بوسطة (16-11-2026 · #49667)

- 🔴 **العطل (#49667):** سجّلنا استرداد جزئي 2800 من مستحق 4800 (جزء بوسطة 2000 + الباقي 2800). بعدها ملف الـ Cash-out قال «الإجمالي (−2000) ≠ مستحق شوبيفاي (0.00)» ونافذة «فحص شحنات بوسطة» قالت «استرداد مقابل موجود (2,800) — هتتسجّل في السجل بس».
- 🔴 **السبب (متأكَّد بتجربة حيّة):** `totalOutstandingSet` **بيتصفّر بعد أي استرداد جزئي**. شوبيفاي بيسجّل (المقترح − الفعلي) كـ `REFUND_DISCREPANCY` (`order.refundDiscrepancySet` · وفي `refund.orderAdjustments`) ويعتبره «اتحجز عمدًا». المعادلة:
  ```
  totalOutstanding = currentTotal + refundDiscrepancy − netPayment      ← 200 أوردر · صفر اختلاف
  الرصيد الحقيقي   = currentTotal − netPayment = totalOutstanding − refundDiscrepancy
  ```
  #49667: 2100 + 2000 − 4100 = 0 (والعميل لسه له 2000). تجربة #65885 (4000 ← تعديل −3000 ← استرداد 1000 ← استرداد 1500): الفرق +2000 ثم +500؛ الاسترداد التاني بيعادله (المقترح 0 والفعلي موجب ← −1500) وبعده الإجمالي == netPayment. مصدر: موظف شوبيفاي Ben-Shopify على community.shopify.dev («فرق الاسترداد = المقترح − الفعلي… فلوس اتحجزت») + توثيق `Order.refundDiscrepancySet`.
- ✅ `bostaBalance(nd)` (§BOSTA-BALANCE) = `currentTotalPriceSet − netPaymentSet` (قروش · موجب = العميل عليه · سالب = له فلوس · `null` لو أي حقل ناقص — مفيش صفر ضمني). بتحل محل `totalOutstandingSet` في **`bostaEvaluate`** (ملف الـ Cash-out) و**`bostaS1Evaluate`** (فحص شحنات بوسطة) و**`partialShape`** (استرداد جزئي بوسطة). `Q_BOSTA_ORDERS` و`Q_PARTIAL_LIST` بقوا بيجيبوا `currentTotalPriceSet` · `netPaymentSet` · `refundDiscrepancySet`.
- ✅ **النتيجة على #49667:** صف الملف −2000 بيطابق الرصيد −2000 ← `ready` ← `bostaPay` بيعمل `createRefund` 2000 ← الفرق بيتعادل (مستحق خام 0 · فرق 0 · netPayment == الإجمالي). ونافذة الفحص بتقول «المتبقي = قيمة الاسترداد — سجّله بملف الـ Cash-out العادي» (القاعدة القديمة).
- 🐞 **تعارض الملاحظة:** ملاحظة «Bosta partial refund <تتبع>» فيها نفس رقم تتبع الـ CRP فكانت بتتعدّ استرداد الـ CRP (`hit`) ← `exists`. دلوقتي `isPartialRefundNote` بتستثنيها، وكمان من حالة `exists` بالمجموع (`refundedP − partialRefundedP`).
- ➕ الرد: `shopifyOutstanding` (في `bostaS1Check`) بقى الرصيد الحقيقي، + `shopifyOutstandingRaw` + `shopifyRefundDiscrepancy`. صف الملف بيرجّع `shopifyDiscrepancy` لو ≠ 0 وسبب عدم التطابق بيذكر الفرق والخام. `partialShape` بيمنع بسبب «شوبيفاي ما رجّعتش الإجمالي/المدفوع» لو الحقول ناقصة بدل ما يعتبرها «مفيش مستحق».
- ⛔ **اللي ما اتلمسش (بقرار منفصل):** مسارات المناديب `pay`/`refund`/`preview`/`getCourierOrders`/`getPreRegPayState`/`getOrderOutstanding` لسه بتقرا `totalOutstandingSet` — **نفس العطل فيها** (مثال #65634: ظهر «مدفوع بالكامل» وفيه 147 لسه للعميل). تغييرها تغيير مالي على المسار الرئيسي، محتاج قرار أحمد.
- ⚠️ **افتراض قديم اتصحّح:** تعليق v3.18.0 «لو اختار 1150 والمستحق 1250 هيفضل مستحق 100 على شوبيفاي» غلط على الحقل الخام (بيتصفّر) — الرصيد الحقيقي هو اللي بيفضل 100. و`Treasury-Ledger` سليم: `refundDue = max(0, net − total)` عنده هو الرصيد الحقيقي بالظبط.
- الفحص: `node bosta-partial-check.mjs` **96 بند** (+§⑧: #49667 · #49669 الترتيب العكسي · #55640 · رصيد −2500 بلا exists) · `node bosta-cash-cycle-check.mjs` **263** (+§⑬: ملف #49667 · صف −1500 · استرداد 2000 · الفرق بيتعادل) · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` ✓. الـ mocks بقت بتحاكي شوبيفاي الحقيقية (`balanceFields` · `applyRefundToShop`) — الاختبارات الجديدة بتفشل على كود v3.21.0. ⚠️ **ما اتجرّبش على Worker منشور/D1/شوبيفاي حقيقيين** — أول اختبار حقيقي = ملف Cash-out فيه صف #49667 (`MONCOD17AUG26` · −2000).
- 🔴 `codPayment.min`: **ما اترفعش** (الصفحة ما اعتمدتش على سلوك جديد — الحقول الجديدة إضافية). انشر الـ Worker عادي.

## ➕ Worker v3.21.0 — «استرداد جزئي بوسطة»: إضافة أوردر يدويًا من خارج الطابور (16-11-2026)

- 🔴 **الطلب (أحمد):** الطابور بيجي من سجل «رفع بوسطة» (`codClipped`) بس — فأي أوردر استرداده اتعمل من خارج الأداة أو اتقصّ قبل 17-09 ماكانش ليه طريق. دلوقتي الموظف يقدر **يضيف أوردر بالرقم** من تاب «استرداد جزئي بوسطة».
- 🆕 **`bostaPartialCheck` / `bostaPartialPay`** بياخدوا **`manual: true`**. لو الأوردر **مفيهوش رفعة مقصوصة** بنبني رفعة افتراضية من شوبيفاي نفسها: **رقم التتبع = `bosta_tracking_number_s2`** (مفيش رقم جاي من المتصفح؛ من غيره خطأ بسببه، ورقم `trackingNumber` مبعوت ≠ رقم S2 = خطأ) · `kind='manual'` · `codRemainder=null` ⇒ **مفيش `needsReason`**.
- ✅ **الحكم هو هو بالظبط:** S1 = Delivered · S2 ∈ Shipped/In-Return/Returned · مندوب Bosta · مستحق > 0 · الباقي (= المستحق − 2000 لو جزء بوسطة لسه ما اتسجّلش) ≤ المتاح للاسترداد · `expected` (stale) · `ack` · طرق دفع انستاباي/محفظة = الباقي بالظبط. الفرق الوحيد: ما فيش «المسجّل وقت الرفع» نقارن بيه، فبيتضاف تحذير «أوردر مضاف يدويًا — الباقي بيتحسب من المستحق الحالي بس».
- ⚠️ **لو الأوردر فيه رفعة مقصوصة فعلًا `manual` بيتجاهَل** (نفس رفعة الطابور بالظبط) — مفيش طريقتين لنفس الأوردر.
- ✅ **الصف:** نفس عقد الخزنة (`source='bosta_partial_refund'` · `batchId='bosta-partial-<تتبع>'` · `courier`=اسم الموظف · `courierCollect` سالب) + `extra.partialRefund.manualAdded=true` و`jobKind='manual'` — إضافة بحتة، `Treasury-Ledger` ما بيقراهاش.
- 🔴 **`codPayment.min = 3.21.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الإضافة اليدوية بترجّع «مفيهوش رفعة مقصوصة».
- الفحص: `node bosta-partial-check.mjs` **86 بند** (+§⑦: manual ready · بلا تتبع S2 · S1 موقوف · تتبع غلط · manual على أوردر في الطابور بيتجاهَل · تسجيل بلا manual مرفوض بلا كتابة · تسجيل manual ناجح بصف `manualAdded` · done بعده) · `bosta-cash-cycle-check` 259 · `order-kind-check` 25 · `free-shipping-check` 52. ⚠️ **ما اتجرّبش على شوبيفاي/D1 حقيقيين** — أول إضافة يدوية حقيقية = أي أوردر استرجاع/استبدال حالته In-Return/Returned ومستحقه > 2000 وليه رقم S2.

## 🧮 Worker v3.20.0 — «فرق تغطية شوبيفاي» على شحنة S2 الموجبة (15-11-2026 · #47530)

- 🔴 **الحالة (#47530 النهارده):** S1 `3356047136` (5275) و RTO `3505408529` (Net −81.26) اتسجّلوا. Exchange `7217235847` إجماليها **100** (Net −49.34) كانت ممنوعة «مفيش معاملة SALE ناجحة تغطي…». شوبيفاي: SALE ناجحة **5275** (COD) + **75** (`manual` · اتضافت 15-11 18:46) = 5350 · المتبقي 0. فرق الاستبدال على شوبيفاي 75 والشحنة اترفعت بـ100 (نفس نمط #48116) ← **الفرق 25**.
- ✅ **القاعدة (قرار أحمد 15-11-2026 — بلا سقف):** شحنة **S2 موجبة** (مش RTO) وفيه دليل SALE **جزئي** (`saleSum > legs.pos`) ← **قابلة** بدل المنع، ومعاها `captureGap {gap, proven, gross}` و`needsCaptureAck:true` و ملاحظة في `notes`. **بلا أي دليل زيادة** (`saleSum ≤ legs.pos`) ← المنع زي ما هو (مفيش تساهل). S1 والـ RTO (إجمالي صفر) خارج الحالة.
- 🆕 **`bostaPayS1`:** `captureGap: { ack, reason }` — بلا `ack:true` ⇒ `needsCaptureAck` · بلا سبب ≥ 3 حروف ⇒ `needsReason` · `expected.captureGap` ≠ الحالي ⇒ `stale` (كلهم قبل أي كتابة) · الرد `status:'warning'`.
- ✅ **الصف (D1 بس · صفر كتابة على شوبيفاي):** `extra.shopifyCaptureShort=true` · `shopifyCaptureGap` · `shopifyCaptureProven` · `captureGapReason`. `courierCollect` = Net زي ما هو (الخزنة ما اتأثرتش — إضافة بحتة). `batchId='bosta-leg-<تتبع>'`.
- ⚠️ **أثر على كارت التسوية في الخزنة:** الخسارة بتتحسب من نقدية شوبيفاي فبتطلع أقل من الحقيقة بقد الفرق (25 في #47530، العميل دفع لبوسطة 5375 مقابل 5350 على شوبيفاي) — الفرق متخزّن في `extra` لأي تقرير. تصحيحه (تعديل شحن الاستبدال أو رد الفرق للعميل) شغل خدمة العملاء مش الأداة.
- 🔴 **`codPayment.min = 3.20.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الشحنة بتفضل ممنوعة.
- الفحص: `node bosta-cash-cycle-check.mjs` **259 بند** (+§⑫: #47534 بأرقام #47530 النهارده · بلا إقرار/سبب/stale · الصف والخزنة · صفر شوبيفاي · #47535 بلا دليل زيادة = منع) · `bosta-partial-check` 73 · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19 · `check-log-values` ✓. ⚠️ **ما اتجرّبش على بوسطة/شوبيفاي/D1 حقيقيين** — أول تسجيل حقيقي = Exchange `7217235847` (Net −49.34).

## 🪙 Worker v3.19.0 — «استرداد جزئي بوسطة» (15-11-2026)

- 🔴 **الفكرة (قرار أحمد):** بوسطة بتدفع للعميل **2000 كاش بس** على استرداد CRP/Exchange (`errorCode 3008` فوق −2000 — مقيس) والباقي بيحوّله **موظف التحصيل** (انستاباي/محفظة). أداة «رفع بوسطة» بتقص الـ `cod` عند −2000 وبتسجّل `codClipped`/`codRemainder` في D1 (`tool='bosta_exchange_export'`) — **ده مصدر الطابور** (CRP **و**Exchange، من 17-09-2026؛ 56 حالة استرجاع لحد 15-11 ومفيش استبدال اتقصّ لسه).
- 🆕 **`bostaPartialList`** (قراءة): كل رفعة مقصوصة مجمّعة بالأوردر (#57833 ليه 3 رفعات ناجحة) + الحالة الحية من شوبيفاي (`Q_PARTIAL_LIST` بلا transactions — سقف التكلفة، 25 أوردر/نداء) + D1. الحالات:
  | `state` | معناها |
  |---|---|
  | `ready` | S1 = `Delivered` · S2 ∈ `Shipped`/`In-Return`/`Returned` · مندوب Bosta · فيه باقي |
  | `exists` | استرداد الباقي موجود على شوبيفاي (ملاحظة `Bosta partial refund <تتبع>`) ولسه ما اتسجّلش في D1 → D1 بس |
  | `blocked` | سبب مكتوب (S1/S2 مش في المسموح · ملغي · مفيش مستحق/باقي · مندوب مش Bosta · الباقي أكبر من المتاح) |
  | `done` | صف `bosta_partial_refund` لنفس رقم التتبع في D1 |
  `Returned` مسموح **بتحذير** (العميل غالبًا أخد فلوسه فعلًا — قرار أحمد 15-11).
- **الباقي (مصدره الـ Worker مش المتصفح):** `المستحق الحالي على شوبيفاي − 2000` لو جزء بوسطة لسه ما اتسجّلش، و`= المستحق` لو اتسجّل (D1: صف `bosta_cash_cycle` بـ`grossCollected` ≤ −2000). لو ≠ `codRemainder` وقت الرفع ⇒ `needsReason` (سبب إجباري ≥ 3 حروف) والرقمين بيتعرضوا.
- 🆕 **`bostaPartialCheck`** (قراءة، transactions كاملة) و**`bostaPartialPay`**: **حاجتين بس** — `createRefund` بالباقي (شوبيفاي الأول؛ فشلها = صفر كتابة) ثم صف D1 `refund`. مفيش صف بوسطة ولا لمس لجزء الـ 2000.
  - الصف: `extra.source='bosta_partial_refund'` · `courier` = اسم الموظف من `employee` (`Ahmed_Ibraheem` ← «Ahmed Ibraheem») · `courierCollect` سالب = الباقي · `batchId='bosta-partial-<تتبع>'` · `batchExpected {orders:1, payOrders:0, refundOrders:1, collect:-X, net:-X}` · `trackingNumber` · `slot='S2'` · `partialRefund {…}` (السقف · المستحق قبل · `codRemainderRecorded` · S1/S2 · السبب · `shopifyRefundId`).
  - **طرق الدفع:** `paymentMethods {instapay, wallet}` فقط (**نقدي مرفوض**) ومجموعها = الباقي بالظبط، و`paymentAccounts` (لو اتبعتت) كل طريقة مجموع حساباتها = مبلغها.
  - `expected {remainder, owed, s2}` بيتقارنوا بالحالي (`stale`) · `ack:true` إلزامي (`needsAck`) · `reason` لو `needsReason`.
  - D1 وقعت بعد نجاح شوبيفاي ⇒ `refundCreated:true` والإعادة آمنة (الاسترداد بيتعرف بالملاحظة = حالة `exists`، D1 بس).
- 🔴 **حارس `bostaS1Check` (قرار أحمد):** لو اللي بوسطة دفعته = 2000 والمستحق أكبر ⇒ `refund.max = 2000` و`options = [2000]` و`cappedByBosta:true` (+`partialRemainder`) — مفيش اختيار 2500 بالغلط؛ الزيادة من التاب الجديدة. أي حالة تانية (زي #48116: 1150/1250) ما اتغيّرتش.
- 🔴 **عقد الخزنة:** `Treasury-Ledger` ≥ **v1.9.0** بتقرا `extra.source='bosta_partial_refund'` (ملاحظة «استرداد جزئي بوسطة» + عيلة بوسطة في المقارنة). **انشر الخزنة قبل أول تسجيل.** `courierCollect` السالب = الخزنة بتدفع للموظف.
- 🔴 **`codPayment.min = 3.19.0` في هب الشحن — انشر الـ Worker قبل الصفحة.**
- ⚠️ **المقيس 15-11-2026 على شوبيفاي:** من 49 أوردر مقصوص: 9 `In-Return` · 40 `Returned` (أغلبهم لسه عليهم المستحق كامل ومفيش استرداد اتسجّل) — يعني الطابور هيبدأ بـ 9 `ready` و40 `ready` بتحذير Returned. ⚠️ **ما اتجرّبش على شوبيفاي/D1 حقيقيين** — أول تسجيل حقيقي = #63994 (باقي 500).
- الفحص: `node bosta-partial-check.mjs` **73 بند** (الطابور · كل الحالات · الاسترداد بالباقي فقط · الصف والخزنة · stale/ack/سبب/طرق دفع · شوبيفاي رفضت · D1 وقعت · حارس bostaS1Check) · `bosta-cash-cycle-check` 243 · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19 · `check-log-values` ✓.

## 💸 Worker v3.18.0 — استرداد بوسطة (CRP) بيتعمل على شوبيفاي من نافذة «فحص شحنات بوسطة» بمبلغ يختاره الموظف (15-11-2026)

- 🔴 **الحالة (#48116):** S1 `4371696766` (1325) · RTO `5632517136` (رسوم 133.38 — اتسجّلت) · Customer Return Pickup `6598619692` (**−1150** · Net −1274.26 · بوسطة دفعت 1150 نقدًا للعميل). شوبيفاي: `totalRefunded = 0` و`totalOutstanding = −1250` («Refund owed») — الـ Refund الأول (26-07) والتاني (26-09) **بصفر** (اتكتبوا وقت الاستبدال وبعد شيل منتجه). مسار الملف كان بيمنعها (−1150 ≠ −1250)، ومسار النافذة كان بيسجّل D1 بس (قرار 14-11 «أ»). السابقة: #49080 و#49231 اتسجّلوا من الملف بـ REFUND حقيقي على بوابة COD يوم 13-11 (نفس شكل الأوردر).
- 🔴 **قرار أحمد 15-11-2026 بيلغي «أ»:** الأداة هي اللي بتعمل الاسترداد على شوبيفاي، بعد **تنبيه وتأكيد يدوي**، والموظف **بيختار** المبلغ (زرارين جاهزين أو رقم حر) — فرق الـ 100 (1250 مقابل 1150) غلطة رفع شحنة على بوسطة من عندنا، ومش مطلوب تفسيره في الأداة.
- 🆕 **`bostaS1Check`:** كل شحنة S2 سالبة بتاخد `refund` (خطة الاسترداد) — الكشف بـ **`totalOutstanding`** (المستحق `owed`) مش `totalRefunded` بس (بيعالج التحذير الكاذب لو الاسترداد اتحسب جوّه استبدال):
  | `refund.state` | معناها | اللي بيحصل |
  |---|---|---|
  | `exists` | استرداد مقابل موجود (ملاحظة refund فيها رقم التتبع، أو `totalRefunded ≥ المطلوب`) | سجل D1 بس، بلا كتابة على شوبيفاي |
  | `create` | شوبيفاي عليها مستحق (`owed > 0`) ≠ اللي بوسطة دفعته (`need`) | استرداد على شوبيفاي بمبلغ يختاره الموظف |
  | `nothing_owed` | `owed = 0` ولا استرداد مسجّل | سجل D1 بس **بتأكيد صريح** + تحذير (`shopifyRefundMissing=true`) |
  - `create` بيرجّع `owed` · `need` · `max` = **min(المتاح للاسترداد = SALE ناجحة − totalRefunded، الأكبر بين owed وneed)** · `options` (need وowed بعد فلترة `≤ max`). المستحق == المدفوع بالظبط لسه «سجّله بملف الـ Cash-out العادي» (مسار الملف بيعمل `createRefund`).
  - ورد الفحص فيه كمان `shopifyOwed`.
- 🆕 **`bostaPayS1`:** بياخد `refund: { amount, reason, ack }`.
  - `create` من غير `refund.amount` ⇒ `needsRefundChoice` بلا أي كتابة (**صفحة قديمة مابتكتبش على شوبيفاي بالغلط**) · بلا `ack:true` ⇒ `needsAck` · مبلغ ≤ 0 أو > `max` ⇒ رفض · مبلغ ≠ need وowed ⇒ **`reason` إجباري** (≥ 3 حروف) وإلا `needsReason`.
  - `expected.owed` و`expected.refundState` بيتقارنوا بالحالي (`stale`) — خدمة العملاء لو عدّلت الأوردر بين الفحص والتسجيل.
  - `nothing_owed` ⇒ بيطلب `refund.ack:true` (D1 بس).
  - **ترتيب الكتابة:** شوبيفاي الأول (`createRefund` بـ`note = "Bosta <النوع> <رقم التتبع>"`) ثم D1. شوبيفاي رفضت ⇒ صفر كتابة. D1 وقعت بعد نجاح شوبيفاي ⇒ `refundCreated:true` والإعادة آمنة: الاسترداد بيتعرف بالـ note (حالة `exists`) فمبيتكررش.
  - `createRefund` بقى بياخد `note` اختياري (باقي المستدعين ما اتغيّروا) و`Q_BOSTA_ORDERS` بيجيب `refunds { id note totalRefundedSet }`.
- ✅ **الخزنة ما اتأثرتش:** `courierCollect` = **Net بوسطة** (−1274.26) و`value_after` = إجمالي بوسطة (1150) — مبلغ شوبيفاي المختار **منفصل** ومخزّن في `extra`: `refundState` · `shopifyRefundCreated` · `shopifyRefundId` · `shopifyRefundAmount` · `bostaRefundGross` · `shopifyOwedBefore` · `shopifyOwedAfter` · `refundReason`. `shopifyRefundMissing` بقى `true` في `nothing_owed` بس. **مفحوص:** مفيش أي قارئ لـ`shopifyRefundMissing` في الريبوهات التلاتة (الخزنة بتقرا أعمدة محددة وده مش منهم).
- ⚠️ **أثر على كارت التسوية في الخزنة (قرار تشغيلي):** لو الموظف اختار 1150 والمستحق 1250 هيفضل «مستحق 100» على شوبيفاي فكارت التسوية بيفضل «مؤقتة» لحد ما خدمة العملاء تقفله — وده المقصود (التذكرة ظاهرة). لو اختار 1250 المستحق بيتقفل والفرق بين شوبيفاي والدفتر (100) بيتخزّن في `extra` بس.
- ⚠️ **حدود معروفة:** `allocateRefundTransactions` بتحسب سقف كل SALE من مبلغها الأصلي (مش المتبقي بعد استردادات سابقة) — بيفشل بأمان (شوبيفاي بترفض + `max` بيحسب المتاح فعليًا) · مفيش قيد UNIQUE ضد ضغطتين متوازيتين (الواجهة بتقفل الزرار أثناء التسجيل، وإعادة الفحص بتشوف الـ note) · **ما اتجرّبش على شوبيفاي حقيقية** (بوسطة رفضت المفتاح المتحقن 401 وقت الفحص). أول استرداد حقيقي = #48116 (S1 ← RTO ← CRP).
- 🔴 **`codPayment.min = 3.18.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الصفحة الجديدة بتسجّل CRP في D1 بس وشوبيفاي بتفضل «مستحق».
- الفحص: `node bosta-cash-cycle-check.mjs` **243 بند** (+§⑪: #48116 بأرقامه · شوبيفاي رفضت · D1 وقعت بعد الاسترداد · المستحق بعد الاسترداد 100 · مبلغ حر بسبب · الحد = المتاح للاسترداد 325 · nothing_owed · صفحة قديمة) + تعديل بنود §⑧ (الـ CRP بقت بتعمل createRefund) · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19 · `check-log-values` ✓.

## 🏷️ Worker v3.17.1 — `extra.legKind='rto_fee'` على صف الـ RTO من ملف الـ Cash-out كمان + الخزنة بقت بتقراه (15-11-2026)

- **ليه:** `Treasury-Ledger` Worker ≥ 1.8.0 بيقرا `extra.legKind` ويكتب لشحنة الـ RTO ملاحظة «صافي بوسطة [شحنة فشل توصيلها RTO]» (والباقي «صافي بوسطة»). المفتاح كان بيتكتب في مسار «فحص شحنات من بوسطة» (`bostaPayS1`) بس.
- **التعديل:** `buildBostaExtra` بيكتب `legKind:'rto_fee'` لصف **الملف** لو `Order Type` = `RETURN_TO_ORIGIN`/`RTO` (بعد `toUpperCase` وتحويل المسافة/الشرطة لـ `_` — فـ«Return to Origin» تتعرف) **و**الصف `kind='none'` (بدون تحصيل). صف الملف بيفضل بـ`bostaOrderType` الخام زي ما هو. `extend` (مسار `bostaPayS1`) لسه بيغلب.
- 🔴 **عقد الخزنة:** مفتاح `legKind` **جديد في عقد القراءة** (إضافة بحتة، الخزنة بتقرا أعمدة محددة) — أي تغيير في اسمه أو قيمته `rto_fee` لازم ينزل في `Treasury-Ledger` (`SRC_COLS` · `buildSession`).
- ⚠️ شكل `Order Type` للـ RTO في ملف بوسطة الحقيقي **ما اتأكدش** (مفيش عيّنة في الريبو) — لو اتكتب بشكل تاني الصف بيتسجّل عادي بلا `legKind` والخزنة بتكتب «صافي بوسطة». `codPayment.min` ما اتغيّرش (3.17.0). صفر تغيير في أي رقم أو سلوك تسجيل. الصفوف المسجّلة قبل كده مش بتتحدّث.
- الفحص: `node bosta-cash-cycle-check.mjs` **207 بند** (+2 في §⑩: S1 صفر بلا علامة · RTO من الملف بصيغة «Return to Origin») · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19.

## 🧾 Worker v3.17.0 — شحنة RTO (كانت Exchange/CRP) = «رسوم فقط» في D1 بس + إصلاح سطر الدليل الكاذب (15-11-2026)

- 🔴 **الحالة (#47530):** أوردر S1 (Send 5275) ثم S2: الشحنة الأولى `3505408529` بوسطة قفلتها **Return to Origin** بعد محاولات توصيل فاشلة (`oldType=EXCHANGE`) وحاسبتنا عليها، واتعملت S2 تانية بدلها (`7217235847` Exchange +100). النوع 20 مع `oldType ≠ SEND` كان بيتمنع بـ«نوع مش مدعوم» ← رسوم بوسطة ما بتدخلش الخزنة. (مسار الملف كمان ما كانش بيحلها: الصف اللي إجماليه صفر لازم مستحق شوبيفاي = صفر، وهنا 75.)
- 🆕 **`bostaS1Check`/`bostaPayS1`:** النوع `20` + `oldType` غير `SEND` ⇒ `legKind='rto_fee'` (`leg='S2'`). **بشرط إجمالي صفر وأونلاين صفر** — أي مبلغ عليها = منع بسبب صريح (الأونلاين على الراجع ما اتقاسش). النوع 20 بلا `oldType` لسه «مش مدعوم». `oldType=SEND` لسه S1 زي ما كان.
- 🔴 **الخزنة بتاخد الـ Net مش الرسوم (قرار أحمد 15-11-2026):** `Net = إجمالي + FlexShip − رسوم`. الـ FlexShip (مصاريف شحن اتحصّلت من العميل على الفاشلة) داخل في الـ Net — #47530: رسوم **181.26** − FlexShip **100** = **−81.26** = اللي بوسطة خصمته فعلًا من الـ Cash-out (أحمد اتأكد من بوسطة). تسجيل −181.26 كان هيفرّق الخزنة عن التحويل الحقيقي بـ 100. الرسوم والـ FlexShip والـ Net كلهم متخزّنين في `extra` (`bostaFees` · `flexShipAmount` · `netValue`) فتقرير «تكلفة المحاولات الفاشلة» يقرا الرسوم الكاملة.
- ✅ **الصف:** `payment` · `value_after=0` · `noCollection=true` · `courierCollect` = Net · `slot='S2'` · `bostaOrderType='RETURN_TO_ORIGIN'` · `hasReturn` · `extra.legKind='rto_fee'` · `originalType` · `legOrigin='bosta_api'` · `batchId='bosta-leg-<تتبع>'` (جلسة مستقلة كاملة) · **صفر كتابة على شوبيفاي** · بوابة S1 زي باقي الـ S2. ملف الـ cash-out بتاعها لو اتسجّل بعدين: `done` + `catchUp`.
- ✅ **إصلاح:** الشحنة المسجّلة قبل كده بقت سببها **واحد بس** («اتسجّلت قبل كده»). كان دليل SALE بيعدّ تسجيلها هي نفسها (`legs.pos`) فيطلع سطر أحمر كاذب «مفيش SALE تغطي 5275 + 5275 — الموجود 5275». وبوابة S1 بتتخطّى الشحنة المسجّلة.
- ⏸️ **مؤجّل بقرار أحمد (ما اتنفّذش):** (١) Exchange +100 على #47530 — شوبيفاي فيها SALE ناجحة 5275 بس (كلها مصروفة على S1) والمتبقي 75 ≠ 100، والفكرة المطروحة `ackShopifyCaptureMissing` (D1 بس بتأكيد صريح) · (٢) تخفيف شرط «مستحق شوبيفاي = صفر» للصفوف الصفرية في **مسار الملف** (`bostaEvaluate`) — مش مطلوب لنافذة الفحص.
- 🔴 **`codPayment.min = 3.17.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الـ RTO بتفضل «نوع مش مدعوم» والسطر الكاذب بيفضل.
- الفحص: `node bosta-cash-cycle-check.mjs` **205 بند** (وقتها) (+24 في §⑨: #47530 بأرقامه الحقيقية · RTO قبل S1 · Net غلط stale · عقد الخزنة · RTO بمبلغ · بلا oldType · إعادة التسجيل · ملف الـ cash-out بعدين) · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19 · `check-log-values` ✓. ⚠️ **ما اتجرّب على بوسطة/شوبيفاي/D1 حقيقيين** (مفتاح بوسطة مش متاح للجلسة دي) — أول تسجيل حقيقي = RTO #47530 `3505408529` (Net −81.26)، و`Treasury-Ledger` ما اتفحصش (ريبو تاني) — لازم يتأكد إنه بيقبل صف `payment` بـ`value_after=0` و`courierCollect` سالب قبل التسجيل.

## 🧩 Worker v3.16.0 — تسجيل أي شحنة من بوسطة (S1 + Exchange + Customer Return Pickup) في D1 بس (14-11-2026)

- 🔴 **المشكلة (#46008 الحقيقي):** أوردر له 3 شحنات في بوسطة — Send 9619903860 (+4200 · Net 4036.98 · WEDCOD01JUL26) · Exchange 4132677759 (+500 · Net 352.94 · MONCOD03AUG26) · Customer Return Pickup 5671180009 (−300 · Net −433.38 · MONCOD10AUG26) — ومفيش ولا صف `cod_payment` في D1 (يعني ولا واحدة دخلت الخزنة). شوبيفاي: SALE ناجحة 4200 (COD · 21-07) + 500 (manual · 29-08) · refunds كلها بصفر · المتبقي **−2300**. v3.13.0 كانت بتمنع أي شحنة مش S1 (وCRP لأن إجماليها سالب)، ومسار الملف بيشترط الإجمالي == المتبقي بالقرش (500 و−300 مقابل −2300 ← مستحيل حتى بعد تسجيل S1).
- 🆕 **`bostaS1Check`/`bostaPayS1` (نفس الأسماء للتوافق) بقوا بيقبلوا `Exchange` (typeCode 30) و`Customer Return Pickup` (25) كـ S2** — أي نوع تاني ممنوع بسبب «نوع مش مدعوم». كل مرشّح بيرجّع `leg` (`S1`|`S2`) و`afterS1` و`refundMissing` و`notes`.
- 🔴 **كلهم D1 بس — صفر كتابة على شوبيفاي (مفيش `createTransaction` ولا `createRefund`):** `slot='S2'` للغير S1 (مايفتحش بوابة S2 لغيره) · `type` = `payment`/`refund` حسب إشارة الإجمالي · `courierCollect` = Net · `batchId='bosta-leg-<تتبع>'` (جلسة مستقلة كاملة — `payOrders`/`refundOrders` حسب الإشارة، `collect`=`net`=Net سالب للاسترداد) · `extra.legOrigin='bosta_api'` (و`s1Origin` للـ S1 كمان) · الـ Cash-out الحقيقي من بوسطة. ⚠️ **ملف الـ cash-out بتاعهم لو اتسجّل بعدين**: الصف بيبان `done` + `catchUp` (الاستعلامين بيقروا `COALESCE(legOrigin, s1Origin)`) والواجهة بتطرحه من `ctx`.
- 🔴 **قواعد الدليل (لأن شوبيفاي مابيتلمسش — ⚠️ بند «السالب» اتعدّل في v3.18.0: الاسترداد بيتعمل على شوبيفاي فعلاً):** ① **الموجب**: مجموع الشحنات الموجبة المسجّلة للأوردر من بوسطة (`bostaOrderLegs` — بيقرا `extra` في JS) + دي ≤ مجموع SALE الناجحة. #46008: S1 4200 ≤ 4700 ثم Exchange 4200+500 ≤ 4700 — والـ 4700 اتستهلكت بالظبط فتسجيل نفس الفلوس مرتين مستحيل. ② لو المتبقي == إجمالي الشحنة: الأوردر لسه ما اتحصّلش ← «سجّله بملف الـ Cash-out العادي» (المسار العادي بيعمل الحركة على شوبيفاي). ③ **السالب (قرار أحمد 14-11-2026 «أ»)**: لو `totalRefunded` على شوبيفاي < (استردادات بوسطة المسجّلة + دي) ← `refundMissing=true`: بيتسجّل في D1 بس و**بتأكيد صريح** (`ackRefundMissing:true` وإلا `needsAck`) و`extra.shopifyRefundMissing=true` و`status:'warning'` — **مفيش `createRefund`** (شوبيفاي بيفضل بالمتبقي −2300 اللي بينبّه خدمة العملاء).
- 🔴 **بوابة S1:** شحنة S2 ما تتسجّلش إلا بعد S1. الفحص بيسمح باختيارها مع S1 قابلة في نفس الدفعة (`afterS1:true`)، و`bostaPayS1` **صارم لحظة الكتابة** (`needsS1`). فالواجهة لازم تسجّل S1 الأول وبعدين الباقي واحدة واحدة.
- ⚠️ **رقم S2 على ميتافيلد شوبيفاي مابيمنعش** (ميتافيلد واحد بيشيل رقم تتبع واحد والأوردر ممكن يبقى عليه أكتر من شحنة S2) — ملاحظة في `notes` بس. الأمان من البحث بـ`businessReference` + الـ Net/الـ Cash-out المقروءين من بوسطة.
- ⚠️ **حدود معروفة:** دليل الموجب بيحسب شحنات بوسطة المسجّلة بس — لو فلوس تانية اتسجّلت على نفس الأوردر بأداة المناديب هتتعدّ في SALE ومش في الخصم (تساهل). و`Treasury-Ledger` **ما اتفحصش في الجلسة دي** (ريبو تاني) — صفوف `source='bosta_cash_cycle'` مستثناة من مقارنة شوبيفاي (`BOSTA_NET` v1.1.0) فصف `refund` بلا استرداد على شوبيفاي المفروض مايتعلّمش، بس **لازم يتأكد قبل أول تسجيل حقيقي**.
- 🔴 **`codPayment.min = 3.16.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم نافذة الفحص بتفضل تمنع الشحنات الغير S1.
- الفحص: `node bosta-cash-cycle-check.mjs` **181 بند** (+ §⑧: #46008 بالأرقام الحقيقية · S2 قبل S1 · CRP بلا تأكيد · حارس التكرار · Exchange بلا S1 · المتبقي = الاسترداد · استرداد موجود على شوبيفاي · ملفات الـ cash-out بتاعتهم بعد كده) · `order-kind-check` 25 · `free-shipping-check` 52 · `log-filters-check` 19 · `check-log-values` ✓. ⚠️ **ما اتجرّب على بوسطة/شوبيفاي/D1 حقيقيين** (مفتاح بوسطة مش متاح للجلسة دي) — أول تسجيل حقيقي = #46008 (ابدأ بـ S1 ثم Exchange ثم CRP).

## 🆓 Worker v3.15.0 · الواجهة v3.9.0 — الشحن المجاني على الاسترجاع/الاستبدال (S2): أجر المندوب 75 بعد تأكيد الموظف (14-11-2026)

- 🔴 **الفجوة (اتكشفت على #65609):** v3.14.0 كانت بتسيب أي أوردر عليه مرتجع (`hasReturn`) برّه القاعدة. أوردر شحنه 0 واتعمله مرتجع من غير ما حد يسجّل رسوم مرتجع على شوبيفاي (`returnShippingFees` فاضية) = المندوب بيروح يستلم المرتجع ومحدش بيحسب له أجره، والخزنة بتدفع مبلغ الاسترداد بس (**-200 بدل -275**). مقيس على شوبيفاي: #65609 استرجاع كلي (قطعة واحدة، `currentQuantity: 0`) · رسوم مرتجع صفر · شحن 0 · المندوب Abo Selim · وصف S1 اتسجّل 14:31 بـ`courierCollect=125` (خصم v3.14.0 اشتغل صح).
- ✅ **القاعدة (قرار أحمد 14-11-2026 — نفس `courierFeePolicy` ونفس التنبيه والتأكيد زي S1):** أوردر عليه مرتجع/استبدال **و** رسوم المرتجع على شوبيفاي = 0 **و** شحنه الأصلي = 0 ← مندوب عادي: **أجر 75 ثابتة** (نفس `COURIER_FLAT_FEE`) · `Showroom`: تأكيد **بلا أجر** · بلا مندوب: `courierMissing` (التسجيل ممنوع) · `Bosta`: بلا تغيير. رسوم مرتجع > 0 (75/150) **أو** شحن أصلي > 0 ← **الحساب القديم بالظبط** بلا تنبيه.
- ✅ **المعادلة هي نفسها** `courierCollect = المبلغ − الأجر`: تحصيل فرق استبدال 100 ← **25** · استرداد 200 ← **−275** (الخزنة بتدفع 200 للعميل + 75 أجر المندوب). `collectBase` سالب للاسترداد.
- 🔴 **`refund` كان من غير أي حارس** (v3.14.0 غطّت `pay` بس). دلوقتي `refund` بيعيد قراءة الأوردر **قبل أي كتابة** (فشل القراءة = وقف نضيف) وبيفرض التأكيد زي `pay` (`blocked:true` بلا كتابة · لا شوبيفاي ولا D1). و`orderFeePolicy` بقت بتغطّي الاسترداد (`outstanding<0`) على أوردر المرتجع — كانت بتستثنيه بـ`!canMarkAsPaid`. متبقي = 0 على أوردر مرتجع ← خارج القاعدة (مفيش حاجة تتسجّل).
- 🆕 `preview` بيرجّع `feeLeg` (`'return'` | `null`). `extra.freeShipping.leg = 'return'` بيتكتب للصفوف دي بس (الصفوف الأقدم و S1 مالهاش الحقل)، و`freeShippingAckOk` بيقارن `leg` كمان: **نسخة صفحة قديمة (v3.8.0) بتبعت تأكيد من غير `leg` بتتمنع على المرتجع** بدل ما تتسجّل بلا أجر.
- ⚠️ **الصفوف القديمة ما اتلمستش (قرار أحمد):** من 01-09 فيه **9 صفوف** مرتجع/استرداد برسوم 0 (7 بلا نوع محفوظ + 2 `full_return`) — شحنها الأصلي مش متخزّن في D1 فمش معروف كام واحد منهم كان مجاني فعلًا. زي الـ 26 أوردر بتوع v3.14.0: **ما يتعملش عليهم إجراء**.
- ⚠️ **عقد الخزنة:** `courierCollect` نفس معناه، و`leg` إضافة بحتة. الخزنة (`Treasury-Ledger` ≥ v1.6.0) **بتقرا `extra.freeShipping.courierFee` فعلاً** من أي صف تحصيل مؤكَّد من غير فلتر على النوع، فصفوف `refund` بتتحسب زي `payment` — مفيش تعديل مطلوب هناك (مفحوص 14-11-2026 بمحاكاة #65609 على `compare_orders`: `MATCH`). ⚠️ **ملاحظة تسوية (قرار أحمد):** كارت «تفصيل المبلغ» في الخزنة بيطلّع «فرق غير مفسَّر» لأجر المندوب على **الاسترداد الكلي المجاني** (#65609: 150 · وبالسلوك القديم 75) لأن الخصم المحدود (`deducted`) سقفه المتحصَّل الصافي وبيبقى صفر بعد الاسترداد — بينما التحصيل المجاني العادي خسارته صفر. ده خاص بكارت التسوية بس (مش المقارنة ولا تأكيد التوريد)، ومحتاج قرار لو الأجر ما يتعدّش خسارة.
- ⚠️ **`multiCycle`:** `returnShipping` بيتجمّع من **كل** دورات المرتجع — لو أي دورة فيها رسوم فالأوردر كله بيتحسب القديم. مش اتغيّر.
- 🔴 **`codPayment.min = 3.15.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الاسترداد بيتسجّل بلا أجر وبلا تنبيه (الفجوة الأصلية).
- الفحص: `node free-shipping-check.mjs` **52 بند** (+23: مرتجع بلا رسوم · برسوم 75 · شحن أصلي 75 · Showroom · بلا مندوب · Bosta · متبقي صفر · استرداد بلا تأكيد/بتأكيد بلا `leg`/مؤكَّد · فشل قراءة · استبدال بفرق) · `order-kind-check` 25 · `bosta-cash-cycle-check` 152 · `log-filters-check` 19 · `check-log-values` ✓. وفي الهب: `docs/cod-freeship-check.mjs` **57 بند** (متصفح فعلي · §⑦ الجديد).
- ⚠️ **الصفحتين اتعدّلوا يدويًا (`index.html` v3.9.0 هنا + `COD-Payment-Center.html` في الهب بنفس الكتلة بالحرف)** — **ممنوع تشغّل `port-standalone.py`** (بيمسح تمريرات الهب). ⚠️ **ما اتجرّبش على شوبيفاي ولا D1 حقيقيين** — أول استرداد حقيقي بعد النشر هو الاختبار الفعلي (راجع صف الـ `extra.freeShipping` ثم الخزنة).

## 🆓 Worker v3.14.0 · الواجهة v3.8.0 — الشحن المجاني: خصم رسوم المندوب بعد تأكيد الموظف (14-11-2026)

- 🔴 **العطل (#64603):** `courierCollect = amount − شحن شوبيفاي`. أوردر شحنه 0 (خدمة العملاء شالت سطر الشحن — `totalShippingPriceSet` الأصلي 75 والحالي 0 — أو الأوردر اتعمل من الأول بلا شحن) كان بيطلّع المندوب بيورّد الأوردر كامل (4,150 بدل 4,075) والمندوب بياخد أجره في كل الأحوال. من 01-09: **26 أوردر مندوب عادي** بشحن صفر (24 قبل نافذة الخزنة · 2 جوّاها) + 62 Showroom (سليمة). **الـ 26 دول: قرار أحمد 14-11 ما يتعملش عليهم أي إجراء.**
- ✅ **القاعدة (`courierFeePolicy` §COURIER-FEE — مصدر واحد):** الشحن على شوبيفاي > 0 ← الحساب القديم · شحن 0 + مندوب عادي ← **رسوم 75 (`COURIER_FLAT_FEE`) تتخصم** بعد تأكيد الموظف · شحن 0 + `Showroom` ← تأكيد **بلا خصم** · شحن 0 + `Bosta` ← بلا تغيير (مسار بوسطة) · شحن 0 + **بلا مندوب** ← `courierMissing`: التسجيل ممنوع («حدد المندوب») · أوردر عليه مرتجع/استبدال ← **خارج النطاق** *(اتغيّر في v3.15.0 فوق — بقى جوّه النطاق لو رسوم المرتجع على شوبيفاي = 0)*.
  ⚠️ **Showroom بشحن أكبر من 0 = أوردر عادي** (قرار أحمد — 19 أوردر سابقين اتخصم منهم 75/100 وده سليم) · **والمندوب العادي بشحن 100/150 بيتخصم منه شحن شوبيفاي زي الأول** (الـ 75 للشحن المجاني بس).
- 🆕 `preview` بيرجّع `freeShipping` · `courierFee` · `courierKind` (`courier`|`showroom`) · `courierMissing` · `flatFee`. الأجر بيتحدد من **مندوب الأوردر** (`custom.courier`) مش مندوب الجلسة.
- 🔴 **`pay` بيفرض القاعدة:** بيعيد قراءة الأوردر من شوبيفاي **قبل أي كتابة** (فشل القراءة = وقف نضيف)، ولو شحنه مجاني ومفيش `orderMeta.freeShipping` مطابق (النوع والأجر) ← `blocked:true` بلا كتابة (حارس صفحة قديمة). و`courierCollect` للأوردر ده **بيتحسب في الـ Worker** (مبلغ التسجيل − الأجر) مش من المتصفح. نفس الشيء على مسار الأوردر المسجّل مسبقًا (`getPreRegPayState` بقى بيقرا `courier`).
- 🆕 **السجل:** `extra.freeShipping = { confirmed, confirmedBy, confirmedAt, courierKind, courierFee, shopifyShipping:0 }` للأوردرات دي بس. ⚠️ **عقد الخزنة:** `courierCollect` نفس معناه (اللي المندوب يورّده فعلاً)، والمفتاح الجديد إضافة بحتة. `Treasury-Ledger` v1.6.0 (14-11-2026) بقت بتقرا `extra.freeShipping.courierFee` في المقارنة مع شوبيفاي (`compareOrder` كانت بتحسب المتوقع بـ`currentShippingPriceSet` فقط)، وإلا كانت هتعلّم الأوردر `SHORT` (مندوب عادي) أو `OVER` (Showroom) كاذب وتظهر الفرق «غير مفسَّر» في كارت التسوية.
- **الواجهة (الاتنين):** شارة «🆓 مجاني · خصم 75/بلا خصم» في خلية «شحن» + سطر تحت الأوردر بالأرقام (200 − 75 = 125) + زرار «أؤكد» وزرار الدفع **مقفول** لحد ما كل أوردر مجاني يتأكد (وفحص تاني في `confirmBulkPay` وفي `doBulkPayAndRefund`) + سطر «🆓 شحن مجاني (N)» في نافذة التأكيد. صافي المندوب بيتحسب بعد الخصم من أول لحظة (مش بعد التأكيد) عشان طرق الدفع ما تتغيّرش تحت إيد الموظف. الأوردر بلا مندوب: تنبيه أحمر بلا زرار.
- 🔴 **`codPayment.min = 3.14.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم الأوردر بشحن 0 بيتسجّل كامل من غير تنبيه.
- ⚠️ **الصفحتين اتعدّلوا يدويًا (الواجهة المستقلة + `COD-Payment-Center.html` في الهب)** — **ممنوع تشغّل `port-standalone.py` بعد كده**: بيمسح تعديلات الهب (v1.66 → v1.86).
- الفحص: `node free-shipping-check.mjs` (**29 بند** — Worker بشوبيفاي ووكيل D1 وهميين) + `order-kind-check` 25 · `bosta-cash-cycle-check` 152 · `log-filters-check` 19. وفي الهب: `docs/cod-freeship-check.mjs` (35 بند · متصفح فعلي).
- ⚠️ **ما اتجرّبش على شوبيفاي ولا D1 حقيقيين.** أول أوردر حقيقي بشحن مجاني بعد النشر هو الاختبار الفعلي (راجع صف الـ `extra.freeShipping` والخزنة).

## 🔴 الواجهة v3.7.1 — إجمالي الشحن الإضافي ≠ القايمة (05-11-2026)

**العطل:** `getTotalExtraShipping()` كانت بتجمع **كل** بند في `extraEntries` (حتى `error`/`notfound`/`loading` اللي الموظف كتب مبلغه)، بينما `extraShipping[]` المبعوتة بتتفلتر بـ `status==='ok'`. فالجلسة بتتسجّل بـ `extraShippingTotal` و`batchExpected.net` أكبر من مجموع القايمة، وزرار الدفع ما كانش بيتقفل (الفحص على البنود `ok` بس). النتيجة: الخزنة (`Treasury-Ledger`) بترفض الجلسة («بيانات المصدر فيها مشكلة») ويتعلّق التأكيد.
**حالة حقيقية:** جلسة `5f1af2a7-ee87-4f11-a0de-6073d79c3118` (24-10-2026) — الإجمالي 225 والقايمة 75 (`#61774`) والمتوقع 41,675 مقابل المحسوب 41,825. الصفوف الـ 13 كاملة؛ الفرق 150 = بندين اتحسبوا في الإجمالي وما دخلوش القايمة. **هويتهم مش متخزّنة في اللوج**، والفرق ده قرار أحمد 05-11 يتساب (الجلسة تتعالج يدويًا).
**الإصلاح:** الإجمالي بيتحسب من البنود `ok` بس (نفس فلتر القايمة)، وزرار التسجيل بيتقفل لو فيه بند مش `ok` (`getExtraNotOk()`)، والفحص بيتكرر في `confirmBulkPay` و`doBulkPayAndRefund`.
⛔ **عقد الخزنة ما اتغيّرش** (نفس المفاتيح) — بس المبدأ دلوقتي: `extraShippingTotal` = Σ `extraShipping[].amount` دايمًا من المصدر.
⚠️ **التعديل في `index.html` لازم يتبعه المولّد ودفعة في `Delivery-COD-Operations-Center`** (قسم «نسختان من الواجهة» فوق) — وإلا نسخة المركز تفضل بالعطل.

## 🔓 تعديل على v3.13.0 (بلا رفع رقم النسخة) — Paid At مش شرط على الملف (13-11-2026)

- **الطلب (أحمد):** ملف فيه Paid At مختلف (مثال: صفين `29-07-2026` وباقي الصفوف `03-08-2026`) كان بيتوقف كله. الشرط اتشال بالكامل.
- 🔴 **الـ Worker:** اتشال سبب «Paid At مختلف عن الملف» من `bostaLocalReasons`. `extra.paidAt` بقى **تاريخ الصف نفسه** (`n.paidAt || ctx.paidAt`). `ctx.paidAt` لسه لازم يبقى تاريخ صالح (`bostaCheckCtx`) واتحوّل لـ**أقدم** Paid At في الملف — بيُستخدم كحد أدنى لفحص «اتسجّل قبل كده».
- ⚠️ **Cash-out ID لسه لازم يكون موحّد** — وجلسة الخزنة `bosta-<Cash-out ID>` ما اتغيّرتش.
- ⚠️ ما اتجرّبش على ملف حقيقي. الفحص: `bosta-cash-cycle-check.mjs` 152 بند.
- 🔴 **انشر الـ Worker قبل الصفحة** (`codPayment.min` ما اتغيّرش — على Worker أقدم الصفوف المختلفة هتتمنع بنفس السبب القديم).

## 🔎 Worker v3.13.0 — S1 من بوسطة مباشرة (بديل رفع ملف الـ Cash-out القديم) (10-11-2026)

- 🔴 **المشكلة:** بوابة S2 (v3.12.0) بتمنع S2 قبل S1، وS1 اللي اتحوّل في cash-out قديم عمره ما اتعمله رفع (مثال #49395: S1 في `WEDCOD05AUG26` · S2 في `WEDCOD12AUG26`) مالوش طريق غير تسجيل يدوي في D1. الـ Net بتاعه لازم يدخل الخزنة (قرار أحمد: cash-outs أغسطس الـ Net بتاعها **ما دخلش** الخزنة بأي طريقة تانية).
- 🆕 **`bostaS1Check`** (POST + `action` · **قراءة بس**): بيقرا شحنات الأوردر من بوسطة (`POST /deliveries/search` بالمرجع ثم `GET /deliveries/business/{tn}` لكل شحنة ≤ 5، مهلة 8 ث) + شوبيفاي + D1، ويرجّع **كل** الشحنات بأدلتها (النوع بالكود · الحالة · الإجمالي · الصافي · الرسوم · Cash-out وتاريخه بتوقيت القاهرة · الدفع الأونلاين) و`blockers` لكل واحدة. **الموظف هو اللي بيختار** — مفيش اختيار تلقائي حتى لو شحنة واحدة (قرار أحمد: أكتر من SEND أو S1 رجع RTO).
- 🆕 **`bostaPayS1`** (كتابة **D1 بس** — صفر `createTransaction`): بيعيد التقييم كله لحظة الكتابة ويرفض (`stale:true`) لو `expected` (إجمالي · صافي · Cash-out) اللي الموظف شافها اتغيّرت. الصف: `type='payment'` · `courierCollect = الصافي` · `extra.slot='S1'` · `source='bosta_cash_cycle'` · **`s1Origin='bosta_api'`** · `s1Catchup=true` · `s1CatchupForTracking` (S2 اللي طلب الفحص) · `cashOutId` الحقيقي (من بوسطة) · `shopifyCaptured='0.00'`.
- 🔴 **عقد الخزنة (`Treasury-Ledger` v1.4.0 اتقرا):** `batchId = bosta-s1-<trackingNumber>` — **مش** `bosta-<CashOutId>`. السبب: الجلسة `UNIQUE` في `treasury_confirmations` ولو اتأكدت ما بتقبلش صف بعدها، و`batchExpected` بيتاخد من **أول صف بالـ id** — صف بـ`orders=1` جوّه جلسة ملف `orders=N` بيخلّيها «ناقصة» غلط. الجلسة المستقلة `batchExpected = {orders:1, payOrders:1, refundOrders:0, collect:net, net}` = **كاملة** والخزنة بتجمّعها مع باقي المعلّق لنفس المندوب (Bosta).
- 🔴 **الأرقام (مقيسة على 186/186 صف من `WEDCOD12AUG26` قبل الاعتماد):** الإجمالي = `total_amount − flex_ship_amount + paymentInfo.amount (SUCCEEDED)` · الصافي = `total_amount + paymentInfo.amount − bosta_fees` (الأوردر الأونلاين `cod` و`total_amount` بتوعه صفر والمبلغ في `paymentInfo`). `capturedStatus ≠ SUCCEEDED` = منع بالحرف. تاريخ التحويل بتوقيت القاهرة طابق Paid At في كل الصفوف.
- 🔴 **أسباب المنع (كلها بتتعرض):** مش S1 (`typeCode 10` أو `20` بـ`oldType=SEND` — الفلترة بالكود) · بلا Cash Cycle · لسه ما اتحوّلتش · الأونلاين مش SUCCEEDED · رقم التتبع ≠ S1 على شوبيفاي (إلا أوردر قديم بلا تتبع قبل 13-09) · المندوب مش Bosta · **مفيش معاملة SALE ناجحة على شوبيفاي تغطي الإجمالي** (دليل إن فلوس S1 اتسجّلت) · الأوردر لسه متبقي عليه إجمالي S1 كله (يتسجّل بملف الـ Cash-out العادي) · اتسجّلت قبل كده (فحص D1 بـ tracking).
- ✅ مفتاح `PRE_REG_KV` بيتمسح **بعد نجاح السجل بس** لو المبلغ + `transactionId` مطابقين لمعاملة SALE ناجحة (`bostaClearPreReg` — مشتركة مع `prereg_s1`). السجل فشل = لا KV ولا شوبيفاي اتلمسوا.
- ✅ `bostaValidate` بيرجّع **`code:'S1_MISSING'`** على صف S2 الممنوع (الواجهة بتظهر زرار الفحص من الكود مش من النص) و**`catchUp:true`** على الصف المسجّل من بوسطة مباشرة: لو ملف الـ cash-out القديم اتسجّل بعدين، الواجهة بتطرح الصفوف دي من `ctx` (`orders` · `netTotal` · `payOrders`) فجلسة الملف تفضل كاملة.
- 🔴 **Secret جديد: `BOSTA_API_KEY`** (مفتاح **خام** بلا `Bearer` — EcomModa حساب واحد) على `cod-payment-center-worker` + **Promote**. غيابه = `bostaS1Check` بيرمي رسالة بتسمّيه، و`?action=diag` بيعرضه. ⚠️ منطق الماديات (`bostaShapeCandidate`) **نسخة** من `Bosta-Order-Lookup` v3.5.2 (`shapeFinance`) — أي تعديل في صيغة الصافي لازم ينزل على الاتنين (درس R1). ⛔ ما نداش `bosta-order-lookup-worker` بـHTTP (درس §PREREG: فشل صامت).
- 🔴 **`codPayment.min = 3.13.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** الفحص: `node bosta-cash-cycle-check.mjs` **153 بند** (+41 على §⑦) · `order-kind-check` 25 · `log-filters-check` 19.
- ⚠️ **ما اتجرّبش على بوسطة/شوبيفاي/D1 حقيقيين.** أول تسجيل حقيقي = #49395 (S1 `6579132603` → Net 4,791.74 في `WEDCOD05AUG26`). ⚠️ **عدم تطابق معروف:** عمليات التسجيل على أكتر من يوم في جلسة ملف واحدة بتبان «ناقصة» في عرض اليوم في الخزنة (هامش ±6 ساعات في `loadDaySessions`) — موجود قبل v3.13.0 ومحتاج فحص على جلسة بوسطة فعلية.
- ⚠️ **بدل «ثمن معروف» في v3.12.0 تحت:** S2 لأوردر S1 بتاعه اتحصّل خارج أي أداة بقى ليه طريق (الفحص من بوسطة)، بشرط وجود Cash Cycle متحوّل وSALE على شوبيفاي.

## 🚚 Worker v3.12.0 — تحصيل بوسطة: S1 المسجّل مسبقًا + بوابة S2 (10-11-2026)

- 🔴 **العطل (مثال حقيقي #49395 · #48465):** S1 اتحصّل بأداة التسجيل المسبق (02-08-2026، قبل ما D1 يبدأ يسجّلها يوم 15-08) فالـ Net بتاعه عمره ما دخل الخزنة، وصف S1 في ملف بوسطة كان بيتمنع (الإجمالي ≠ مستحق شوبيفاي الحالي = فرق S2). #49395: SALE ناجحة 4,975 بـ`transactionId 8545299431746` = نفس اللي في مفتاح `preReg:7102191829314`، والمتبقي 1,225.
- ✅ **`kind='prereg_s1'`:** صف S1 بمبلغ == `amount` في PRE_REG_KV **و**معاملة `SALE` ناجحة على شوبيفاي بنفس `transactionId` وبنفس المبلغ ⇒ `bostaPay` بيكتب صف `payment` بـ`courierCollect = Net` و`shopifyCaptured='0.00'` + `preRegCaptured` · `preRegTransactionId` — **صفر كتابة على شوبيفاي**. أي شرط ناقص ⇒ الرفض القديم مع تلميح بالسبب (مبلغ مختلف · معاملة مش موجودة).
- 🔴 **مسح مفتاح KV (قرار أحمد 10-11-2026 «ب»)** — **بعد نجاح صف السجل بس**، وبعد إعادة قراءة المفتاح والتأكد إن `transactionId` ما اتغيّرش. السجل فشل ⇒ لا KV ولا شوبيفاي اتلمسوا (`success:false` نضيف، إعادة المحاولة آمنة). المسح فشل أو المفتاح اتبدّل ⇒ `status:'warning'` + `warning`. ⚠️ ده بيعدّل قاعدة «مفيش لمس PRE_REG_KV» (بند 14) **لمفاتيح S1 المتطابقة دي بس**؛ مفاتيح بوسطة الباقية لسه ممنوع تتحذف.
- 🔴 **بوابة S2:** صف S2 ما يتسجّلش إلا لو للأوردر صف `cod_payment` (`payment`/`refund`) **`slot` بتاعه مش `S2`** (بوسطة S1 أو أداة المناديب). `bostaValidate` بيعدّي S2 لو S1 بتاعه في نفس الملف (`ctx.s1Orders` الجديد — اختياري)، و`bostaPay` **صارم دايمًا**. الواجهة بتسجّل S1 الأول.
- ⚠️ **ثمن معروف:** S2 لأوردر S1 بتاعه اتحصّل خارج أي أداة (ولا صف D1 ولا مفتاح KV) هيفضل ممنوع — السبب مكتوب في الجدول، والحل تسجيل S1 يدويًا في D1.
- ⚠️ ما فيش `tool`/`type` جديدة (`cod_payment` · `payment`/`refund`). عقد الخزنة ما اتغيّرش، بس **لازم يتأكد في `Treasury-Ledger`** إن صف `source='bosta_cash_cycle'` بـ`preRegCaptured` بيتقري زي أي صف بوسطة (`BOSTA_NET`).
- 🔴 **`codPayment.min = 3.12.0` في هب الشحن — انشر الـ Worker قبل الصفحة.**
- الفحص: `node bosta-cash-cycle-check.mjs` **112 بند** (+21 على §⑥: #49395 · بوابة S2 · D1 واقعة · KV اتبدّل · دليل أداة المناديب) · `order-kind-check` 25 · `log-filters-check` 19. ⚠️ **ما اتجرّبش على Worker منشور ولا شوبيفاي/D1/KV حقيقيين** — أول تسجيل حقيقي = أوردر واحد (#49395).

## 🚚 Worker v3.11.1 — تحصيل بوسطة: الأوردرات القديمة بلا رقم تتبع + الشحنات المتعددة (09-11-2026)

- 🔴 **العطل:** ملف Cash-out `WEDCOD12AUG26` (186 صف · أوردرات يوليو–أغسطس) اترفض كله بـ«رقم التتبع S1 مش مسجّل على الأوردر». الأوردرات دي اتشحنت بمسار قديم (تاج `bosta_synced` / `StyleBox`) **ماكانش بيكتب أي رقم تتبع** على ميتافيلد (القديم ولا `_s1`/`_s2`) — مش عطل في الأداة ولا في الملف.
- ✅ **القاعدة الجديدة (`bostaEvaluate`):** لو ميتافيلدات التتبع التلاتة فاضية **و`createdAt` قبل 13-09-2026** (`BOSTA_TRACKING_CUTOFF`) الصف بيعدّي و`extra.trackingUnverified = true` (والرد بيرجّع نفس الحقل). المبلغ والمندوب وNet ومنع التكرار لسه شغّالين.
- ⛔ **لسه خطأ:** أوردر **بعد** 13-09 بلا تتبع (عطل رفع حقيقي) · رقم **مختلف** عن اللي على الأوردر (مفيش مصدر تاريخ نتحقق منه — شحنة ملغية وبديلها لسه محتاجة مثال حقيقي).
- ✅ **التكرار:** نفس الأوردر/الـ slot أكتر من مرة في الملف مسموح بشرط صف واحد بس عليه فلوس (الباقي صفر — رسوم شحنة ملغية). تكرار رقم التتبع نفسه لسه ممنوع.
- ⛔ **مفيش تعبئة ميتافيلد بأثر رجعي** (قرار أحمد) — القبول في الأداة هو الحل الوحيد.
- ⚠️ الواجهة (`COD-Payment-Center.html` في المركز) ما بتعرضش `trackingUnverified` لسه — الصف بيظهر جاهز عادي. لا `min` اترفع (مفيش اعتماد جديد من الواجهة).
- الفحص: `bosta-cash-cycle-check.mjs` **91 بند** (+9 على القديم/المتعدد). ⚠️ ما اتجرّبش على ملف حقيقي ولا Worker منشور.

## 🚚 Worker v3.11.0 — تحصيل بوسطة من ملف Cash Cycles (04-11-2026)

> **الـ Worker بس.** الواجهة (تاب «🚚 تحصيل بوسطة») في `COD-Payment-Center.html` جوّه `Delivery-COD-Operations-Center` (v1.77.0) — `index.html` المستقل هنا **ما اتلمسش** (قرار أحمد).

- 🆕 **`bostaValidate`** (POST + `action` في الجسم · ≤ 15 صف · **بلا أي كتابة**) و**`bostaPay`** (صف واحد) — §BOSTA.
- 🔴 **شوبيفاي:** بيتسجّل **الإجمالي** (`COD` + `Online`) == `totalOutstanding` **بالقرش** (تحصيل `createTransaction` / استرداد `createRefund` لو سالب). ⛔ أي رسوم شحن مابتتحسبش.
- 🔴 **الخزنة:** `extra.courierCollect` = **Net Value** (بعد رسوم بوسطة — `COD + Online − Total Fees + Flex Ship Amount`) = اللي بوسطة حوّلته فعلاً. نفس `tool='cod_payment'` ونفس `type` (`payment`/`refund`) — **مفيش قيم جديدة في `ecommoda-constants` §7**، وصفر تغيير في عقد القراءة.
- `batchId = bosta-<Cash-out ID>` (جلسة واحدة لكل تحويل) · `batchExpected.orders` = **كل صفوف الملف** و`collect`/`net` = Σ Net الملف ← الجلسة «ناقصة» في الخزنة لحد ما كل الصفوف تتسجّل (**موظف الخزنة ما يأكّدش قبل الاكتمال** — إجراء تشغيلي، قرار أحمد).
- **صفوف «بدون تحصيل»** (ملغي · استبدال بلا فرق · مرتجع بلا مبلغ): `payment` بـ`value_after=0` و`extra.noCollection=true` و`courierCollect` = Net (سالب = رسوم بوسطة اللي اتخصمت).
- `extra` الإضافي: `source='bosta_cash_cycle'` · `cashOutId` · `paidAt` · `trackingNumber` · `slot` (S1/S2) · `bostaOrderType` · `codAmount` · `onlineAmount` · `grossCollected` · `bostaFees` · `flexShipAmount` · `netValue` · `shopifyCaptured` · `noCollection`. بلا `paymentMethods` (إجمالي بس).

**قواعد الصف** (مخالفة = الصف مايتسجّلش وسببه بيرجع للجدول): Business ID = `MrQkqmcexcHuuMo7n` · Payment Status = Paid · Cash-out ID = `ctx` الملف (Paid At مش شرط — تعديل 13-11-2026) · `Order Type`: `SEND` ← S1 وغيره ← S2 · الإجمالي == مستحق شوبيفاي · `custom.courier` = Bosta · رقم التتبع == `bosta_tracking_number_s1`/`_s2` المناسب · Net == المعادلة (±قرش) · رقم تتبع/أوردر مش متكرر. **قواعد الملف** (شيت واحد `Cash Cycles` · الهيدر · Cash-out ID وPaid At موحّدين) بتتفحص في الواجهة وبتوقف الملف كله.

- 🔴 **منع التكرار (درس بند 13):** فحص D1 بـ`cashOutId + trackingNumber` (`tool` + نطاق `timestamp` — `idx_logs_tool_ts`) قبل أي كتابة، وإعادة فحص شوبيفاي لحظة `bostaPay`. صفوف «بدون تحصيل» مالهاش أثر على شوبيفاي فحمايتها الوحيدة فحص D1. ⚠️ مفيش قيد UNIQUE في `logs` — نداءين متوازيين لنفس الصف ممكن يعدّوا (الواجهة بتبعت بالتتابع).
- ⛔ **PRE_REG_KV ما بيتلمسش** (بند 14): الأوردر المسجّل مسبقًا بيرجع `preRegistered:true` (علامة 📋) بس. تنظيف مفاتيح بوسطة قرار منفصل.
- ⚠️ حد ١٥ صف في `bostaValidate` من حد الـ subrequests (اسم أوردر + KV لكل صف) — غير مقيس على الإنتاج.
- 🔴 **`codPayment.min = 3.11.0` في هب الشحن — انشر الـ Worker قبل الصفحة.** على Worker أقدم التاب بيرجع «action غير معروف».
- 🔴 **Treasury-Ledger v1.1.0** (ريبو `Treasury-Ledger`): بتعلّم صفوف `source='bosta_cash_cycle'` وبتستثنيها من مقارنة Shopify (`BOSTA_NET`) — المعادلة `netPayment − shipping − returnFees` مابتنطبقش على الصافي.
- الفحص: `node bosta-cash-cycle-check.mjs` (٨٢ بند · شوبيفاي وD1 وKV وهمية بأرقام ملف حقيقي: #61945 · #62701 · #61540 · #61298 · #61141 · #61655) + الفحوصات القديمة (`order-kind-check` ٢٥ · `log-filters-check` ١٩ · `check-log-values`).
- ⚠️ ما اتجرّبش على Worker منشور ولا شوبيفاي/D1 حقيقيين — أول Cash-out حقيقي هو الاختبار الفعلي (ابدأ بملف صغير). استعلام `name:#N` لكل صف (٥ في نفس الوقت) غير مقيس على التكلفة.
- 📋 ملاحظة من عيّنة الملف الحقيقي (04-11-2026): أوردرات استرداد ملفها `-2000` ومستحق شوبيفاي `-2300/-2500/-7500` (#57833 · #60705 · #61655) وأوردر استبدال `100` مقابل `200` (#58811) — **هتتمنع بقاعدة المطابقة** وتتعرض في الجدول لحد ما حد يراجعها.

## 🧾 Worker v3.10.0 — تفصيل حسابات الانستاباي والمحفظة (03-11-2026)

- 🆕 **`extra.paymentAccounts`** (حصة الصف) و**`extra.sessionPaymentAccounts`** (إجمالي الجلسة كما دخّله الموظف): `{ "instapay": { "فادي": "100.00", "مُرسل": "50.00" }, "wallet": { "إسلام": "75.00" } }` — **غير سالبين دايمًا** (الاتجاه من `type` الصف، نفس قرار v3.9.0)، والحسابات الصفرية مابتتخزّنش. `normalizePaymentAccounts` (§PAY): الطرق `instapay`/`wallet` بس · اسم الحساب نص ≤ 40 حرف ومش قايمة مقفولة (حساب جديد مايحتاجش نشر Worker) · ≤ 12 حساب للطريقة · أي حاجة بره الشكل بتتجاهَل في صمت.
- ✅ **إضافة بحتة:** `paymentMethods` و`pmScope` و`batchExpected` ما اتغيّروش، والواجهة القديمة = الحقلين `null`. الصفوف الأقدم مالهاش تفصيل (الواجهة بتعرضها «بلا تفصيل حساب»).
- 🔴 **`codPayment.min = 3.10.0` في هب الشحن** — انشر الـ Worker **قبل** الصفحة، وإلا التفصيل بيتبعت ويتجاهَل **في صمت**.
- ⚠️ ما فيش جدول ولا عمود جديد في D1 — التفصيل جوّه عمود `extra` (JSON) زي باقي الحقول.
- الفحص: `node order-kind-check.mjs` (٢٥ بند · +٦ على التفصيل) · `log-filters-check.mjs` · `check-log-values.mjs`.

## 🧾 Worker v3.9.0 — نوع الأوردر من أحدث دورة + إشارة طرق الدفع (03-11-2026)

> **الـ Worker بس.** الواجهة المستقلة في الريبو ده (`index.html`) **ما اتلمستش** — التعديل على الواجهة اتعمل في صفحة `COD-Payment-Center.html` جوّه `Delivery-COD-Operations-Center` (قرار أحمد).

- 🔴 **`preview` بيرجّع `orderKind` · `cycleCount` · `multiCycle`** (`classifyOrderKind` §SHOPIFY): النوع من **أحدث** دورة غير ملغاة (`createdAt`) — `exchangeLineItems` مش فاضية ⇒ `exchange`، غير كده `partial_return` (فيه قطعة باقية) أو `full_return`، ومفيش دورة ⇒ `normal`. `order-lifecycle` قاعدة 8 + 15. قبل كده الـ Worker ماكانش بيصنّف خالص والواجهة كانت بتحكم من `lineItems.length` (وده القطع **الباقية**) فالاسترجاع الجزئي بقى «استبدال».
  - ⚠️ `exchangeLineItems` فاضية **مش دليل** إنه استرجاع (G-16 — استبدال اتعدّل يدويًا بيقطع الرابط): الحقل وصف، مش حكم مالي.
  - الاستعلام: `returns { createdAt exchangeLineItems(first:10){nodes{id}} }` — `nodes{id}` بس، لأن `ExchangeLineItem.lineItem` متهجّر في 2026-10 (الجمع `lineItems`).
- ⚠️ **`multiCycle` علامة بس.** `returnedItems` و`returnShipping` لسه بيتجمّعوا من **كل** الدورات (#61954: دورتين = رسم 150) — تغييرهم تغيير مالي، مؤجّل لقرار أحمد.
- 🔴 **`extra.paymentMethods` (حصة الصف) غير سالبة دايمًا** (`normalizePaymentSplit` في `buildPayExtra`) — الإشارة من `type` الصف وقت العرض. الموظفين بيكتبوا الاسترداد بالسالب في الأغلب (١١ من ١٣ جلسة منذ 06-09)، والمخزّن بإشارتهم خلّى العرض يقلبها فوق كده. `sessionPaymentMethods` بيفضل زي ما اتكتب (أثر مراجعة). **غير سالب مش سالب** بقصد: الواجهة المستقلة لسه بتقلب الإشارة وبتفترض موجب.
- `extra.orderKind` (قايمة مقفولة `ORDER_KINDS` — أي حاجة تانية `null`) و`extra.multiCycle` — الصفوف الأقدم مالهاش الحقلين.
- 🔴 **`codPayment.min = 3.9.0` في هب الشحن** — انشر الـ Worker **قبل** الصفحة.
- الفحص: `node order-kind-check.mjs` (١٩ بند · شوبيفاي ووكيل D1 وهميين بردود حقيقية · بيفشل ١٤ بند على v3.8.0) + `log-filters-check.mjs` ١٩ + `check-log-values.mjs`.
- ⚠️ ما اتجرّبش على شوبيفاي حقيقية ولا Worker منشور. وما اتعملش `queryCost` في `?action=diag` (worker-builder Step 5A ⑮) — بند منفصل.

## 🔎 Worker v3.8.0 — فلاتر السجل الجديدة (02-11-2026 · بنود html-builder v8.6.0)

كلها **server-side** (الجدول جلسات والصفحة ١٠٠ عملية — فلتر في المتصفح كان هيعدّ الصفحة بس):

| الـ param | بيعمل إيه |
|---|---|
| `orders=55001,55002` | توكنز رقم الأوردر (أرقام بس، **OR**) على `order_name`. `search` القديم لسه شغّال (order_name/notes) |
| `timeFrom` / `timeTo` (`HH:MM`) | وقت اليوم **بتوقيت القاهرة**، مستقل عن التاريخ (AND). الإزاحة صح لكل صف حسب تاريخه (صيفي/شتوي) |
| `count|collect|refund` × `From`/`To`/`In` | مجاميع **الجلسة** (عدد = صفوفها · تحصيل = مجموع غير الاسترداد · استرداد = مجموع الاسترداد). `In` (قايمة) بتكسب على النطاق |
| `get_log_suggest?q=&exclude=` | اقتراحات رقم الأوردر: أحدث ١٠ + `total` |
| `get_log_num_values?field=` | قيم مجاميع الجلسة المميزة + عدد جلساتها (حد ١٠٠) |

- 🔴 **اتصلح معاهم:** `CAIRO_OFFSET_HOURS = 3` الثابتة اتشالت (غلط بساعة بعد 29-10-2026) — `cairoOffsetMsAt` بـ`Intl` على `Africa/Cairo`، وحدود فلتر التاريخ و«اليوم» بيستخدموها.
- ⚠️ مجاميع الجلسة بتتحسب على **كل** صفوف الجلسة بغض النظر عن باقي الفلاتر.
- الفحص: `node log-filters-check.mjs` (١٩ بند · SQLite حقيقي عبر `node:sqlite` · Node ≥ 22.13).
- 🔴 **الواجهة (الهب) بتنادي الباراميترات دي — انشر الـ Worker قبل الصفحة** وارفع `DCO_WORKERS.codPayment.min` لـ`3.8.0`.
- ⚠️ ما اتجرّبش على D1 حقيقي (SQLite محلي بنفس SQL).

## الروابط

```
الواجهة    : https://ecommoda-dev.github.io/Delivery-COD-Operations-Center/COD-Payment-Center.html   ← في ريبو المركز
الـ Worker : https://cod-payment-center-worker.ecommoda-dev.workers.dev
اسم الـ Worker في الداشبورد: cod-payment-center-worker     ← مطابق لـ name في wrangler.toml
```

## الـ Endpoints

الراوتينج مختلط عن قصد (موثّق في بلوك الرأس بتاع `index.js`):
**GET + `?action=`** للأوث والسجل · **POST + `action` في الـ body** للأكشنات الأقدم، عشان الواجهة الحالية تفضل شغّالة من غير تعديل.

| `action` | الطريقة | بيعمل إيه |
|---|---|---|
| `check_employee` · `register_pin` · `verify_employee` · `get_employees` · `log_logout` | GET | Login / الموظفين |
| `get_logs` · `get_logs_count` · `get_logs_export` | GET | السجل (فلاتر courier · type · dateFrom/dateTo) · `get_logs` بياخد `sortBy`/`sortDir` اختياريين (v3.37.0 — قائمة بيضاء، الافتراضي `timestamp DESC, id DESC`) |
| `diag` · `get_config` | GET | تشخيص الـ bindings والمتغيرات الملغاة والـ access scopes · (v3.37.0) اسم الـ Custom App والـ API version المطلوب/الفعلي + `throttleStatus`/`actualQueryCost` كمعلومة |
| `audit_pending` | GET | ⚠️ **مؤقت** — جرد `PRE_REG_KV`. مايتشالش قبل ما بند 14 يتقفل (تحت) |
| `preview` · `resolveByName` | POST | بحث/عرض الأوردر قبل التحصيل |
| `pay` · `refund` | POST | التحصيل والاسترداد الفعلي. بياخدوا `orderMeta.paymentSplit` (حصة الأوردر من طرق الدفع) و`sessionMeta.batchExpected` — الاتنين بيتكتبوا في `extra` |
| `getCourierValues` · `getCourierOrders` · `getCourierOrdersToday` | POST | أوردرات المندوب + استيراد تسليمات اليوم |
| `bostaValidate` · `bostaPay` | POST | 🆕 v3.11.0 — فحص/تسجيل صفوف ملف Cash Cycles (بوسطة) |
| `bostaS1Check` · `bostaPayS1` | POST | 🆕 v3.13.0 — فحص S1 من بوسطة مباشرة (قراءة) وتسجيله في D1 بس (بتأكيد الموظف) |
| `getReadyForCollection` | POST | 🆕 v3.31.0 — كل الأوردرات الجاهزة للتحصيل لكل المناديب من 01-10-2026 |
| `extraShipping` | POST | 🆕 v3.32.0 — جلسة شحن إضافي لوحدها: صف علامة D1 لكل أوردر (بلا كتابة على شوبيفاي) |
| `bostaPartialList` · `bostaPartialCheck` · `bostaPartialPay` | POST | 🆕 v3.19.0 — «استرداد جزئي بوسطة»: الطابور · الفحص · استرداد الباقي (شوبيفاي + صف D1 معلّم) |

## D1

```
tool  : cod_payment
type  : payment · refund · login · logout
```

الجداول المشتركة المستخدَمة: `logs` · `employees` (مفيش جداول خاصة بالأداة دي).

⚠️ **`extra_shipping` مسجّل في `ecommoda-constants` §7 تحت `cod_payment`، لكن كود v3.3.0 مابيكتبوش خالص.**
في D1 **157 صف** آخرهم `2026-08-15` — يعني قيمة تاريخية من كود أقدم، مش نوع حيّ. متتوقعش صفوف جديدة بيه.

## ⚠️ عقد قراءة: Treasury-Ledger بتعتمد على صفوف D1 دي

أداة `Treasury-Ledger` (ريبو `ecommoda-dev/Treasury-Ledger`، `tool='treasury_ledger'`) بتقرا من جدول `logs`
الصفوف `tool = 'cod_payment'` و`type IN ('payment','refund')` وبتبني عليها تأكيد توريد الخزنة.
**أي تغيير في اسم أو شكل أو معنى المفاتيح دي = جلسات فاضية/ناقصة/غلط في الخزنة بلا أي خطأ.** غيّر في الأداتين معًا.

| المفتاح في `extra` | الشكل | المعنى اللي الخزنة معتمدة عليه |
|---|---|---|
| `batchId` | UUID نص | رقم الجلسة — **نفسه على كل صفوف الجلسة**، ومفتاح التجميع. الصف من غيره بيتعامل كجلسة مجهولة وبيتمنع |
| `courier` | نص | المندوب (`Showroom` مندوب عادي، فلوسه بتدخل الخزنة) |
| `courierCollect` | رقم | **المبلغ المفروض المندوب يورّده عن الأوردر ده**: موجب = تحصيل، سالب = الخزنة بتدفع للمندوب (استرداد/مرتجع). مش `value_after` |
| `extraShipping` | مصفوفة `[{orderId, orderName, courier, amount}]` (`amount` نص `"75.00"`) | الشحن الإضافي **للجلسة كلها** — **منسوخ على كل صفوف الجلسة**، والخزنة بتقراه مرة واحدة لكل `batchId` (أي `SUM` على الصفوف بيضرب الرقم) |
| `extraShippingTotal` | نص `"150.00"` | مجموع الشحن الإضافي — لازم = مجموع `extraShipping[].amount` وإلا الجلسة بتتمنع |
| `batchExpected` | `{orders, payOrders, refundOrders, collect, extraShippingTotal, net}` (الأرقام نصوص `"2800.00"`) | اللي الجلسة اتحققت عليه قبل التنفيذ — الخزنة بتكشف بيه الجلسة الناقصة (`orders` = عدد الأوردرات، `collect` = Σ courierCollect، `net` = collect − الشحن الإضافي) |
| `result` | `success` | أي قيمة غيرها بتتمنع |
| `preRegistered` · `hasReturn` | boolean | للعرض بس («مسجل مسبقاً» · «مرتجع») |

وأعمدة الصف نفسه: `order_id` (رقم Shopify الرقمي) و`order_name` (`#63798`) و`employee` (موظف التحصيل) و`timestamp` — كلها لازم تتكتب.

**قواعد لازم تفضل صحيحة:**
- الصف بيتكتب **على نجاح الأوردر بس** (لو الأوردر فشل على Shopify مالوش صف — والخزنة بتعلّم الجلسة «ناقصة» لما `batchExpected.orders` > عدد الصفوف).
- `courierCollect` لازم يتكتب في كل صف (فاضي = الجلسة بتتمنع). صفر مقبول.
- أوردر الشحن الإضافي عمره ما بيبقى نفسه أوردر تحصيل في نفس الجلسة.
- الاستعلام بتاعها دايمًا بـ `tool` + نطاق `timestamp` (فهرس `idx_logs_tool_ts`).

## المضبوط فعليًا في الداشبورد

> اللي **متظبط بالفعل** — مش اللي المفروض يكون.

```
Bindings : DB         → ecommoda-dev-logs                (D1)
           PRE_REG_KV → pre-register-payment-cod-KV      (KV · aaeff3d84e2c4e87bc7cce6bfd83ce6b)
Secrets  : WORKER_SECRET · CLIENT_ID · CLIENT_SECRET
           🔴 BOSTA_API_KEY  ← v3.13.0 — مفتاح خام بلا Bearer · لسه محتاج يتضاف يدويًا + Promote
Vars     : SHOP_DOMAIN                                   ← من [vars] في wrangler.toml
Build watch paths : * (الافتراضي) — التضييق لسه ما اتعملش (راجع «مسائل مفتوحة»)
```

⚠️ **متغيرات وbindings ملغاة** لسه ممكن تكون في الداشبورد:
`PREREG_WORKER_URL` · `PREREG_WORKER_SECRET` · `OSU_WORKER_URL` · `OSU_WORKER_SECRET` · `OSU_SERVICE` (Service Binding).
`?action=diag` بيفكّرك بيها. الـ vars منهم أول deploy من git بيشيلها (مش مكتوبة في `wrangler.toml`)، **والأسرار بتعيش** ولازم تتشال بالإيد.

## CORS

`ALLOWED_ORIGINS` **صارمة** — `https://ecommoda-dev.github.io` بس، وهي كمان قيمة الـ fallback في `getCORS()` و`json()`. لأن الأداة **مالية/كتابة**، مفيش wildcard.

## خط الأساس

> اتسجّل من D1 قبل النقل (مش من الواجهة — راجع §0-ب في `ecommoda-tool-migration-playbook`).

```
SELECT type, COUNT(*) FROM logs WHERE tool = 'cod_payment' GROUP BY type;   ← 31-08-2026

payment        3,438   آخر صف 2026-08-31T12:36:56Z
extra_shipping   157   آخر صف 2026-08-15T18:05:52Z   (تاريخي — الكود مابيكتبوش)
refund            72   آخر صف 2026-08-29T12:47:49Z
login             57   آخر صف 2026-08-31T11:33:18Z
logout             0   الكود بيكتبه، لسه محدش عمل logout صريح
```

**بعد النقل:** نفس الاستعلام لازم يرجّع أعداد **أكبر أو تساوي** دي، والفروق كلها بعد `2026-08-31`.

## 🔴 حارس `ExcelJS` في تصدير السجل (17-09-2026)

`new ExcelJS.Workbook()` في `exportXLSX` كان **عاري**، والمكتبة من CDN.
CDN محجوب أو شبكة واقعة = `ReferenceError`، والدالة `async` ومتندّهة من
`onclick` فالرمي بيتحوّل **رفض غير ممسوك**.

| الزرار | اللي كان بيحصل |
|---|---|
| **تصدير المحدد** | 🔴 ولا رسالة خالص |
| **تصدير الكل** | 🔴 آخر رسالة «⏳ جاري تجهيز التصدير...» وبعدها سكوت — **أسوأ من الصمت**: ادعاء شغل شغّال على تصدير مات |

- ✅ دلوقتي الاتنين بيقولوا «مكتبة التصدير ما اتحمّلتش — راجع الاتصال وحدّث
  الصفحة» (نفس نص `ready-orders.html` في المركز بالحرف).
- 🔴 **والحارس فوق الدالة قبل أي نداء شبكة عن قصد** — الفشل معروف من دلوقتي،
  فمفيش لازمة نجيب السجل من الـ Worker الأول وبعدين نقع. وده كمان بيمنع
  «⏳ جاري تجهيز التصدير...» إنها تتعرض أصلاً.
- ⛔ **ولازم المولّد في ريبو المركز يتشغّل بعد التعديل ده** — نسخة المركز
  متولّدة من الملف ده، وأربع بنود في `docs/tools-check.mjs` §⑦ بتحجب الـ CDN
  فعلاً وبتقيس الرسالة.

## 🔴 الأوردر المسجّل مسبقًا — صفر تسجيل على شوبيفاي (v3.6.0 · 26-09-2026)

**القاعدة (قرار أحمد 26-09-2026):** الأوردر اللي عليه مفتاح في `PRE_REG_KV`
فلوسه اتسجّلت على شوبيفاي خلاص في `cod-pre-register-payment`. في جلسة المندوب
**مابيتعملّوش أي `createTransaction`**: الـ Worker بيمسح المفتاح وبيكتب صف
`payment` بـ`valueAfter` = **مبلغ التسجيل المسبق** (اللي المندوب سلّمه)،
و`extra.shopifyCaptured = 0` و`extra.s2Due`.

- 🔴 **العطل اللي البند ده بيقفله:** `pay` كان بيسجّل `totalOutstanding` كله على
  شوبيفاي لو أكبر من صفر. خدمة العملاء بتعمل **استبدال بعد التسجيل المسبق**،
  فالمتبقي بيبقى **فرق الاستبدال (S2)** وشحنته لسه ما خرجتش. اتسجّل على
  شوبيفاي من غير ما يتقبض، ولما S2 اتسلّمت الأداة رفضت تحصّله («مدفوع
  بالكامل»). **١٤ أوردر · ٤٬٨٠٠ ج · من 31-08 لـ 26-09-2026** (أولهم #52641،
  واتكشف على #55851: اتسجّل 1,425 بدل 3,525). ومفيش ولا صف تحصيل S2 ليهم.
  وكمان `preview` كان بيعرض مبلغ و`pay` بيسجّل مبلغ تاني.
- ✅ **`classifyPreReg` (§PREREG) دالة واحدة لـ`preview` و`pay`:**
  · متبقي ≤ 0 → عادي.
  · متبقي > 0 **مع S2 أو return** → بيفضل على شوبيفاي (`s2Due`) ويتحصّل في
    جلسة S2 بالمسار العادي (المفتاح اتمسح، فالأوردر بقى أوردر عادي عليه متبقي).
  · متبقي > 0 **من غير S2 ولا return** → ⛔ `preRegBlock`/`blocked`: الأوردر
    اتعدّل بعد التسجيل المسبق، و**الجلسة كلها بتقف** (زرار التسجيل بيتقفل من
    الـ preview، وفحص مسبق قبل أول نداء، والـ Worker بيرفض قبل أي كتابة).
    قرار أحمد: الحالة دي مش متوقعة، فالوقف عشان ننتبه — مش تخمين حل.
- 🔴 **حارس اتفاق في `pay`:** `amount` من الواجهة لازم == `pending.amount`، وإلا
  `blocked` بلا أي كتابة (KV · D1 · شوبيفاي).
- ⚠️ **صفوف `payment` بالنوت «تحصيل (كان مسجل مسبقاً)» الأقدم من v3.6.0
  `valueAfter` فيها = المبلغ اللي اتسجّل على شوبيفاي** (75 أو فرق الاستبدال)،
  والصفوف «مسجل مسبقاً — مفيش مستحق إضافي» فيها **صفر**. من v3.6.0 القيمة =
  مبلغ التسجيل المسبق. أي استعلام بيجمع `valueAfter` على فترة فيها الاتنين لازم
  يعرف الفرق.

## فخاخ الأداة دي

- **بند 13 حصل هنا:** `import_logs` من غير idempotency اتشغّل مرتين (15-08-2026) وكتب **925 صف مكرر** بقيمة **2,351,344 ج** — 17.5% من قيمة السجل، لمدة 16 يوم. الصفوف اتشالت والـ endpoint اتشال في v3.3.0. النسخة الاحتياطية في جدول D1 `logs_dupes_backup_20260831` (يتمسح من ~07-09-2026). **الدرس: أي endpoint ترحيل مؤقت منشور بلا idempotency = قنبلة موقوتة.**
- **عطل §PREREG الصامت (16 يوم):** الأداة كانت بتنده `cod-pre-register-payment-worker` عبر HTTP، والأداة دي اتنقلت واتغيّر اسمها 16-08-2026 من غير ما `PREREG_WORKER_URL` يتحدّث — والـ try/catch حوّل كل فشل لـ `null` = «الأوردر مش مسجّل مسبقًا». اتصلح في v3.2.0 بالقراءة المباشرة من `PRE_REG_KV`، و`checkPendingPreReg`/`listPendingPreReg` بقوا **يرموا** بدل ما يرجّعوا فاضي.
- **🔴 عطل «طرق الدفع على مستوى الجلسة» (05-09-2026، اتصلح في Worker v3.4.0 + واجهة v3.3.0):**
  جلسة `e1600f6c` للمندوب Shady Mostafa كانت **أوردرين** (`#53222` و`#53322`) كل
  واحد تحصيله 2,800، والموظف دخّل 2,675 نقدي + 2,925 محفظة = 5,600. `#53322`
  فشل فماكتبش صف في D1، و`#53222` اتختم عليه **إجمالي الجلسة كامل**. النتيجة:
  السجل والإكسيل بيقولوا تحصيل 2,800 مقابل طرق دفع 5,600، و`#53322` فضل
  `PENDING` على شوبيفاي بينما فلوسه اتقبضت. اتكشف بعد يومين من ملف الإكسيل.
  **السبب البنيوي:** `paymentMethods` كانت قيمة على مستوى الجلسة بتتختم على كل
  صف، والصف بيتكتب **على النجاح بس** — فمفيش أي رابط تحقق بين الاتنين وقت
  الكتابة، ومفيش أي أثر في D1 إن الجلسة كان فيها فشل. وكمان الفشل الجزئي كان
  بيتعرض في **صندوق أخضر** (`showResult(true, …)`) فمحدش خد باله.
  **الدرس: أي قيمة على مستوى الدفعة بتتختم على صفوف بتتكتب واحد واحد لازم
  تتوزّع على الصفوف، ولازم الدفعة تسجّل اللي اتحققت عليه عشان النقص يتكشف.**
  ⚠️ الجرد اتعمل على **كل** جلسات السجل من 16-08-2026 — دي الحالة **الوحيدة**
  غير المتوازنة. (الفروق التانية جلسات استرداد الموظف كتب فيها رقم بالسالب،
  و`Math.abs()` في `isPayValid` بيقبلها — فرق إشارة مش فرق فلوس.)
- **أداء `listPending`:** بيعمل `KV.list()` + `get()` لكل مفتاح في **كل** نداء `getCourierOrders`. كل ما backlog بوسطة يكبر، البحث عن أوردرات المندوب يبطأ.

## استرجاع النسخ القديمة

> ده بديل الـ tags — دفع الـ tags ممنوع من جلسات Claude Code السحابية.

```
النسخ المرقّمة القديمة (1.3.html · 2.0.html · 3.0.html) محفوظة في commit: 505f84b
git show 505f84b:3.0.html
```

## بصمة المهارات

| المهارة | الإصدار وقت آخر تعديل |
|---|---|
| ecommoda-worker-builder | v4.6.1 |
| ecommoda-html-builder | v10.7.0 — الواجهة في ريبو `Delivery-COD-Operations-Center` (28-12-2026 · الهب v2.39.0) **ماعدا محرّك الجدول `EcoTable`**: الجداول الخمسة لسه مكتوبة بالإيد (مانع مكتوب في «تمريرة v2.39.0» هناك) |
| ecommoda-constants | v6.5.0 (§1 API Version فقط — باقي البنود ماتراجعتش) |
| shopify-graphql-helper | v3.4.0 (§1B-ب/ج API Version فقط — `@idempotent` على `refundCreate` + الإصدار؛ باقي البنود ماتراجعتش) |

آخر مطابقة: 28-12-2026 (`index.js` v3.37.0 — worker-builder v4.6.1 بس) · 27-12-2026 (`index.js` v3.36.0 — Shopify Admin API 2026-10 + `@idempotent` بس) ·
السابقة: 04-11-2026 (`index.js` v3.10.1 — تعليق عقد القراءة + `check-log-values.mjs`) — والواجهة اتنقلت لريبو المركز (14-11-2026).
🔴 **معلّقة من 16-09-2026 — تدوير `WORKER_SECRET` لمجموعة `delivery_cod_ops`**
(قرار الدمج تحت مركز الشحن والتحصيل · القسم 🔴 فوق). من غيره `COD-Payment-Center.html`
في المركز بترجّع `401` على كل نداء.

> الفرق من `ecommoda-constants` v1.2.0 → v1.8.0 كله بنود 🟡/⚪ (مجموعات السر ·
> `warehouse_ops` · قيم `custom.zone`) — **مفيش 🔴 يخص الأداة دي**، والتحقق
> اتعمل من قراءة الـ CHANGELOG مش بافتراض.

**الدَّين المعياري اتقفل (06-09-2026):** `LS_URL`/`LS_ADMIN_URL` بقوا ثوابت في
`§CONFIG` وشاشة الإعدادات فيها الـ Secret بس · الخط الأحادي القديم مابقاش
بيتحمّل في `<head>` و`--font-mono` بقى بنفس قيمة `--font-body` · `--container-max`
بقى `1200px` (Tier M — إلزامي لأي أداة فيها Log Tab) · **صفر `#hex` حرفي خارج
`:root`** (٥١ قيمة اتحوّلت لـ ١٥ توكن جديد، **صفر تغيير بصري**) · صيغة
التاريخ+الوقت بقت `📅 DD/MM/YYYY 🕐 HH:MM`.

**اتفحص فعليًا قبل التسليم:** Step 9 (كل العدّادات مطابقة) · Step 9A
(`css-check.js` → ٥٦ توكن · ٧١٥ استخدام · صفر مشكلة) · اختبارات وحدة لعقد
`shopifyGQL` وحارس النسخة في الاتجاهين.

## فخاخ اتقفلت في v3.5.0 (06-09-2026)

> اتكشفت في مراجعة كاملة مقابل `ecommoda-worker-builder v2.1.0` +
> `ecommoda-html-builder v6.6.0`. مفيش واحد فيهم كان بيدّي رسالة خطأ.

- **🔴 `getOrderOutstanding` كانت بترجّع صفر عند أي فشل استعلام.** الملف كان
  فيه **٧ نداءات GraphQL خام** (`await res.json()` بلا أي فحص)، وده كان أخطرهم:
  `parseFloat(undefined || '0')` = **صفر**، والصفر في مسار الأوردر المسجّل
  مسبقًا معناه «مفيش مستحق إضافي». فالكود كان **يتخطّى التحصيل**، **يمسح مفتاح
  `PRE_REG_KV`** (لا رجعة فيها)، يكتب صف D1 بـ `valueAfter: 0`، ويرجّع
  `success: true`. يعني **THROTTLE واحدة من شوبيفاي = فلوس اتقبضت من المندوب
  والأوردر فاضل غير محصّل والتسجيل المسبق ضاع** — نفس عيلة عطل §PREREG بالظبط
  بس في المسار المالي المباشر. الحل: `shopifyGQL` على كل النداءات، والدالة
  دي بقت **ترمي** ومابترجّعش صفر أبدًا.
- **🔴 `await writeLog` مكشوف بعد التحصيل.** D1 لو وقعت، الاستثناء كان بيطلع
  للـ catch الخارجي ويرجّع **500** — فالموظف يشوف «فشل» على تحصيل **اتنفّذ فعلًا
  على شوبيفاي** ويعيده. بقى `safeWriteLog` + `logged:false` في الرد.
- **🔴 تحذير الـ Worker كان بيتترمي في الواجهة.** الـ Worker كان بيرجّع
  `warning` لما مسح `PRE_REG_KV` يفشل، والواجهة بتفحص `d.success` بس — فالموظف
  عمره ما عرف إن المفتاح فضل والأوردر ممكن يتحصّل تاني. بقى صندوق **أصفر**
  «تم جزئيًا» بنص التحذير كامل.
- **🔴 فلاتر السجل كانت بتتقفل بعد أول اختيار** (Standards #32) — `msRenderList`
  بتعيد بناء `innerHTML` فالعنصر المضغوط بيتشال من الـ DOM قبل ما الحدث يوصل،
  و`contains(detached)` بترجّع `false`. تلات فلاتر مكتوبين multi-select وعمليًا
  قيمة واحدة، بلا أي رسالة. الحل سطر واحد: `if (!document.contains(e.target)) return;`
- **🔴 «تم التصدير ✓» على ملف مقصوص** (Standards #30) — الـ Worker ماكانش
  بيرجّع `cap`/`total`/`truncated`، والواجهة كان فيها سطر بيقراهم = **كود ميت**.
  بقى بانر ثابت فوق الجدول بالرقمين، ورسالة النجاح في فرع `else` بس.
- **⚠️ `?action=diag` كان موجود من v3.2.0 والواجهة ماكانتش بتنادهوش خالص** —
  اتضاف زرار 🩺 في الإعدادات، و`diagRows()` بيفهم شكلَي `checks`.
- **⚠️ مودال الإعدادات كان بيفتح لوحده فوق شاشة الدخول على أي جهاز جديد**
  (Standards #4 + #29) — `loadLogCourierFilter`/`loadLogEmployeeFilter` بينادوا
  الـ API في الـ Init من غير حارس، و`apiGet` بيفتح الإعدادات لو مفيش سر.
  المودال كان بيغطّي زرار الإعدادات اللي **جوّه كارت الدخول** — وهو المدخل
  الوحيد لضبط الأداة، فالمستخدم بيتحاصر. اتكشف بلقطة شاشة فعلية وقت المراجعة،
  مش بقراءة الكود.
- **⚠️ `getCourierOrders` كانت حلقة صفحات مفتوحة بلا حد** — بقى سقف ٤٠ صفحة،
  والوصول للسقف بيرجّع `truncated: true` بدل ما يتعرض كأنه نتيجة كاملة.

## مسائل مفتوحة

- 🟡 **(v3.36.0) `requestId` للاسترداد اليدوي** — الـ Worker بيقبله، وصفحة المركز (`COD-Payment-Center.html`) لسه مابتبعتهوش، فالمفتاح الاحتياطي (أوردر + مبلغ + توزيع) هو الشغّال: استرداد تاني **مقصود** بنفس المبلغ على نفس الأوردر خلال ٢٤ ساعة بيرجع replay (تحذير `warning`) بدل استرداد جديد. الإصلاح في ريبو المركز: `crypto.randomUUID()` مرة لكل ضغطة في جسم `action:'refund'`.
- 🟡 **(v3.30.0) `checkPartialDeliveryMismatch` ما اتجرّبش على صف تصحيح حقيقي** — `partial-delivery-worker` ≥ 1.6.0 لسه
  ما نزلتش حيًا وقت كتابة ده. وتسجيل `ecommoda-constants`/`shopify-graphql-helper` (عقد `PRE_REG_KV` الموسّع) لسه محتاج
  مراجعة أحمد — ملف مُعَدّ منفصل.
- ✅ **اتقفل 14-11-2026 (v3.15.0) — الشحن المجاني على أوردرات الاسترجاع/الاستبدال** (القسم فوق). 🟡 **لسه مفتوح:** (١) استرداد **بلا Return** (خدمة العملاء عدّلت الأوردر بعد الدفع) على أوردر شحنه مجاني — `orderFeePolicy` بتطبّق على أوردر المرتجع بس، فالحالة دي لسه بلا أجر · (٢) `multiCycle` بيجمّع رسوم كل الدورات.
- ✅ **اتقفل 14-11-2026 — الخزنة بتقرا `extra.freeShipping.courierFee`** (`Treasury-Ledger` v1.6.0، لصفوف `payment` و`refund` معًا — مفحوص). 🟡 **لسه مفتوح (قرار أحمد):** كارت التسوية بيعتبر أجر المندوب على الاسترداد الكلي المجاني «فرق غير مفسَّر» (راجع قسم v3.15.0).
- 🟡 **بانر «جلسة ناقصة» الكاذب في تاب السجل مع فلتر رقم الأوردر** (اتكشف 14-11-2026 على #64603: الجلسة كاملة 3 صفوف في D1 لكن الفلتر بيرجّع الصف المطابق بس و`batchShortfall` بيعدّه نقص). الإصلاح: تعطيل الفحص لما أي فلتر على الصفوف (`orders`/`search`/النوع/النتيجة) يكون مفعّل. لسه ما اتعملش.

- 🔴 **تدوير `WORKER_SECRET` لمجموعة `delivery_cod_ops`** — حاجز تشغيل
  `COD-Payment-Center.html` في مركز الشحن والتحصيل (القسم 🔴 أول الملف). قبله كل
  نداء من المركز بيرجّع `401`. ومفيش واجهة تانية محتاجة القيمة (اتحذفت).
- ✅ **اتقفل 14-11-2026 — `CAIRO_OFFSET_HOURS = 3` وصفر مهلة `apiRequest`:** الواجهة المستقلة اتحذفت.
- 🟡 **`Build watch paths` لسه `*`** — بعد حذف `index.html` بقى التضييق على `index.js` + `wrangler.toml`
  (§13-ب في `ecommoda-tool-migration-playbook`) مجرّد تنظيف، مش مشكلة: مفيش ملف HTML يبني الـ Worker على الفاضي.
  تعديل الـ CLAUDE.md/الفحوصات لسه بيبني. لو اتعمل، يتوثّق هنا.
- 🟡 **الـ GitHub Pages بتاع الريبو ده لسه مفعّل على الأرجح** — بيرجّع 404 دلوقتي. تقفيله من Settings → Pages
  اختياري (خطوة يدوية خارج الكود).

- **🟡 بند 14 (`ecommoda-constants` §11) — backlog بوسطة في `PRE_REG_KV`:** 293 مفتاح · 864,642 ج، منهم 265 بوسطة (790,269 ج). **قرار Ahmed: مش بقايا للحذف — ❌ ممنوع حذف مفاتيح بوسطة.** تحصيلات بوسطة هتتضاف للأداة قريبًا. `?action=audit_pending` هو أداة القياس الوحيدة للبند ده — **مايتشالش قبل ما يتقفل**.
- **متغيرات وأسرار ملغاة لسه في الداشبورد** — شوف قسم «المضبوط فعليًا». `?action=diag` بيعدّها.
- **`extra_shipping`** — قيمة مسجّلة في `ecommoda-constants` §7 والكود مابيكتبهاش. محتاجة قرار: تتشال من الجدول ولا تتعلّم «تاريخية» زي `bosta_tracker`؟

آخر تحديث: 16-11-2026 — **Worker v3.25.0: تحصيل على شوبيفاي لاستبدال بوسطة حصّلته (#51153)** — الشرح في قسم v3.25.0. السابق: 16-11-2026 — **Worker v3.24.0: المندوب على شوبيفاي مش Bosta = تنبيه + تأكيد يدوي في «فحص شحنات بوسطة» (#51802)** — الشرح في قسم v3.24.0. السابق: 16-11-2026 — **Worker v3.23.0: مسارات المناديب بتقرا الرصيد الحقيقي (`courierBalance`) + سبب الاسترداد (Refund reason) في ملف الـ Cash-out والباقي** — الشرح في قسم v3.23.0. السابق: 16-11-2026 — **Worker v3.22.0: «الرصيد الحقيقي للعميل» (`currentTotal − netPayment`) بدل `totalOutstandingSet` في مسارات بوسطة (#49667 · `REFUND_DISCREPANCY`)** — الشرح في قسم v3.22.0. السابق: 15-11-2026 — **Worker v3.20.0: «فرق تغطية شوبيفاي» على Exchange/CRP الموجبة (#47530 · 100 مقابل 75) — إقرار وسبب بلا سقف · D1 بس** — الشرح في قسم v3.20.0. السابق: 15-11-2026 — **Worker v3.19.0: «استرداد جزئي بوسطة» (حد بوسطة 2000 والباقي من موظف التحصيل · `bosta_partial_refund`)** — الشرح في قسم v3.19.0. السابق: 15-11-2026 — **Worker v3.18.0: استرداد بوسطة (CRP) بيتعمل على شوبيفاي بمبلغ يختاره الموظف · #48116** — الشرح في قسم v3.18.0. السابق: 14-11-2026 — **Worker v3.16.0: تسجيل أي شحنة من بوسطة (Exchange/CRP) في D1 بس · #46008** — الشرح في قسم v3.16.0. السابق: 14-11-2026 — **الريبو بقى Worker وبس (`index.html` اتحذف · الواجهة في `Delivery-COD-Operations-Center` v1.89.0) · صفر تعديل في منطق الـ Worker.** السابق: 14-11-2026 — Worker v3.15.0 · الواجهة v3.9.0 (الشحن المجاني على الاسترجاع/الاستبدال S2: أجر 75 بعد تأكيد الموظف · `refund` بقى بحارس · `feeLeg` + `extra.freeShipping.leg`). السابق: 14-11-2026 — Worker v3.14.0 · الواجهة v3.8.0 (الشحن المجاني: تنبيه وتأكيد وخصم رسوم المندوب 75 · Showroom بلا خصم · `freeShipping` في `extra`). السابق: 10-11-2026 — Worker v3.13.0 (S1 من بوسطة مباشرة · `bostaS1Check`/`bostaPayS1` · Secret `BOSTA_API_KEY`). السابق: 10-11-2026 — Worker v3.12.0 (S1 المسجّل مسبقًا + بوابة S2). السابق: 04-11-2026 — Worker v3.11.0 (تحصيل بوسطة · bostaValidate/bostaPay · Net Value للخزنة). السابق: 10:20 (Worker v3.10.1 · توثيق عقد قراءة Treasury-Ledger + تعليق فوق `buildPayExtra` · صفر تغيير سلوك)


آخر تحديث: 30-11-2026 — **Worker v3.30.0: شبكة أمان قراءة بس ضد فشل تصحيح `partial-delivery-worker` بعد حذف منتج من أوردر مسجّل مسبقًا (`checkPartialDeliveryMismatch`) · #67763** — الشرح في قسم v3.30.0. صفر اعتماد من الصفحة، `codPayment.min` ما اترفعش.

آخر تحديث: 09-12-2026 — **Worker v3.35.0: شبكة أمان التسجيل المسبق مبنية على شوبيفاي (المبلغ المسجّل مسبقًا > المدفوع الصافي بعد تسليم جزئي) · #69516** — الشرح في قسم v3.35.0.

آخر تحديث: 27-12-2026 — **Worker v3.36.0: Shopify Admin API 2026-01 → 2026-10 + `@idempotent(key:)` على `refundCreate` بمفتاح ثابت لكل منادي** — الشرح في قسم v3.36.0.

آخر تحديث: 28-12-2026 — **Worker v3.37.0: worker-builder v4.6.1 — حارس السر · retry على OAuth · `queryCost` وسطور الـ Custom App/API version في `diag` · ترتيب `get_logs` server-side + حراسة `parseInt` · التشيك v3.2 — صفر تغيير في مسارات التحصيل/الاسترداد** — الشرح في قسم v3.37.0.

آخر تحديث: 31-12-2026 — **Worker v3.38.0: المسجّل مسبقًا بيظهر في قوايم المندوب مع S2 شغّالة · «جاهز للتحصيل» S1 = Delivered بس** — الشرح في قسم v3.38.0.

آخر تحديث: 30-12-2026 — **Worker v3.37.1: رسالة منع التسجيل المسبق (#68362) — نص بس، صفر تغيير في المنطق** — الشرح في قسم v3.37.1.
