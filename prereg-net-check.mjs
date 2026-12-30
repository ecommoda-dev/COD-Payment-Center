// prereg-net-check.mjs — Worker v3.35.0 (#69516): شبكة الأمان المبنية على شوبيفاي — مبلغ التسجيل المسبق > المدفوع الصافي بعد تسليم جزئي.
// تشغيل: node prereg-net-check.mjs   (شوبيفاي وD1 وKV وهمية — صفر شبكة)
import w from './index.js';
let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log('❌', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); } };

const M = v => ({ shopMoney: { amount: String(v) } });
let NET = 5275, NET_FAIL = false, PD_ROWS = 0, PD_SUCCESS_ROWS = [], netReads = 0;
const pendingKV = amount => ({ orderId: '1', orderName: '#69516', amount, subtotal: '8000.00', shippingAmount: '75.00', courier: 'Abdelrahman',
  lineItems: [{ sku: 'TL1', quantity: 1, name: 'c', unitPrice: '2800.00', totalPrice: '2800.00' }], preRegisteredAt: '2026-12-08T08:28:41.389Z', transactionId: 1 });
let KV_PENDING = pendingKV('8075.00');
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
  const { query } = JSON.parse(init.body);
  if (query.includes('PreRegNetCheck')) { netReads++; if (NET_FAIL) return new Response('boom', { status: 500 }); return new Response(JSON.stringify({ data: { order: { netPaymentSet: M(NET) } } }), { status: 200 }); }
  if (query.includes('getOrderById')) return new Response(JSON.stringify({ data: { order: {
    id: 'gid://shopify/Order/1', name: '#69516', cancelledAt: null, canMarkAsPaid: false, displayFinancialStatus: 'PARTIALLY_REFUNDED',
    currentTotalPriceSet: M(5275), netPaymentSet: M(5275), subtotalPriceSet: M(5200), shippingLine: { originalPriceSet: M(75) },
    courierMeta: { value: 'Abdelrahman' }, preRegMeta: { value: 'Pre-Registered Payment' }, s1Meta: { value: 'Delivered' }, s2Meta: { value: 'Ready' },
    discountApplications: { edges: [] }, lineItems: { nodes: [] }, returns: { nodes: [] }, refunds: [], transactions: [] } } }), { status: 200 });
  return new Response('{}', { status: 404 });
};
const DB = { prepare: sql => ({ _b: [], bind(...a) { this._b = a; return this; }, async run() { return {}; },
  async first() { if (/COUNT\(\*\) AS n FROM logs WHERE tool = 'partial_delivery'/.test(sql)) return { n: PD_ROWS }; return null; },
  async all() { if (/json_extract\(extra,'\$\.result'\) IN \('success','warning'\)/.test(sql)) return { results: PD_SUCCESS_ROWS.map(extra => ({ extra: JSON.stringify(extra) })) }; return { results: [] }; } }) };
const KV = { async get(k) { return KV_PENDING && k.startsWith('preReg:') ? JSON.stringify(KV_PENDING) : null; }, async delete() {}, async list() { return { keys: [] }; } };
const env = { DB, PRE_REG_KV: KV, WORKER_SECRET: 's', SHOP_DOMAIN: 'x.myshopify.com', CLIENT_ID: 'a', CLIENT_SECRET: 'b' };
const preview = async () => (await w.fetch(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer s', 'Content-Type': 'application/json', Origin: 'https://ecommoda-dev.github.io' }, body: JSON.stringify({ action: 'preview', orderId: '1' }) }), env)).json();

// ① #69516: صف remove_failed + صف warning بلا removedItems (الشبكة القديمة ما مسكتش) ← المنع جاي من شوبيفاي
PD_ROWS = 2; PD_SUCCESS_ROWS = [{ result: 'warning', stage: 'lookup', lineItemIds: ['x'] }];
let d = await preview();
eq('① preRegBlock بيتحجب', typeof d.preRegBlock, 'string');
eq('① الرسالة بالمبلغين', [d.preRegBlock?.includes('8075.00'), d.preRegBlock?.includes('5275.00')], [true, true]);
eq('① الرسالة بتسمّي مفتاح KV وما بتنصحش بإعادة التسليم الجزئي', [d.preRegBlock?.includes('preReg:1'), d.preRegBlock?.includes('شغّل «التسليم الجزئي»')], [true, false]);

// ② بعد تصحيح KV (المبلغ == المدفوع الصافي) ← مفيش منع
KV_PENDING = pendingKV('5275.00'); d = await preview();
eq('② KV مصحّح ← بلا منع', d.preRegBlock ?? null, null);

// ③ مفيش أي صف تسليم جزئي ← مفيش فحص ولا نداء شوبيفاي (منع عام كان هيطلّع إنذار كاذب على استرداد CS شرعي)
KV_PENDING = pendingKV('8075.00'); PD_ROWS = 0; PD_SUCCESS_ROWS = []; netReads = 0; d = await preview();
eq('③ بلا صفوف تسليم جزئي ← بلا منع', d.preRegBlock ?? null, null);
eq('③ ولا نداء لشوبيفاي للفحص', netReads, 0);

// ④ شوبيفاي وقعت ← الفحص إضافي بس (مابيوقّفش preview)
PD_ROWS = 2; NET_FAIL = true; d = await preview();
eq('④ فشل القراءة ← بلا منع ولا انهيار', [d.success, d.preRegBlock ?? null], [true, null]);
NET_FAIL = false;

// ⑤ الفحص القديم (D1 success + removedItems) لسه شغّال وبيغلب
PD_SUCCESS_ROWS = [{ result: 'success', removedItems: [{ sku: 'TL1' }] }]; d = await preview();
eq('⑤ الفحص القديم لسه بيمسك', d.preRegBlock?.startsWith('⛔ المنتج TL1'), true);

console.log(`\n${bad ? '❌' : '✅'} prereg-net-check: ${ok} عدّى · ${bad} فشل`);
process.exit(bad ? 1 : 0);
