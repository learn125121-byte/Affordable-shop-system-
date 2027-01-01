// ---------- New sale ----------
Object.assign(T, {
  customer:['Customer name','Gahak ka naam','گاہک کا نام'], whatsapp:['WhatsApp','WhatsApp','واٹس ایپ'],
  product:['Product','Product','چیز'], add:['Add to bill','Bill mein dalein','بل میں شامل کریں'],
  discount:['Discount','Riayat','رعایت'], paid:['Paid (empty = full)','Ada kiya (khali = poora)','ادا شدہ (خالی = پوری)'],
  method:['Payment method','Payment ka tareeqa','ادائیگی کا طریقہ'], total:['Total','Total','کل رقم'],
  due:['Balance','Baqaya','بقایا'], saveSale:['Save sale','Sale save karein','فروخت محفوظ کریں'],
  remove:['Remove','Hatayein','ہٹائیں'], saved:['Sale saved','Sale save ho gayi','فروخت محفوظ ہو گئی']
});

let cart = [], reqId = crypto.randomUUID();
const salePage = el('section', null, 'box');
salePage.hidden = true;
$('soon').before(salePage);

const sName = el('input'), sPhone = el('input'), sProd = el('select'), sQty = el('input'),
  sDisc = el('input'), sPaid = el('input'), sMethod = el('select');
[sQty, sDisc, sPaid].forEach(i => { i.type = 'number'; i.min = '0'; i.step = 'any'; });
sQty.value = '1';
['cash','bank','easypaisa','jazzcash'].forEach(m => sMethod.append(new Option(m, m)));

const addBtn = button('', addItem), saveSaleBtn = button('', saveSale);
addBtn.style.alignSelf = 'end';
saveSaleBtn.className = 'btn primary';
const top1 = el('div', null, 'actions'), top2 = el('div', null, 'actions'), bottom = el('div', null, 'actions');
const cartBox = el('div'), totals = el('h2'), saleMsg = el('p');
top1.append(field('customer', sName), field('whatsapp', sPhone));
top2.append(field('product', sProd), field('quantity', sQty), addBtn);
bottom.append(field('discount', sDisc), field('paid', sPaid), field('method', sMethod));
salePage.append(top1, top2, cartBox, bottom, totals, saveSaleBtn, saleMsg);

const round2 = n => Math.round(n * 100) / 100;

function amounts() {
  const sub = round2(cart.reduce((a, c) => a + round2(c.qty * c.p.selling_price), 0));
  const total = round2(sub - Number(sDisc.value || 0));
  const paid = sPaid.value === '' ? total : Number(sPaid.value);
  return { total, paid, due: round2(total - paid) };
}

function drawTotals() {
  const a = amounts();
  totals.textContent = t('total') + ': ' + money(a.total) + ' | ' + t('due') + ': ' + money(a.due);
}

function drawCart() {
  table(cartBox, cart.map(c => ({
    name: c.p.product_name, price: money(c.p.selling_price), quantity: c.qty,
    amount: round2(c.qty * c.p.selling_price)
  })), ['name', 'price', 'quantity', 'amount']);
  cartBox.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const td = el('td');
    td.append(button(t('remove'), () => { cart.splice(n - 1, 1); drawCart(); }));
    tr.append(td);
  });
  drawTotals();
}

function fillProducts() {
  const old = sProd.value;
  sProd.replaceChildren(...(products?.products || []).map(p =>
    new Option(`${p.product_name} (${p.stock_quantity})`, p.id)));
  if (old) sProd.value = old;
}

function addItem() {
  const p = products?.products.find(x => String(x.id) === sProd.value);
  const qty = Number(sQty.value);
  if (!p || !(qty > 0)) return;
  const line = cart.find(c => c.p.id === p.id);
  if (line) line.qty = round2(line.qty + qty);
  else cart.push({ p, qty });
  sQty.value = '1';
  saleMsg.textContent = '';
  drawCart();
}

async function loadSale() {
  if (!url || !key) return saleMsg.textContent = t('setup');
  try {
    products = await api('/products');
    fillProducts();
  } catch (err) {
    console.error(err);
    saleMsg.textContent = t('error');
  }
}

async function saveSale() {
  if (!cart.length) return;
  const a = amounts();
  saveSaleBtn.disabled = true;
  saleMsg.textContent = t('loading');
  try {
    const r = await api('/sales-create', {
      request_id: reqId, customer_name: sName.value.trim(), whatsapp: sPhone.value.trim(),
      discount: sDisc.value || '0', paid: String(a.paid), method: sMethod.value,
      items: cart.map(c => ({ product_id: String(c.p.id), quantity: String(c.qty) }))
    });
    if (!r.ok) return saleMsg.textContent = r.error;
    cart = [];
    reqId = crypto.randomUUID();
    sName.value = sPhone.value = sDisc.value = sPaid.value = '';
    drawCart();
    saleMsg.textContent = `✅ ${t('saved')}: ${r.invoice}`;
    await loadSale();
  } catch (err) {
    console.error(err);
    saleMsg.textContent = t('error');
  } finally {
    saveSaleBtn.disabled = false;
  }
}

sDisc.oninput = sPaid.oninput = drawTotals;

const saleRender = render;
render = function () {
  saleRender();
  const on = page === 'sales';
  salePage.hidden = !on;
  if (!on) return;
  $('soon').hidden = true;
  addBtn.textContent = t('add');
  saveSaleBtn.textContent = t('saveSale');
  salePage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  drawCart();
};

const saleGo = go;
go = function (p) {
  saleGo(p);
  if (p === 'sales') loadSale();
};
// ---------- Discount in % ----------
T.discount = ['Discount %', 'Riayat %', 'رعایت %'];

function amounts() {
  const sub = round2(cart.reduce((a, c) => a + round2(c.qty * c.p.selling_price), 0));
  const disc = round2(sub * Number(sDisc.value || 0) / 100);
  const total = round2(sub - disc);
  const paid = sPaid.value === '' ? total : Number(sPaid.value);
  return { disc, total, paid, due: round2(total - paid) };
}

function drawTotals() {
  const a = amounts();
  totals.textContent = t('discount') + ': ' + money(a.disc) + ' | ' +
    t('total') + ': ' + money(a.total) + ' | ' + t('due') + ': ' + money(a.due);
}

const rawApi = api;
api = (path, body) => {
  if (path === '/sales-create') body.discount = String(amounts().disc);
  return rawApi(path, body);
};
// ---------- Sales history / cancel ----------
Object.assign(T, {
  salesHistory:['Sales history','Sales ka record','فروخت کا ریکارڈ'],
  status:['Status','Status','حالت'],
  confirmed:['Confirmed','Confirmed','تصدیق شدہ'], cancelled:['Cancelled','Cancel ho gayi','منسوخ شدہ'],
  cancelSale:['Cancel sale','Sale cancel karein','فروخت منسوخ کریں'],
  confirmCancel:['Cancel this sale?','Ye sale cancel karni hai?','کیا یہ فروخت منسوخ کریں؟']
});

let salesList = null, listErr = '', historyOpen = false;
const historyBox = el('section', null, 'box');
const historyHead = el('h2'), historyMsg = el('p'), historyTable = el('div');
historyBox.append(historyHead, historyMsg, historyTable);
historyBox.hidden = true;
$('soon').before(historyBox);

const historyBtn = button('', () => {
  historyOpen = !historyOpen;
  render();
  if (historyOpen) loadSales();
});
salePage.prepend(historyBtn);

async function loadSales() {
  if (!url || !key) return;
  try {
    salesList = (await api('/sales-list')).sales;
    listErr = '';
  } catch (err) {
    console.error(err);
    listErr = 'error';
  }
  render();
}

async function cancelSale(s, btn) {
  if (!confirm(t('confirmCancel') + '\n' + s.invoice)) return;
  btn.disabled = true;
  try {
    const r = await api('/sales-cancel', { sale_id: String(s.id) });
    if (!r.ok) { historyMsg.textContent = r.error; btn.disabled = false; return; }
    await loadSale();
    await loadSales();
  } catch (err) {
    console.error(err);
    historyMsg.textContent = t('error');
    btn.disabled = false;
  }
}

const historyRender = render;
render = function () {
  historyRender();
  historyBtn.textContent = t('salesHistory');
  historyBox.hidden = page !== 'sales' || !historyOpen;
  if (historyBox.hidden) return;
  historyHead.textContent = t('salesHistory');
  historyMsg.textContent = listErr ? t(listErr) : '';
  if (!salesList) return historyTable.replaceChildren(el('p', listErr ? '' : t('loading'), 'empty'));

    T.items = ['Products', 'Products', 'اشیاء'];
  table(historyTable, salesList.map(s => ({
    date: s.date, ref: s.invoice, customer: s.customer, items: s.items,
    total: money(s.total), due: s.status === 'cancelled' ? '—' : money(s.due),
    status: t(s.status === 'cancelled' ? 'cancelled' : 'confirmed')
  })), ['date', 'ref', 'customer', 'items', 'total', 'due', 'status']);

  historyTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const s = salesList[n - 1];
    const td = el('td');
    if (s.status === 'confirmed') {
      const b = button(t('cancelSale'), () => cancelSale(s, b));
      td.append(b);
    }
    tr.append(td);
  });
};
// ---------- Edit sale popup ----------
const dlg = el('dialog', null, 'box');
dlg.style.cssText = 'margin:auto;width:min(720px,95vw);max-height:90vh;overflow:auto;background:var(--card);color:var(--ink)';
document.body.append(dlg);

async function openSale(id) {
  try {
    const d = await api('/sales-manage', { action: 'get', sale_id: String(id) });
    if (!d.ok) return alert(d.error);
    if (!products) products = await api('/products');
    drawEditor(id, d);
    dlg.showModal();
  } catch (err) { console.error(err); alert(t('error')); }
}

function input(value, num) {
  const i = el('input');
  if (num) { i.type = 'number'; i.min = '0'; i.step = 'any'; }
  i.value = value ?? '';
  return i;
}

function drawEditor(id, d) {
  const editable = d.status === 'confirmed';
  let lines = d.items.map(x => ({ ...x }));
  const name = input(d.customer), phone = input(d.whatsapp),
    disc = input(Number(d.subtotal) ? Math.round(d.discount / d.subtotal * 1000000) / 10000 : 0, true),
    paid = input(d.paid, true), method = el('select'), prod = el('select'),
    box = el('div'), totals = el('h2'), msg = el('p');
  ['cash','bank','easypaisa','jazzcash'].forEach(m => method.append(new Option(m, m)));
  method.value = d.method || 'cash';
  products.products.forEach(p => prod.append(new Option(`${p.product_name} (${p.stock_quantity})`, p.id)));

  const calc = () => {
    const sub = round2(lines.reduce((a, l) => a + round2(l.quantity * l.price), 0));
    const off = round2(sub * Number(disc.value || 0) / 100);
    const total = round2(sub - off);
    const got = paid.value === '' ? total : Number(paid.value);
    totals.textContent = t('discount') + ': ' + money(off) + ' | ' + t('total') + ': ' + money(total) +
      ' | ' + t('due') + ': ' + money(round2(total - got));
    return { off, got };
  };

  const draw = () => {
    box.replaceChildren(...lines.map((l, n) => {
      const row = el('div', null, 'actions');
      const q = input(l.quantity, true), pr = input(l.price, true);
      q.oninput = () => { l.quantity = Number(q.value); calc(); };
      pr.oninput = () => { l.price = Number(pr.value); calc(); };
      const rm = button(t('remove'), () => { lines.splice(n, 1); draw(); });
      rm.style.alignSelf = 'end';
      row.append(el('b', l.name), field('quantity', q), field('price', pr), rm);
      return row;
    }));
    box.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    calc();
  };

  const addRow = el('div', null, 'actions');
  addRow.append(prod, button(t('add'), () => {
    const p = products.products.find(x => String(x.id) === prod.value);
    if (!p) return;
    const line = lines.find(l => String(l.product_id) === String(p.id));
    if (line) line.quantity = Number(line.quantity) + 1;
    else lines.push({ product_id: p.id, name: p.product_name, quantity: 1, price: p.selling_price });
    draw();
  }));

  const send = async (body, btn) => {
    btn.disabled = true;
    try {
      const r = await api('/sales-manage', { sale_id: String(id), ...body });
      if (!r.ok) return msg.textContent = r.error;
      dlg.close();
      await loadSale();
      await loadSales();
    } catch (err) { console.error(err); msg.textContent = t('error'); }
    finally { btn.disabled = false; }
  };

  const save = button(t('saveEdit'), () => {
    const a = calc();
    send({ action: 'update', customer_name: name.value.trim(), whatsapp: phone.value.trim(),
      discount: String(a.off), paid: String(a.got), method: method.value,
      items: lines.map(l => ({ product_id: String(l.product_id), quantity: String(l.quantity), price: String(l.price) })) }, save);
  });
  save.className = 'btn primary';
  const del = button({ en: 'Delete', rm: 'Delete karein', ur: 'حذف کریں' }[lang], () => {
    if (confirm(del.textContent + ' ' + d.invoice + '?')) send({ action: 'delete' }, del);
  });
  del.style.color = 'var(--bad)';

  const top = el('div', null, 'actions'), pay = el('div', null, 'actions'), foot = el('div', null, 'actions');
  top.append(field('customer', name), field('whatsapp', phone));
  pay.append(field('discount', disc), field('paid', paid), field('method', method));
  foot.append(save, del, button(t('close'), () => dlg.close()));
  disc.oninput = paid.oninput = calc;
  dlg.replaceChildren(el('h2', d.invoice), top, box, addRow, pay, totals, msg, foot);
  dlg.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  draw();
  if (!editable) {
    dlg.querySelectorAll('input,select,button').forEach(e => e.disabled = true);
    [del, foot.lastChild].forEach(e => e.disabled = false);
  }
}

const editRender = render;
render = function () {
  editRender();
  if (historyBox.hidden || !salesList) return;
  historyTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n > 0) tr.lastChild.append(' ', button(t('edit'), () => openSale(salesList[n - 1].id)));
  });
};
// ---------- Edit popup design ----------
dlg.style.cssText = '';
dlg.className = 'editor';
document.head.append(el('style', `
.editor{margin:auto;width:min(680px,94vw);max-height:90vh;overflow:auto;padding:0;border:0;border-radius:12px;background:var(--card);color:var(--ink);box-shadow:0 20px 60px #0006}
.editor::backdrop{background:#0b1f18a6}
.editor>h2:first-child{position:sticky;top:0;z-index:1;margin:0;padding:14px 20px;background:var(--brand);color:#fff;border-bottom:3px solid var(--mark)}
.editor .actions{margin:0;padding:0 20px;gap:12px}
.editor input,.editor select{width:100%;min-width:0}
.editor>div:nth-child(2),.editor>div:nth-child(5){display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));padding-block:16px}
.editor>div:nth-child(3){margin:0 20px;border:1px solid var(--line);border-radius:8px}
.editor>div:nth-child(3) .actions{display:grid;grid-template-columns:1fr 90px 110px auto;align-items:end;padding:10px 12px;border-bottom:1px solid var(--line)}
.editor>div:nth-child(3) .actions:last-child{border-bottom:0}
.editor>div:nth-child(3) b{align-self:center;overflow-wrap:anywhere}
.editor>div:nth-child(4){display:grid;grid-template-columns:1fr auto;padding-block:12px}
.editor>div:nth-child(5){border-top:1px solid var(--line)}
.editor>h2:nth-child(6){margin:0 20px;padding:12px 14px;background:var(--bg);border-inline-start:4px solid var(--mark);border-radius:6px}
.editor>p{padding:8px 20px 0;color:var(--bad)}
.editor>div:last-child{position:sticky;bottom:0;padding-block:14px;background:var(--card);border-top:1px solid var(--line)}
.editor>div:last-child button:nth-child(2){margin-inline-start:auto;order:3;border-color:var(--bad)}
.editor button:disabled,.editor input:disabled,.editor select:disabled{opacity:.5;cursor:default}
@media(max-width:560px){
.editor>div:nth-child(3) .actions{grid-template-columns:1fr 1fr}
.editor>div:nth-child(3) b{grid-column:1/-1}
}
`));
// ---------- Deleted invoices ----------
T.items = ['Products', 'Products', 'اشیاء'];
T.deletedSales = ['Deleted invoices', 'Delete hui invoices', 'حذف شدہ انوائسز'];

let deletedList = null, deletedOpen = false;
const deletedBox = el('section', null, 'box');
const deletedHead = el('h2'), deletedTable = el('div');
deletedBox.append(deletedHead, deletedTable);
deletedBox.hidden = true;
$('soon').before(deletedBox);

const deletedBtn = button('', () => {
  deletedOpen = !deletedOpen;
  render();
  if (deletedOpen) loadSales();
});
deletedBtn.style.marginInlineStart = '8px';
historyBtn.after(deletedBtn);

loadSales = async function () {
  if (!url || !key) return;
  try {
    const r = await api('/sales-list');
    salesList = r.sales;
    deletedList = r.deleted;
    listErr = '';
  } catch (err) {
    console.error(err);
    listErr = 'error';
  }
  render();
};

const deletedRender = render;
render = function () {
  deletedRender();
  deletedBtn.textContent = t('deletedSales');
  deletedBox.hidden = page !== 'sales' || !deletedOpen;
  if (deletedBox.hidden) return;
  deletedHead.textContent = t('deletedSales');
  if (!deletedList) return deletedTable.replaceChildren(el('p', t(listErr || 'loading'), 'empty'));
  table(deletedTable, deletedList.map(s => ({
    date: s.date, ref: s.invoice, customer: s.customer, items: s.items, total: money(s.total)
  })), ['date', 'ref', 'customer', 'items', 'total']);
};
// ---------- Invoice PDF ----------
const SHOP = { name: 'SmartShop', address: 'Dukaan ka pata', phone: '03XX-XXXXXXX' };
T.invoice = ['Invoice', 'Invoice', 'انوائس'];
T.paidAmt = ['Paid', 'Ada kiya', 'ادا شدہ'];
T.subtotal = ['Subtotal', 'Subtotal', 'ذیلی رقم'];
T.thanks = ['Thank you for your business!', 'Khareedari ka shukriya!', 'خریداری کا شکریہ!'];

const inv = el('div');
inv.id = 'inv';
document.body.append(inv);
document.head.append(el('style', `
#inv{display:none}
@media print{
@page{margin:14mm}
body{display:block;background:#fff;color:#000;min-height:0}
body>*{display:none!important}
body>#inv{display:block!important}
#inv h1{color:var(--brand);font-size:1.6rem}
#inv .top{display:flex;justify-content:space-between;gap:16px;border-bottom:3px solid var(--brand);padding-bottom:10px;margin-bottom:14px}
#inv .top div:last-child{text-align:end}
#inv table{margin:14px 0}
#inv .sum{width:260px;margin-inline-start:auto}
#inv .sum p{display:flex;justify-content:space-between;padding:3px 0}
#inv .sum p.big{border-top:2px solid #000;font-weight:600;font-size:1.15rem}
#inv .end{text-align:center;margin-top:30px}
}`));

function block(cls, ...lines) {
  const d = el('div', null, cls);
  d.append(...lines);
  return d;
}

async function printInvoice(s) {
  try {
    const d = await api('/sales-manage', { action: 'get', sale_id: String(s.id) });
    if (!d.ok) return alert(d.error);

    const tableBox = el('div');
    table(tableBox, d.items.map(i => ({
      name: i.name, quantity: i.quantity, price: money(i.price),
      amount: round2(i.quantity * i.price)
    })), ['name', 'quantity', 'price', 'amount']);

    const total = round2(d.subtotal - d.discount);
    const row = (label, value, cls) => {
      const p = el('p', null, cls);
      p.append(el('span', t(label)), el('b', money(value)));
      return p;
    };

    inv.replaceChildren(
      block('top',
        block('', el('h1', SHOP.name), el('p', SHOP.address), el('p', SHOP.phone)),
        block('', el('h2', t('invoice') + ' ' + d.invoice), el('p', s.date),
          el('p', d.status === 'cancelled' ? t('cancelled') : ''))),
      el('p', t('customer') + ': ' + (d.customer || 'Walk-in')),
      el('p', d.whatsapp || ''),
      tableBox,
      block('sum',
        row('subtotal', d.subtotal), row('discount', d.discount), row('total', total, 'big'),
        row('paidAmt', d.paid), row('due', round2(total - d.paid))),
      el('p', t('method') + ': ' + (d.method || 'cash')),
      el('p', t('thanks'), 'end'));

    const oldTitle = document.title;
    document.title = d.invoice;   // PDF ka file name
    window.onafterprint = () => document.title = oldTitle;
    window.print();
  } catch (err) {
    console.error(err);
    alert(t('error'));
  }
}

const invoiceRender = render;
render = function () {
  invoiceRender();
  if (historyBox.hidden || !salesList) return;
  historyTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n > 0) tr.lastChild.append(' ', button(t('invoice'), () => printInvoice(salesList[n - 1])));
  });
};
// ---------- Invoice: discount % aur page fit ----------
const pageStyle = el('style');
document.head.append(pageStyle);
const realPrint = window.print.bind(window);

window.print = () => {
  // Discount row: 25% (Rs 405)
  const rows = inv.querySelectorAll('.sum p');
  if (rows.length > 1) {
  const num = p => Number(p.lastChild.textContent.replace(/[^\d.]/g, ''));
  const sub = num(rows[0]), off = num(rows[1]);
  rows[1].firstChild.textContent = t('discount').replace(' %', '');
  rows[1].lastChild.textContent = (sub ? round2(off / sub * 100) : 0) + '% (' + money(off) + ')';
  }

  // Invoice ki height naap kar page usi size ka banao
  const rule = [...document.querySelectorAll('style')]
    .find(s => s.textContent.includes('#inv{display:none}'))
    .sheet.cssRules[1];
  inv.style.width = '483px';
  rule.media.mediaText = 'all';
  const height = Math.max(inv.scrollHeight + 90, 560);
  rule.media.mediaText = 'print';
  inv.style.width = '';
  pageStyle.textContent = `@media print{@page{size:559px ${height}px;margin:10mm}}`;

  realPrint();
};
