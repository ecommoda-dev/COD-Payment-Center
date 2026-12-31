// ready-collect-check.mjs — Worker v3.31.0: أرضية 01-10-2026 على getCourierOrders + action getReadyForCollection.
// تشغيل: node ready-collect-check.mjs   (شوبيفاي وD1 وKV وهمية — صفر شبكة)
import w from './index.js';
let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log('❌', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); } };

const M = v => ({ shopMoney: { amount: String(v) } });
// bal موجب = العميل عليه · سالب = له فلوس
const node = (n, { courier = 'Kareem', s1 = 'Delivered', s2 = null, bal = 1000, can = true, created = '2026-10-05T10:00:00Z' } = {}) => ({
  id: `gid://shopify/Order/${n}`, name: `#${n}`, canMarkAsPaid: can, displayFinancialStatus: 'PENDING', createdAt: created,
  currentTotalPriceSet: M(1000 + Math.max(bal, 0)), netPaymentSet: M(1000 + Math.max(-bal, 0)),
  subtotalPriceSet: M(925), shippingLine: { originalPriceSet: M(75) }, shippingAddress: { firstName: 'A', lastName: 'B' },
  courierMeta: courier ? { value: courier } : null, s1Meta: { value: s1 }, s2Meta: s2 ? { value: s2 } : null,
  lineItems: { nodes: [{ sku: 'X', currentQuantity: 1, name: 'n', discountedUnitPriceSet: M(1), discountedTotalSet: M(1) }] },
});
const LIST = [
  node(1), node(2, { courier: 'Saif' }), node(3, { courier: 'Bosta' }), node(4, { courier: null }), node(5, { s1: 'Shipped' }),
  node(6, { s2: 'Delivered' }), node(7, { s2: 'Returned' }), node(8, { can: false }), node(9, { created: '2026-09-30T20:00:00Z' }), node(10, { s1: 'Returned' }), node(1),   // 1 مكرر
];
const PRE = node(50, { courier: 'Aly Yousry', can: false, bal: 0 });                  // مسجّل مسبقًا: مدفوع على شوبيفاي
const PRE_OLD = node(51, { courier: 'Saif', can: false, bal: 0, created: '2026-08-01T00:00:00Z' });
// 🆕 v3.34.0 — أوردرات PAID عليها Return (مستحق استرداد): bal سالب = له فلوس
const paidNode = (n, o = {}) => ({ ...node(n, { can: false, ...o }), displayFinancialStatus: 'PAID' });
const REFUND_LIST = [
  paidNode(70, { courier: 'Ashraf mahmoud', s1: 'Delivered', s2: 'Returned', bal: -1750 }),   // ✅ #67984 نفسه
  paidNode(71, { courier: 'Magdy', s1: 'Delivered', s2: 'Returned', bal: -2600 }),           // ✅ #63100
  paidNode(72, { courier: 'Kareem', s1: 'Delivered', s2: 'Ready', bal: -975 }),              // ⛔ دورة S2 شغّالة — يستنى
  paidNode(73, { courier: 'Saif', s1: 'Delivered', s2: 'Shipped', bal: -175 }),              // ⛔ يستنى
  paidNode(74, { courier: 'Kareem', s1: 'Delivered', s2: 'Returned', bal: 0 }),              // ⛔ رصيد صفر
  paidNode(75, { courier: 'Bosta', s1: 'Delivered', s2: 'Returned', bal: -100 }),            // ⛔ Bosta
  paidNode(76, { courier: 'Saif', s1: 'Delivered', s2: 'Returned', bal: -50, created: '2026-09-30T20:00:00Z' }), // ⛔ أقدم من الأرضية
  paidNode(70, { courier: 'Ashraf mahmoud', s1: 'Delivered', s2: 'Returned', bal: -1750 }),   // مكرر
  node(1),                                                                                   // موجود فوق (pending) — ما يتكررش
];
let refundFails = false;
const calls = [];
// 🆕 v3.38.0 — مسجّل مسبقًا ودورة S2 شغّالة (#72147) · ومسجّل مسبقًا S1 = Returned
const PRE_S2 = node(52, { courier: 'Kareem', can: false, bal: 500, s2: 'Ready' });
const PRE_RET = node(53, { courier: 'Kareem', can: false, bal: 0, s1: 'Returned', s2: 'Ready' });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
  if (u.includes('/graphql.json')) {
    const { query, variables } = JSON.parse(init.body); calls.push({ query, variables });
    if (query.includes('metafieldDefinitions')) return new Response(JSON.stringify({ data: { metafieldDefinitions: { nodes: [{ namespace: 'custom', key: 'courier', validations: [{ name: 'choices', value: JSON.stringify(['Kareem', 'Saif', 'Aly Yousry', 'Ashraf mahmoud', 'Magdy', 'Bosta', 'Showroom']) }] }] } } }), { status: 200 });
    if (query.includes('readyForCollection') && String(variables?.query).includes('financial_status:paid')) {
      if (refundFails) return new Response(JSON.stringify({ data: {} }), { status: 200 });
      return new Response(JSON.stringify({ data: { orders: { pageInfo: { hasNextPage: false, endCursor: null }, edges: REFUND_LIST.map(n => ({ node: n })) } } }), { status: 200 });
    }
    if (query.includes('readyForCollection') || query.includes('getOrders(')) return new Response(JSON.stringify({ data: { orders: { pageInfo: { hasNextPage: false, endCursor: null }, edges: LIST.map(n => ({ node: n })) } } }), { status: 200 });
    if (query.includes('nodes(ids')) return new Response(JSON.stringify({ data: { nodes: [PRE, PRE_OLD, PRE_S2, PRE_RET, null] } }), { status: 200 });
  }
  return new Response('{}', { status: 404 });
};
const DB = { prepare: () => ({ bind() { return this; }, async run() { return {}; }, async first() { return null; }, async all() { return { results: [] }; } }) };
const KV = { store: { 'preReg:50': JSON.stringify({ amount: '300', subtotal: '225', shippingAmount: '75', lineItems: [] }), 'preReg:51': JSON.stringify({ amount: '300', subtotal: '225', shippingAmount: '75' }),
  'preReg:52': JSON.stringify({ amount: '5675', subtotal: '5600', shippingAmount: '75' }), 'preReg:53': JSON.stringify({ amount: '300', subtotal: '225', shippingAmount: '75' }) },
  async get(k) { return this.store[k] ?? null; }, async delete() {}, async list() { return { keys: Object.keys(this.store).map(name => ({ name })), list_complete: true }; } };
const env = { DB, PRE_REG_KV: KV, WORKER_SECRET: 's', SHOP_DOMAIN: 'x.myshopify.com', CLIENT_ID: 'a', CLIENT_SECRET: 'b' };
const call = async body => (await w.fetch(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer s', 'Content-Type': 'application/json', Origin: 'https://ecommoda-dev.github.io' }, body: JSON.stringify(body) }), env)).json();

console.log('══ ① getCourierOrders: الأرضية ══');
await call({ action: 'getCourierOrders', courier: 'Kareem' });
const q1 = calls.find(c => c.variables?.query)?.variables.query;
eq('الاستعلام بيبدأ من 2026-09-30T21:00:00Z (01-10 القاهرة)', /created_at:>='2026-09-30T21:00:00Z'/.test(q1), true);
eq('مفيش 2026-04-01', /2026-04-01/.test(q1), false);
LIST.push(PRE_S2);
const direct = (await call({ action: 'getCourierOrders', courier: 'Kareem' })).orders;
eq('البحث المباشر: المسجّل مسبقًا مع S2 = Ready بيظهر بمبلغ التسجيل', direct.filter(o => o.orderName === '#52').map(o => [o.amount, o.preRegistered, o.s2]), [['5675.00', true, 'Ready']]);
LIST.pop();

console.log('══ ② getReadyForCollection ══');
calls.length = 0;
const d = await call({ action: 'getReadyForCollection' });
eq('success', d.success, true);
const names = d.orders.map(o => o.orderName);
eq('الأوردرات (مرتّبة بالمندوب)', names, ['#50', '#70', '#1', '#7', '#52', '#71', '#2']);
eq('Bosta · بلا مندوب · S1 غير مسموح · S2 Delivered · مش قابل للدفع · أقدم من الأرضية · المكرر — كلهم مستبعدين', names.some(n => ['#3', '#4', '#5', '#6', '#8', '#9', '#10', '#51', '#53', '#72', '#73', '#74', '#75', '#76'].includes(n)), false);
eq('المسجّل مسبقًا بالمبلغ المسجّل', d.orders.find(o => o.orderName === '#50').amount, '300.00');
eq('مسجّل مسبقًا = preRegistered', d.orders.find(o => o.orderName === '#50').preRegistered, true);
eq('byCourier', d.byCourier, { 'Aly Yousry': { count: 1, total: 300 }, 'Ashraf mahmoud': { count: 1, total: -1750 }, Kareem: { count: 3, total: 7675 }, Magdy: { count: 1, total: -2600 }, Saif: { count: 1, total: 1000 } });
eq('الاستعلام من غير Bosta', /Bosta/.test(calls.find(c => c.variables?.query).variables.query), false);
eq('الاستعلام فيه فلتر الحالة المالية والأرضية', /financial_status:pending/.test(calls.find(c => c.variables?.query).variables.query) && /2026-09-30T21:00:00Z/.test(calls.find(c => c.variables?.query).variables.query), true);
eq('الشكل: الحقول اللي الصفحة بتقراها', Object.keys(d.orders[0]).sort(), ['amount','courier','createdAt','customerName','id','lineItems','orderId','orderName','preRegistered','s1','s2','shippingAmount','subtotal']);
eq('minCreatedAt + readyAt في الرد', [d.minCreatedAt, typeof d.readyAt], ['2026-09-30T21:00:00Z', 'string']);
console.log('══ ③ v3.34.0: مستحق استرداد (PAID + Return) ══');
const o70 = d.orders.find(o => o.orderName === '#70'), o71 = d.orders.find(o => o.orderName === '#71');
eq('#67984 (نظيره): المبلغ −1750 (الخزنة بتدفع للعميل)', o70?.amount, '-1750.00');
eq('#63100 (نظيره): −2600', o71?.amount, '-2600.00');
eq('refundDueCount = 2', d.refundDueCount, 2);
eq('S2 شغّالة (Ready/Shipped) بيستنى · رصيد صفر · Bosta · أقدم من الأرضية — مستبعدين', names.filter(n => ['#72', '#73', '#74', '#75', '#76'].includes(n)), []);
eq('المكرر ما اتكررش', names.filter(n => n === '#70').length, 1);
const rq = calls.map(c => c.variables?.query).find(q => q && q.includes('financial_status:paid'));
eq('استعلام الاسترداد: PAID + Return + من غير Bosta + الأرضية', [/financial_status:paid/.test(rq), /return_status:RETURNED/.test(rq), /return_status:IN_PROGRESS/.test(rq), /Bosta/.test(rq), /2026-09-30T21:00:00Z/.test(rq), /NO_RETURN/.test(rq)], [true, true, true, false, true, false]);
eq('الاستعلام الأصلي (pending/partially_paid) لسه موجود', calls.some(c => /financial_status:pending/.test(String(c.variables?.query))), true);
refundFails = true;
const df = await call({ action: 'getReadyForCollection' }).catch(e => ({ error: String(e) }));
eq('فشل استعلام الاسترداد = فشل نضيف (مش قايمة ناقصة بصمت)', df.success === true, false);
refundFails = false;
console.log(`\n${bad ? '❌' : '✅'} ${ok} عدّى · ${bad} فشل`);
process.exit(bad ? 1 : 0);
