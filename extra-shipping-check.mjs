// extra-shipping-check.mjs — Worker v3.32.0: جلسة شحن إضافي لوحدها (`extraShipping`) + حارس «المبلغ > 0» على pay/refund.
// تشغيل: node extra-shipping-check.mjs   (من غير شبكة ولا D1 حقيقية — شوبيفاي ووكيل D1 وهميين)
// الخزنة (Treasury-Ledger) ما اتغيّرتش: الاختبار الأخير بيحاكي `buildSession` بنسخة مطابقة لمنطقها على الصفوف اللي الـ Worker كتبها.
import w from './index.js';

let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log('❌', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); } };

const ORDERS = {
  '101': { name: '#66177', courier: 'Karim' },
  '102': { name: '#66180', courier: 'Karim' },
  '103': { name: '#66190', courier: 'Saif' },
  '104': { name: '#66230', courier: null },
  '105': { name: '#66201', courier: 'Karim', amount: '1250.0', collect: true },
};
const moneyOf = v => ({ shopMoney: { amount: String(v) } });
const gqlOrder = o => ({ data: { order: {
  id: 'gid://shopify/Order/1', name: o.name, cancelledAt: null, canMarkAsPaid: !!o.collect, displayFinancialStatus: 'PENDING',
  currentTotalPriceSet: moneyOf((1000 + parseFloat(o.amount || 0)).toFixed(1)), netPaymentSet: moneyOf('1000.0'),
  subtotalPriceSet: moneyOf(o.amount || '0.0'), shippingLine: { originalPriceSet: moneyOf('75.0') },
  courierMeta: o.courier == null ? null : { value: o.courier }, preRegMeta: null, s1Meta: { value: 'Delivered' }, s2Meta: null,
  discountApplications: { edges: [] }, lineItems: { nodes: [] }, returns: { nodes: [] }, refunds: [], transactions: [],
} } });

let gqlCalls = 0, captures = 0, refunds = 0, FIRST_HIT = false, FIRST_THROW = false, READ_FAIL = false;
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
  if (u.includes('/graphql.json')) {
    gqlCalls++;
    const { query, variables } = JSON.parse(init.body);
    const id = String(variables.id).split('/').pop();
    if (query.includes('getOrderById')) {
      if (READ_FAIL) return new Response('boom', { status: 500 });
      return new Response(JSON.stringify(ORDERS[id] ? gqlOrder(ORDERS[id]) : { data: { order: null } }), { status: 200 });
    }
    if (query.includes('executeRefund')) { refunds++; return new Response(JSON.stringify({ data: { refundCreate: { refund: { id: 'gid://shopify/Refund/1' }, userErrors: [] } } }), { status: 200 }); }
  }
  if (u.includes('/transactions.json')) { captures++; return new Response(JSON.stringify({ transaction: { id: 99 } }), { status: 200 }); }
  return new Response('{}', { status: 404 });
};
const rows = [];
const DB = { prepare: sql => ({ _b: [], bind(...a) { this._b = a; return this; }, async run() { if (/INSERT INTO logs/.test(sql)) rows.push(this._b); return {}; },
  async first() { if (FIRST_THROW) throw new Error('d1 down'); return FIRST_HIT ? { id: 1 } : null; }, async all() { return { results: [] }; } }) };
const KV = { async get() { return null; }, async delete() {}, async list() { return { keys: [] }; } };
const env = { DB, PRE_REG_KV: KV, WORKER_SECRET: 's', SHOP_DOMAIN: 'x.myshopify.com', CLIENT_ID: 'a', CLIENT_SECRET: 'b' };
const call = async body => (await w.fetch(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer s', 'Content-Type': 'application/json', Origin: 'https://ecommoda-dev.github.io' }, body: JSON.stringify(body) }), env)).json();
const extraOf = i => JSON.parse(rows[i][12]);

// ── جلسة «إضافي فقط»: 3 أوردرات (75 + 75 + 50) لـ Karim ──
const XS3 = [
  { orderId: '101', orderName: '#66177', courier: 'Karim', amount: '75.00' },
  { orderId: '102', orderName: '#66180', courier: 'Karim', amount: '75.00' },
  { orderId: '107', orderName: '#66185', courier: 'Karim', amount: '50.00' },
];
ORDERS['107'] = { name: '#66185', courier: 'Karim' };
const sm3 = (over = {}) => ({
  courier: 'Karim', paymentMethods: { cash: '200.00', instapay: '0.00', wallet: '0.00' },
  extraShipping: XS3, extraShippingTotal: '200.00',
  batchExpected: { orders: 3, payOrders: 3, refundOrders: 0, collect: '0.00', extraShippingTotal: '200.00', net: '-200.00' }, ...over,
});
const send = (orderId, amount, over = {}) => call({ action: 'extraShipping', orderId, orderName: ORDERS[orderId]?.name, employee: 'Fady', batchId: 'xs1', extraAmount: amount, sessionMeta: sm3(), orderMeta: { paymentSplit: { cash: '75.00', instapay: '0.00', wallet: '0.00' } }, ...over });

console.log('══ ① extraShipping: المسار السليم ══');
let d = await send('101', '75.00');
eq('نجح', { success: d.success, status: d.status, es: d.extraShipping }, { success: true, status: 'success', es: true });
eq('صف واحد في D1 · صفر نداء كتابة على شوبيفاي', { rows: rows.length, cap: captures, ref: refunds }, { rows: 1, cap: 0, ref: 0 });
const e0 = extraOf(0);
eq('الصف: payment · قيمة 0 · order_id', { type: rows[0][2], oid: rows[0][4], name: rows[0][5], va: rows[0][10] }, { type: 'payment', oid: '101', name: '#66177', va: 0 });
eq('extra: courierCollect=0 · noCollection · extraShippingOnly', { cc: e0.courierCollect, nc: e0.noCollection, xo: e0.extraShippingOnly, amt: e0.extraShippingAmount }, { cc: 0, nc: true, xo: true, amt: '75.00' });
eq('extra: عقد الخزنة (batchId · courier · result · extraShipping · total · batchExpected)', { b: e0.batchId, c: e0.courier, r: e0.result, n: e0.extraShipping.length, t: e0.extraShippingTotal, be: e0.batchExpected.orders, bn: e0.batchExpected.net }, { b: 'xs1', c: 'Karim', r: 'success', n: 3, t: '200.00', be: 3, bn: '-200.00' });
eq('حصة طرق الدفع على الصف', e0.paymentMethods, { cash: '75.00', instapay: '0.00', wallet: '0.00' });
await send('102', '75.00'); await send('107', '50.00');
eq('3 صفوف للجلسة (صف لكل أوردر)', rows.length, 3);

console.log('══ ② extraShipping: الحراس (صفر كتابة) ══');
const n0 = rows.length;
const blk = async (name, p, re) => { const r = await p; eq(name, { blocked: r.blocked === true, success: r.success, re: re ? re.test(r.error || '') : true }, { blocked: true, success: false, re: true }); };
await blk('مبلغ صفر', send('101', '0'), /أكبر من 0/);
await blk('مبلغ فاضي', send('101', ''), /أكبر من 0/);
await blk('مبلغ سالب', send('101', '-75'), /أكبر من 0/);
await blk('بند في القايمة مبلغه صفر', send('101', '75.00', { sessionMeta: sm3({ extraShipping: [{ ...XS3[0], amount: '0.00' }, XS3[1], XS3[2]], extraShippingTotal: '125.00' }) }), /أكبر من 0/);
await blk('أوردر مش في قايمة الجلسة', send('103', '75.00'), /مش في قايمة/);
await blk('مبلغ ≠ اللي في القايمة', send('101', '80.00'), /≠/);
await blk('الإجمالي ≠ مجموع البنود', send('101', '75.00', { sessionMeta: sm3({ extraShippingTotal: '190.00' }) }), /مختلف عن مجموع/);
await blk('batchExpected.orders غلط', send('101', '75.00', { sessionMeta: sm3({ batchExpected: { orders: 2, collect: '0.00', net: '-200.00' } }) }), /متسقة/);
await blk('batchExpected.collect ≠ 0 (جلسة فيها تحصيل مش «إضافي فقط»)', send('101', '75.00', { sessionMeta: sm3({ batchExpected: { orders: 3, collect: '500.00', net: '300.00' } }) }), /متسقة/);
await blk('batchExpected.net غلط', send('101', '75.00', { sessionMeta: sm3({ batchExpected: { orders: 3, collect: '0.00', net: '-100.00' } }) }), /متسقة/);
await blk('بدون batchId', send('101', '75.00', { batchId: null }), /batchId/);
await blk('بند مكرر في القايمة', send('101', '75.00', { sessionMeta: sm3({ extraShipping: [XS3[0], XS3[0], XS3[1]], extraShippingTotal: '225.00', batchExpected: { orders: 3, collect: '0.00', net: '-225.00' } }) }), /مكرر/);
// مندوب الأوردر ≠ مندوب الجلسة
const smSaif = { ...sm3(), extraShipping: [{ orderId: '103', orderName: '#66190', courier: 'Saif', amount: '75.00' }], extraShippingTotal: '75.00', batchExpected: { orders: 1, collect: '0.00', net: '-75.00' } };
await blk('مندوب الأوردر (Saif) ≠ مندوب الجلسة (Karim)', send('103', '75.00', { sessionMeta: smSaif }), /غير مندوب الجلسة/);
const smNo = { ...sm3(), extraShipping: [{ orderId: '104', orderName: '#66230', courier: '', amount: '75.00' }], extraShippingTotal: '75.00', batchExpected: { orders: 1, collect: '0.00', net: '-75.00' } };
await blk('أوردر بلا مندوب', send('104', '75.00', { sessionMeta: smNo }), /بلا مندوب/);
eq('ولا صف اتكتب في أي حالة منع', rows.length, n0);
eq('ولا حاجة اتكتبت على شوبيفاي', { cap: captures, ref: refunds }, { cap: 0, ref: 0 });

console.log('══ ③ أمان الإعادة وفشل القراءة ══');
FIRST_HIT = true;
d = await send('101', '75.00');
eq('إعادة نفس الأوردر/الجلسة ← already بلا كتابة', { success: d.success, already: d.already === true, rows: rows.length }, { success: true, already: true, rows: n0 });
FIRST_HIT = false; FIRST_THROW = true;
d = await send('101', '75.00');
eq('D1 وقعت وقت التحقق من التكرار ← مفيش كتابة', { success: d.success, rows: rows.length }, { success: false, rows: n0 });
FIRST_THROW = false; READ_FAIL = true;
d = await send('101', '75.00');
eq('قراءة شوبيفاي فشلت ← وقف نضيف', { success: d.success, rows: rows.length }, { success: false, rows: n0 });
READ_FAIL = false;
d = await send('999', '75.00', { sessionMeta: sm3({ extraShipping: [...XS3, { orderId: '999', orderName: '#999', courier: 'Karim', amount: '75.00' }].slice(1), extraShippingTotal: '200.00' }) });
eq('أوردر مش موجود على شوبيفاي', d.success, false);

console.log('══ ④ حارس pay / refund على مبلغ الشحن الإضافي ══');
const baseXs = [{ orderId: '110', orderName: '#66300', courier: 'Karim', amount: '75.00' }];
const paySm = (xs, total) => ({ courier: 'Karim', paymentMethods: { cash: '1175.00' }, extraShipping: xs, extraShippingTotal: total });
const payReq = (xs, total, o = {}) => call({ action: 'pay', orderId: '105', amount: '1250.00', employee: 'Fady', orderName: '#66201', batchId: 'p1', sessionMeta: paySm(xs, total), orderMeta: { courierCollect: 1250 }, ...o });
const r0 = rows.length, c0 = captures;
d = await payReq([{ ...baseXs[0], amount: '' }], '0.00');
eq('pay: بند شحن إضافي مبلغه فاضي ← blocked بلا تحصيل ولا صف', { blocked: d.blocked, cap: captures - c0, rows: rows.length - r0 }, { blocked: true, cap: 0, rows: 0 });
d = await payReq([{ ...baseXs[0], amount: '0' }], '0.00');
eq('pay: مبلغ صفر ← blocked', d.blocked, true);
d = await payReq(baseXs, '90.00');
eq('pay: الإجمالي ≠ مجموع البنود ← blocked', d.blocked, true);
d = await payReq([{ orderId: '105', orderName: '#66201', courier: 'Karim', amount: '75.00' }], '75.00');
eq('pay: نفس الأوردر تحصيل وشحن إضافي ← blocked', { blocked: d.blocked, re: /مع بعض/.test(d.error || '') }, { blocked: true, re: true });
eq('ولا تحصيل على شوبيفاي في كل الحالات دي', captures - c0, 0);
d = await payReq(baseXs, '75.00');
eq('pay: شحن إضافي سليم ← يعدّي ويتحصّل (القديم ما اتكسرش)', { success: d.success, cap: captures - c0 }, { success: true, cap: 1 });
eq('الصف فيه extraShipping زي ما اتبعت', extraOf(rows.length - 1).extraShipping.length, 1);
d = await payReq([], '0.00', { batchId: 'p2' });
eq('pay: قايمة فاضية + 0.00 ← عادي', d.success, true);
d = await call({ action: 'pay', orderId: '105', amount: '1250.00', employee: 'Fady', batchId: 'p3', sessionMeta: { courier: 'Karim' }, orderMeta: { courierCollect: 1250 } });
eq('pay: بلا extraShipping خالص (صفحة قديمة) ← عادي', d.success, true);
const rf0 = rows.length;
d = await call({ action: 'refund', orderId: '105', refundAmount: '100', employee: 'Fady', batchId: 'r1', sessionMeta: paySm([{ ...baseXs[0], amount: '0' }], '0.00'), orderMeta: { courierCollect: -100 }, saleTransactions: [{ id: 'gid://shopify/OrderTransaction/50', amount: 100 }] });
eq('refund: مبلغ شحن إضافي صفر ← blocked بلا استرداد ولا صف', { blocked: d.blocked, ref: refunds, rows: rows.length - rf0 }, { blocked: true, ref: 0, rows: 0 });

console.log('══ ⑤ الخزنة: نفس منطق buildSession على صفوف الجلسة ══');
// نسخة من منطق Treasury-Ledger.buildSession (قراءة الصفوف + الشحن الإضافي + batchExpected) — اللي بيتحقق: الجلسة صالحة وكاملة والمتوقع −200
const toP = v => (v === null || v === undefined || v === '') ? null : Math.round(parseFloat(v) * 100);
function treasurySession(logRows) {
  const items = [], problems = [];
  const parsed = logRows.map(r => ({ order_id: r[4], order_name: r[5], type: r[2], x: JSON.parse(r[12]) }));
  for (const r of parsed) {
    if (r.x.result !== 'success') problems.push('result');
    const p = toP(r.x.courierCollect);
    if (p === null) { problems.push('cc'); continue; }
    if (!r.order_id || !r.order_name) { problems.push('order'); continue; }
    items.push(p);
  }
  const xsRaw = parsed.map(r => r.x.extraShipping).find(Array.isArray);
  let xsSum = 0;
  for (const x of (xsRaw || [])) { const p = toP(x.amount); if (p === null || p <= 0 || !x.orderId || !x.orderName) problems.push('xs'); else xsSum += p; }
  if (toP(parsed[0].x.extraShippingTotal) !== xsSum) problems.push('xsTotal');
  const rowsSum = items.reduce((s, v) => s + v, 0), expected = rowsSum - xsSum;
  const be = parsed[0].x.batchExpected;
  const incomplete = logRows.length !== Number(be.orders) || rowsSum !== toP(be.collect);
  if (!incomplete && toP(be.net) !== expected) problems.push('net');
  return { valid: problems.length === 0, incomplete, expected, problems, rows: logRows.length, batchIds: new Set(parsed.map(r => r.x.batchId)).size };
}
const sessRows = rows.slice(0, 3);
eq('الخزنة: الجلسة صالحة · كاملة · المتوقع −200 · batchId واحد', treasurySession(sessRows), { valid: true, incomplete: false, expected: -20000, problems: [], rows: 3, batchIds: 1 });
eq('لو الصف الثالث ما اتكتبش ← الخزنة تعلّم الجلسة ناقصة', treasurySession(sessRows.slice(0, 2)).incomplete, true);

console.log(`\n${ok} ✓ · ${bad} ✗`);
process.exit(bad ? 1 : 0);
