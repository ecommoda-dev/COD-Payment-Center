// today-settled-check.mjs — Worker v3.33.0: getCourierOrdersToday بتشيل الأوردر الخالص (رصيد صفر · بلا تسجيل مسبق · بلا S2).
// تشغيل: node today-settled-check.mjs   (شوبيفاي وD1 وKV وهمية — صفر شبكة)
import w from './index.js';
let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log('❌', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); } };

const M = v => ({ shopMoney: { amount: String(v) } });
// bal موجب = عليه (تحصيل) · سالب = له (استرداد) · صفر = خالص
const node = (n, { s2 = null, bal = 0 } = {}) => ({
  id: `gid://shopify/Order/${n}`, name: `#${n}`, canMarkAsPaid: bal > 0, displayFinancialStatus: 'PAID', createdAt: '2026-11-28T10:00:00Z',
  currentTotalPriceSet: M(1000 + Math.max(bal, 0)), netPaymentSet: M(1000 + Math.max(-bal, 0)),
  subtotalPriceSet: M(925), shippingLine: { originalPriceSet: M(75) }, shippingAddress: { firstName: 'A', lastName: 'B' },
  courierMeta: { value: 'Ashraf mahmoud' }, s1Meta: { value: 'Delivered' }, s2Meta: s2 ? { value: s2 } : null,
  lineItems: { nodes: [{ sku: 'X', currentQuantity: 1, name: 'n', discountedUnitPriceSet: M(1), discountedTotalSet: M(1) }] },
});
const NODES = [
  node(1),                                 // خالص عادي ← يتشال
  node(2),                                 // خالص عادي ← يتشال
  node(3, { bal: 500 }),                   // لسه عليه تحصيل ← يفضل
  node(4, { bal: -147 }),                  // مستحق استرداد ← يفضل
  node(5, { s2: 'Returned', bal: 0 }),     // S2 Returned برصيد صفر (أجر مشوار محتمل) ← يفضل
  node(6),                                 // خالص بس مسجّل مسبقًا ← يفضل
  node(7, { s2: 'Returned', bal: 200 }),   // S2 + تحصيل ← يفضل
];
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
  if (u.includes('/graphql.json')) {
    const { query, variables } = JSON.parse(init.body);
    if (query.includes('nodes(ids')) return new Response(JSON.stringify({ data: { nodes: NODES.filter(n => (variables.ids || []).includes(n.id)) } }), { status: 200 });
  }
  return new Response('{}', { status: 404 });
};
let dbRows = NODES.map(n => ({ order_id: n.id.split('/').pop() }));
const DB = { prepare: () => ({ bind() { return this; }, async run() { return {}; }, async first() { return null; }, async all() { return { results: dbRows }; } }) };
const KV = { store: { 'preReg:6': JSON.stringify({ amount: '300', subtotal: '225', shippingAmount: '75', lineItems: [] }) },
  async get(k) { return this.store[k] ?? null; }, async delete() {}, async list() { return { keys: Object.keys(this.store).map(name => ({ name })), list_complete: true }; } };
const env = { DB, PRE_REG_KV: KV, WORKER_SECRET: 's', SHOP_DOMAIN: 'x.myshopify.com', CLIENT_ID: 'a', CLIENT_SECRET: 'b' };
const call = async body => (await w.fetch(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer s', 'Content-Type': 'application/json', Origin: 'https://ecommoda-dev.github.io' }, body: JSON.stringify(body) }), env)).json();

const d = await call({ action: 'getCourierOrdersToday', courier: 'Ashraf mahmoud' });
eq('success', d.success, true);
const names = d.orders.map(o => o.orderName).sort();
eq('الأوردرات الظاهرة', names, ['#3', '#4', '#5', '#6', '#7']);
eq('الخالصين (#1 #2) اتشالوا', names.some(n => n === '#1' || n === '#2'), false);
eq('count == عدد الأوردرات', d.count, 5);
eq('settledSkipped', d.settledSkipped, 2);
eq('مستحق الاسترداد بيفضل بالسالب', d.orders.find(o => o.orderName === '#4').amount, '-147.00');
eq('المسجّل مسبقًا بيفضل بالمبلغ المسجّل', [d.orders.find(o => o.orderName === '#6').preRegistered, d.orders.find(o => o.orderName === '#6').amount], [true, '300.00']);
eq('S2 Returned برصيد صفر بيفضل', d.orders.find(o => o.orderName === '#5').s2, 'Returned');
eq('الشكل: الحقول اللي الصفحة بتقراها', Object.keys(d.orders[0]).sort(), ['amount','courier','createdAt','customerName','id','lineItems','orderId','orderName','preRegistered','s1','s2','shippingAmount','subtotal']);

dbRows = [{ order_id: '1' }, { order_id: '2' }];     // كلهم خالصين
const e = await call({ action: 'getCourierOrdersToday', courier: 'Ashraf mahmoud' });
eq('كله خالص ← قايمة فاضية بنجاح', [e.success, e.count, e.orders], [true, 0, []]);
console.log(`\n${bad ? '❌' : '✅'} ${ok} عدّى · ${bad} فشل`);
process.exit(bad ? 1 : 0);
