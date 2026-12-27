// idempotent-refund-check.mjs — 2026-10: `refundCreate` بـ `@idempotent(key: $k)` (shopify-graphql-helper v3.4.0 §1B-ب).
// تشغيل: node idempotent-refund-check.mjs   (من غير شبكة ولا D1 حقيقية — شوبيفاي ووكيل D1 وهمية)
// بيفحص: الـ directive + `$k` في الميوتيشن · `userErrors` من غير `code` · مفتاح الاسترداد اليدوي (requestId / الاحتياطي) ثابت
// ومتطابق في كل محاولات shopifyGQL · «Order is temporarily unavailable to be modified.» ← قراءة order.refunds (بلا صف D1) ·
// MISMATCH بنص الرسالة · replay (createdAt أقدم من بداية النداء − ١٠ ث) ← تحذير · حارس الصف المكرر بالـ refundId (extra.refundId)
// · مفاتيح بوسطة من غير وقت/عشوائي + كل منادي بيعدّي على حارس الصف المكرر (فحص على المصدر).
import fs from 'node:fs';
import w from './index.js';

let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log('❌', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); } };

// sleep الـ Worker (إعادة المحاولة + انتظار «الأوردر مشغول») ← فوري في الفحص
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn) => realSetTimeout(fn, 0);

// ── أوردر شوبيفاي وهمي (نفس أوردر #63578 في order-kind-check — مرتجع · Showroom) ──
const moneyOf = v => ({ shopMoney: { amount: String(v) } });
const R = { id: 'gid://shopify/Return/1', status: 'CLOSED', createdAt: '2026-11-02T12:07:18Z', returnShippingFees: [],
  returnLineItems: { nodes: [{ quantity: 1, fulfillmentLineItem: { lineItem: { sku: 'R0', name: 'r', originalUnitPriceSet: moneyOf('1000'), discountedUnitPriceSet: moneyOf('1000') } } }] },
  exchangeLineItems: { nodes: [] } };
const L = { sku: 'S1', quantity: 1, currentQuantity: 0, name: 'n', originalUnitPriceSet: moneyOf('1000'), discountedUnitPriceSet: moneyOf('1000'), discountedTotalSet: moneyOf('1000'), discountAllocations: [] };
const gqlOrder = { data: { order: {
  id: 'gid://shopify/Order/1', name: '#63578', cancelledAt: null, canMarkAsPaid: false, displayFinancialStatus: 'PAID',
  currentTotalPriceSet: moneyOf('1000.0'), netPaymentSet: moneyOf('2000.0'), subtotalPriceSet: moneyOf('1000'),
  shippingLine: null, courierMeta: { value: 'Showroom' }, preRegMeta: null, s1Meta: { value: 'Delivered' }, s2Meta: null,
  discountApplications: { edges: [] }, lineItems: { nodes: [L] }, returns: { nodes: [R] }, refunds: [], transactions: [],
} } };

// سيناريو رد refundCreate — بيتغيّر لكل حالة
let mode = 'ok', fail503 = 0, refundCalls = [], recheckRefunds = [], refundSeq = 100, dbReadFail = false;
let replayId = 'gid://shopify/Refund/77', replayAgeMs = 0;
const nowIso = () => new Date().toISOString();
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
  if (u.includes('/graphql.json')) {
    const { query, variables } = JSON.parse(init.body);
    if (query.includes('getOrderById')) return new Response(JSON.stringify(gqlOrder), { status: 200 });
    if (query.includes('refundRecheck')) return new Response(JSON.stringify({ data: { order: { refunds: recheckRefunds } } }), { status: 200 });
    if (query.includes('executeRefund')) {
      refundCalls.push({ query, variables });
      if (fail503 > 0) { fail503--; return new Response('upstream', { status: 503 }); }
      const amt = variables.input.transactions.reduce((a, t) => a + parseFloat(t.amount), 0).toFixed(2);
      if (mode === 'busy') return new Response(JSON.stringify({ data: { refundCreate: { refund: null, userErrors: [{ field: ['orderId'], message: 'Order is temporarily unavailable to be modified.' }] } } }), { status: 200 });
      if (mode === 'mismatch') return new Response(JSON.stringify({ data: { refundCreate: { refund: null, userErrors: [{ field: null, message: 'Idempotency key has been used with a different request payload.' }] } } }), { status: 200 });
      // replay = نفس الـ refund القديم (replayId) بـ createdAt قبل النداء بـ replayAgeMs · ok = refund جديد كل مرة
      const createdAt = mode === 'replay' ? new Date(Date.now() - replayAgeMs).toISOString() : nowIso();
      const id = mode === 'replay' ? replayId : `gid://shopify/Refund/${++refundSeq}`;
      return new Response(JSON.stringify({ data: { refundCreate: { refund: { id, createdAt, totalRefundedSet: { shopMoney: { amount: amt, currencyCode: 'EGP' } } }, userErrors: [] } } }), { status: 200 });
    }
  }
  return new Response('{}', { status: 404 });
};
const rows = [];
// D1 وهمية: INSERT بيتحفظ في rows (ترتيب أعمدة writeLog) · SELECT حارس الصف المكرر (tool + order_id + type='refund') بيقرا منها
const DB = { prepare: sql => ({ _b: [], bind(...a) { this._b = a; return this; }, async run() { if (/INSERT INTO logs/.test(sql)) rows.push(this._b); return {}; }, async first() { return null; },
  async all() {
    if (/FROM logs WHERE tool = \? AND order_id = \? AND type = 'refund'/.test(sql)) {
      if (dbReadFail) throw new Error('D1 down');
      return { results: rows.map((b, i) => ({ id: i + 1, timestamp: b[0], tool: b[1], type: b[2], order_id: b[4], extra: b[12] }))
        .filter(x => x.tool === this._b[0] && String(x.order_id) === this._b[1] && x.type === 'refund') };
    }
    return { results: [] };
  } }) };
const extraOf = b => JSON.parse(b[12] || '{}');
const KV = { async get() { return null; }, async delete() {}, async list() { return { keys: [] }; } };
const env = { DB, PRE_REG_KV: KV, WORKER_SECRET: 's', SHOP_DOMAIN: 'x.myshopify.com', CLIENT_ID: 'a', CLIENT_SECRET: 'b' };
const call = async body => (await w.fetch(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer s', 'Content-Type': 'application/json', Origin: 'https://ecommoda-dev.github.io' }, body: JSON.stringify(body) }), env)).json();

const sess = { courier: 'Showroom', employee: 'e', paymentMethods: { cash: '-500.00', instapay: '0.00', wallet: '0.00' } };
const oMeta = { freeShipping: { confirmed: true, courierKind: 'showroom', courierFee: 0, leg: 'return' }, orderKind: 'partial_return', hasReturn: true, courierCollect: -500, paymentSplit: { cash: '-500.00', instapay: '0.00', wallet: '0.00' } };
const SALES = [{ id: 'gid://shopify/OrderTransaction/11', amount: 300 }, { id: 'gid://shopify/OrderTransaction/12', amount: 1700 }];
const refund = (extra = {}) => call({ action: 'refund', orderId: '1', refundAmount: '500.00', saleTransactions: SALES, batchId: 'b1', sessionMeta: sess, orderMeta: oMeta, ...extra });

console.log('══ ① الميوتيشن: @idempotent + $k · userErrors بلا code ══');
let r = await refund();
const q0 = refundCalls[0]?.query || '';
eq('نجاح عادي', [r.success, r.status, r.replayed], [true, 'success', false]);
eq('refundCreate(...) @idempotent(key: $k)', /refundCreate\(input: \$input\)\s*@idempotent\(key: \$k\)/.test(q0), true);
eq('$k: String! متعرّف', /\$k: String!/.test(q0), true);
eq('userErrors { field message } من غير code', [/userErrors \{ field message \}/.test(q0), /userErrors[^}]*code/.test(q0)], [true, false]);
eq('مفتاح احتياطي = الأوردر + المبلغ + التوزيع', refundCalls[0].variables.k, 'cod-refund:1:500.00:11=300.00,12=200.00');
eq('صف D1 اتكتب', rows.length, 1);
eq('الصف الجديد شايل extra.refundId', extraOf(rows[0]).refundId, 'gid://shopify/Refund/101');

console.log('══ ② ثبات المفتاح: نفس المدخلات · إعادة shopifyGQL · requestId ══');
refundCalls = [];
await refund();
eq('نفس المدخلات ← نفس المفتاح', refundCalls[0].variables.k, 'cod-refund:1:500.00:11=300.00,12=200.00');
refundCalls = []; fail503 = 2;
r = await refund({ requestId: '6f1c2d3e-aaaa-4bbb-8ccc-0123456789ab' });
eq('503 مرتين ثم نجاح ← ٣ محاولات', [r.success, refundCalls.length], [true, 3]);
eq('كل المحاولات بنفس المفتاح (requestId)', [...new Set(refundCalls.map(c => c.variables.k))], ['cod-refund:1:req:6f1c2d3e-aaaa-4bbb-8ccc-0123456789ab']);
refundCalls = [];
await refund({ requestId: 'x' });
eq('requestId مش صالح ← الاحتياطي', refundCalls[0].variables.k, 'cod-refund:1:500.00:11=300.00,12=200.00');
refundCalls = [];
await call({ action: 'refund', orderId: '1', refundAmount: '600.00', saleTransactions: SALES, batchId: 'b1', sessionMeta: sess, orderMeta: { ...oMeta, courierCollect: -600 } });
eq('مبلغ مختلف ← مفتاح مختلف', refundCalls[0]?.variables.k, 'cod-refund:1:600.00:11=300.00,12=300.00');

console.log('══ ③ «Order is temporarily unavailable to be modified.» ══');
mode = 'busy'; let before = rows.length;
recheckRefunds = [{ id: 'gid://shopify/Refund/88', createdAt: nowIso(), note: '', totalRefundedSet: moneyOf('500.00') }];
r = await refund();
eq('مطابق في order.refunds ← مش فشل نهائي · بلا صف D1 تاني', [r.success, /اتعمل فعلًا على شوبيفاي من طلب تاني/.test(r.error || ''), /Refund\/88/.test(r.error || ''), rows.length - before], [false, true, true, 0]);
recheckRefunds = [{ id: 'gid://shopify/Refund/89', createdAt: nowIso(), note: '', totalRefundedSet: moneyOf('450.00') }, { id: 'gid://shopify/Refund/90', createdAt: '2026-01-01T00:00:00Z', note: '', totalRefundedSet: moneyOf('500.00') }];
r = await refund();
eq('مفيش مطابق (مبلغ تاني · أو قديم) ← مشغول · مش فشل نهائي · بلا صف', [r.success, /مش فشل نهائي/.test(r.error || ''), /راجع استردادات الأوردر/.test(r.error || ''), rows.length - before], [false, true, true, 0]);

console.log('══ ④ MISMATCH بنص الرسالة · replay ══');
mode = 'mismatch';
r = await refund();
eq('different request payload ← رسالة MISMATCH · بلا صف', [r.success, /اتستخدم قبل كده لاسترداد بمدخلات مختلفة/.test(r.error || ''), rows.length - before], [false, true, 0]);
mode = 'replay'; replayAgeMs = 3 * 3600 * 1000; before = rows.length;
r = await refund();
eq('refund قديم بنفس المفتاح (مش متسجّل) ← warning + replayed + صف واحد بـ refundId', [r.success, r.status, r.replayed, /مفيش استرداد جديد اتعمل/.test(r.warning || ''), rows.length - before, extraOf(rows.at(-1)).refundId], [true, 'warning', true, true, 1, 'gid://shopify/Refund/77']);
before = rows.length;
r = await refund();
eq('replay تاني ونفس الـ refund متسجّل ← مفيش صف تاني (الخزنة مش هتعدّه مرتين)', [r.success, r.status, r.alreadyLogged, r.replayed, rows.length - before, /صفه متسجّل في السجل/.test(r.warning || '')], [true, 'warning', true, true, 0, true]);

console.log('══ ④ب حد الـ replay = بداية النداء − ١٠ ث (كان ١٢٠ ث) · حارس الصف بالـ refundId ══');
replayId = 'gid://shopify/Refund/78'; replayAgeMs = 30 * 1000; before = rows.length;
r = await refund();
eq('createdAt قبل النداء بـ ٣٠ ث ← replay (على ١٢٠ ث كان بيعدّي كاسترداد جديد)', [r.replayed, r.status, rows.length - before], [true, 'warning', 1]);
replayId = 'gid://shopify/Refund/79'; replayAgeMs = 3 * 1000; before = rows.length;
r = await refund();
eq('createdAt قبل النداء بـ ٣ ث (جوّه الهامش) ← مش replay · صف واحد', [r.replayed, r.status, rows.length - before], [false, 'success', 1]);
before = rows.length;
r = await refund();
eq('نفس الـ refund راجع تاني جوّه الهامش (طلب موازي بنفس المفتاح) ← حارس الصف: مفيش صف تاني', [r.alreadyLogged, rows.length - before], [true, 0]);
replayId = 'gid://shopify/Refund/80'; replayAgeMs = 3600 * 1000; dbReadFail = true; before = rows.length;
r = await refund();
eq('replay + قراءة السجل فشلت ← مفيش صف · uncertain · رسالة إعادة آمنة', [r.success, r.uncertain, rows.length - before, /قراءة السجل للتأكد/.test(r.error || '')], [false, true, 0, true]);
mode = 'ok'; before = rows.length;
r = await refund();
eq('refund جديد + قراءة السجل فشلت ← الصف بيتكتب عادي (الاسترداد اتعمل دلوقتي)', [r.success, r.status, rows.length - before], [true, 'success', 1]);
dbReadFail = false;
// صفوف أقدم: shopifyRefundId (bostaPayS1) · partialRefund.shopifyRefundId (الجزئي) — المطابقة بتقراهم كمان
rows.push([nowIso(), 'cod_payment', 'refund', 'e', '1', '#1', null, null, null, null, 1, null, JSON.stringify({ shopifyRefundId: 'gid://shopify/Refund/81' })]);
rows.push([nowIso(), 'cod_payment', 'refund', 'e', '1', '#1', null, null, null, null, 1, null, JSON.stringify({ partialRefund: { shopifyRefundId: 'gid://shopify/Refund/82' } })]);
mode = 'replay';
for (const id of ['gid://shopify/Refund/81', 'gid://shopify/Refund/82']) {
  replayId = id; before = rows.length; r = await refund();
  eq(`صف قديم بحقل الـ id القديم (${id.split('/').pop()}) ← مفيش صف تاني`, [r.alreadyLogged, rows.length - before], [true, 0]);
}
mode = 'ok';

console.log('══ ⑤ المصدر: مفاتيح كل المنادين · رمي على مفتاح فاضي · صفر وقت/عشوائي ══');
const src = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const callers = src.match(/await createRefund\([^\n]*(?:\n[^\n]*bosta(?:Refund|Partial)Key[^\n]*)?/g) || [];
eq('٤ منادين لـ createRefund', callers.length, 4);
eq('كل منادي بيبعت مفتاح (refundKey · bostaRefundKey ×2 · bostaPartialKey)', callers.map(c => (c.match(/refundKey\)|bostaRefundKey\(|bostaPartialKey\(/) || [''])[0]), ['refundKey)', 'bostaRefundKey(', 'bostaRefundKey(', 'bostaPartialKey(']);
eq('createRefund بترمي لو المفتاح فاضي', /if \(!String\(idemKey \|\| ''\)\.trim\(\)\) throw new Error/.test(src), true);
const keyDefs = ['const bostaRefundKey', 'const bostaPartialKey', 'function manualRefundKey', 'const refundAllocSig'].map(k => { const i = src.indexOf(k); return i < 0 ? '' : src.slice(i, src.indexOf('\n}', i) > 0 && k.startsWith('function') ? src.indexOf('\n}', i) : src.indexOf('\n', i)); });
eq('تعريفات المفاتيح موجودة', keyDefs.every(Boolean), true);
eq('مفيش Date.now / randomUUID / Math.random في المفاتيح', keyDefs.some(d => /Date\.now|randomUUID|Math\.random|new Date/.test(d)), false);
eq('صيغة مفتاح بوسطة', /bostaRefundKey\s*=\s*\(orderId, tn, typeLabel\) => `bosta-refund:\$\{orderId\}:\$\{tn\}:\$\{typeLabel\}`/.test(src), true);
eq('صيغة مفتاح بوسطة الجزئي (المبلغ جوّه)', /bostaPartialKey = \(orderId, tn, amountP\) => `bosta-partial:\$\{orderId\}:\$\{tn\}:\$\{amountP\}`/.test(src), true);
eq('حد الـ replay ١٠ ث', /const REFUND_REPLAY_SKEW_MS = 10 \* 1000;/.test(src) && /createdMs < callStart - REFUND_REPLAY_SKEW_MS/.test(src), true);
const dedupeCalls = src.match(/await refundLogDedupe\(env\.DB, (numericId|r\.orderId|e\.orderId|sh\.orderId), (refundResult|rf|r)\)/g) || [];
eq('كل منادي (يدوي · bostaPay · bostaPayS1 · الجزئي) بيعدّي على حارس الصف المكرر', dedupeCalls.length, 4);
eq('الصفوف الجديدة بتشيل refundId في extra (٤ مسارات)', [/refundId: refundResult\.refundId \}/.test(src), /extend: bostaRefundId \? \{ refundId: bostaRefundId \}/.test(src), /shopifyRefundId: rf\.refundId, refundId: rf\.refundId/.test(src), /\{ refundId: rf\.id \}/.test(src)], [true, true, true, true]);
eq('GQL_RETRY_DELAYS_MS ما اتغيّرتش', /const GQL_RETRY_DELAYS_MS = \[400, 900, 1800\];/.test(src), true);

console.log(`\n${bad ? '❌' : '✅'} idempotent-refund-check: ${ok} عدّى · ${bad} فشل`);
process.exit(bad ? 1 : 0);
