// ---------- Suppliers ----------
T.supplier = ['Supplier name', 'Supplier ka naam', 'سپلائر کا نام'];
T.addSupplier = ['Add supplier', 'Supplier add karein', 'سپلائر شامل کریں'];

let supList = null, supEdit = null, supErr = '';
const supPage = el('section', null, 'box');
supPage.hidden = true;
$('soon').before(supPage);

const supName = el('input'), supPhone = el('input'), supMsg = el('p'), supTable = el('div');
const supForm = el('div', null, 'actions');
const supSave = button('', saveSupplier), supCancel = button('', () => fillSup(null));
supSave.className = 'btn primary';
supSave.style.alignSelf = supCancel.style.alignSelf = 'end';
supForm.append(field('supplier', supName), field('whatsapp', supPhone), supSave, supCancel);
supPage.append(supForm, supMsg, supTable);

function fillSup(s) {
  supEdit = s ? s.id : null;
  supName.value = s?.name || '';
  supPhone.value = s?.whatsapp || '';
  supMsg.textContent = '';
  render();
}

async function loadSuppliers() {
  supErr = (!url || !key) ? 'setup' : '';
  if (!supErr) try {
    supList = (await api('/suppliers')).suppliers;
  } catch (err) {
    console.error(err);
    supErr = 'error';
  }
  render();
}

async function saveSupplier() {
  supSave.disabled = true;
  try {
    const r = await api('/suppliers-save', {
      id: supEdit ? String(supEdit) : '', name: supName.value.trim(), whatsapp: supPhone.value.trim()
    });
    if (!r.ok) return supMsg.textContent = r.error;
    fillSup(null);
    await loadSuppliers();
  } catch (err) {
    console.error(err);
    supMsg.textContent = t('error');
  } finally {
    supSave.disabled = false;
  }
}

const supRender = render;
render = function () {
  supRender();
  supPage.hidden = page !== 'suppliers';
  if (supPage.hidden) return;
  $('soon').hidden = true;
  supSave.textContent = t(supEdit ? 'saveEdit' : 'addSupplier');
  supCancel.textContent = t('cancel');
  supCancel.hidden = !supEdit;
  supPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  if (supErr) return supTable.replaceChildren(el('p', t(supErr), 'empty'));
  if (!supList) return supTable.replaceChildren(el('p', t('loading'), 'empty'));

  table(supTable, supList.map(s => ({
    supplier: s.name, whatsapp: s.whatsapp, due: money(s.balance)
  })), ['supplier', 'whatsapp', 'due']);

  supTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const td = el('td');
    td.append(button(t('edit'), () => fillSup(supList[n - 1])));
    tr.append(td);
  });
};

const supGo = go;
go = function (p) {
  supGo(p);
  if (p === 'suppliers') loadSuppliers();
};
// ---------- Delete supplier ----------
T.del = ['Delete', 'Delete karein', 'حذف کریں'];

async function deleteSupplier(s) {
  if (!confirm(t('del') + ': ' + s.name + '?')) return;
  try {
    const r = await api('/suppliers-save', { action: 'delete', id: String(s.id) });
    if (!r.ok) return supMsg.textContent = r.error;
    if (supEdit === s.id) fillSup(null);
    supMsg.textContent = '';
    await loadSuppliers();
  } catch (err) {
    console.error(err);
    supMsg.textContent = t('error');
  }
}

const supDelRender = render;
render = function () {
  supDelRender();
  if (supPage.hidden || supErr || !supList) return;
  supTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const b = button(t('del'), () => deleteSupplier(supList[n - 1]));
    b.style.color = 'var(--bad)';
    tr.lastChild.append(' ', b);
  });
};
// ---------- New purchase ----------
T.savePurchase = ['Save purchase', 'Khareedari save karein', 'خریداری محفوظ کریں'];

let purCart = [], purItems = [], purReq = crypto.randomUUID();
const purPage = el('section', null, 'box');
purPage.hidden = true;
$('soon').before(purPage);

const purSup = el('select'), purProd = el('select'), purQty = el('input'), purCost = el('input'),
  purPaid = el('input'), purMethod = el('select');
[purQty, purCost, purPaid].forEach(i => { i.type = 'number'; i.min = '0'; i.step = 'any'; });
purQty.value = '1';
['cash','bank','easypaisa','jazzcash'].forEach(m => purMethod.append(new Option(m, m)));

const purTop = el('div', null, 'actions'), purAddRow = el('div', null, 'actions'), purPay = el('div', null, 'actions');
const purBox = el('div'), purTotals = el('h2'), purMsg = el('p');
const purAdd = button('', () => {
  const p = purItems.find(x => String(x.id) === purProd.value);
  const qty = Number(purQty.value), cost = Number(purCost.value);
  if (!p || !(qty > 0) || purCost.value === '' || cost < 0) return;
  const line = purCart.find(c => c.p.id === p.id);
  if (line) { line.qty = round2(line.qty + qty); line.cost = cost; }
  else purCart.push({ p, qty, cost });
  purQty.value = '1';
  purMsg.textContent = '';
  drawPur();
});
purAdd.style.alignSelf = 'end';
const purSave = button('', savePurchase);
purSave.className = 'btn primary';
purTop.append(field('supplier', purSup));
purAddRow.append(field('product', purProd), field('quantity', purQty), field('cost', purCost), purAdd);
purPay.append(field('paid', purPaid), field('method', purMethod));
purPage.append(purTop, purAddRow, purBox, purPay, purTotals, purSave, purMsg);

const purTotal = () => round2(purCart.reduce((a, c) => a + round2(c.qty * c.cost), 0));

function drawPurTotals() {
  const total = purTotal(), paid = purPaid.value === '' ? total : Number(purPaid.value);
  purTotals.textContent = t('total') + ': ' + money(total) + ' | ' + t('due') + ': ' + money(round2(total - paid));
}

function drawPur() {
  table(purBox, purCart.map(c => ({
    name: c.p.product_name, cost: money(c.cost), quantity: c.qty, amount: round2(c.qty * c.cost)
  })), ['name', 'cost', 'quantity', 'amount']);
  purBox.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const td = el('td');
    td.append(button(t('remove'), () => { purCart.splice(n - 1, 1); drawPur(); }));
    tr.append(td);
  });
  drawPurTotals();
}

const fillCost = () => purCost.value = purItems.find(x => String(x.id) === purProd.value)?.purchase_price ?? '';
purProd.onchange = fillCost;
purPaid.oninput = drawPurTotals;

async function loadPurchase() {
  if (!url || !key) return purMsg.textContent = t('setup');
  try {
    const [s, p] = await Promise.all([api('/suppliers'), api('/products')]);
    const oldSup = purSup.value, oldProd = purProd.value;
    purItems = p.products;
    purSup.replaceChildren(new Option('—', ''), ...s.suppliers.map(x => new Option(x.name, x.id)));
    purProd.replaceChildren(...purItems.map(x => new Option(`${x.product_name} (${x.stock_quantity})`, x.id)));
    purSup.value = oldSup;
    if (oldProd) purProd.value = oldProd;
    fillCost();
  } catch (err) {
    console.error(err);
    purMsg.textContent = t('error');
  }
}

async function savePurchase() {
  if (!purCart.length) return;
  purSave.disabled = true;
  purMsg.textContent = t('loading');
  try {
    const r = await api('/purchases-create', {
      request_id: purReq, supplier_id: purSup.value || '0', method: purMethod.value,
      paid: purPaid.value === '' ? String(purTotal()) : purPaid.value,
      items: purCart.map(c => ({ product_id: String(c.p.id), quantity: String(c.qty), cost: String(c.cost) }))
    });
    if (!r.ok) return purMsg.textContent = r.error;
    purCart = [];
    purReq = crypto.randomUUID();
    purPaid.value = '';
    drawPur();
    purMsg.textContent = '✅ ' + r.number;
    await loadPurchase();
  } catch (err) {
    console.error(err);
    purMsg.textContent = t('error');
  } finally {
    purSave.disabled = false;
  }
}

const purRender = render;
render = function () {
  purRender();
  purPage.hidden = page !== 'purchases';
  if (purPage.hidden) return;
  $('soon').hidden = true;
  purAdd.textContent = t('add');
  purSave.textContent = t('savePurchase');
  purPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  drawPur();
};

const purGo = go;
go = function (p) {
  purGo(p);
  if (p === 'purchases') loadPurchase();
};
// ---------- New supplier from purchase ----------
T.newSup = ['+ New supplier', '+ Naya supplier', '+ نیا سپلائر'];

const supDlg = el('dialog', null, 'box');
supDlg.style.cssText = 'margin:auto;width:min(380px,92vw);background:var(--card);color:var(--ink);border-radius:10px';
const nsName = el('input'), nsPhone = el('input'), nsMsg = el('p'), nsBtns = el('div', null, 'actions');
const nsSave = button('', createSupplier), nsCancel = button('', () => supDlg.close());
nsSave.className = 'btn primary';
nsBtns.append(nsSave, nsCancel);
supDlg.append(field('supplier', nsName), field('whatsapp', nsPhone), nsMsg, nsBtns);
document.body.append(supDlg);

purSup.onchange = () => {
  if (purSup.value !== 'new') return;
  purSup.value = '';
  nsName.value = nsPhone.value = nsMsg.textContent = '';
  nsSave.textContent = t('addSupplier');
  nsCancel.textContent = t('cancel');
  supDlg.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  supDlg.showModal();
};

async function createSupplier() {
  const name = nsName.value.trim();
  nsSave.disabled = true;
  try {
    const r = await api('/suppliers-save', { id: '', name, whatsapp: nsPhone.value.trim() });
    if (!r.ok) return nsMsg.textContent = r.error;
    supDlg.close();
    await loadPurchase();
    const made = [...purSup.options].find(o => o.text.toLowerCase() === name.toLowerCase());
    if (made) purSup.value = made.value;
  } catch (err) {
    console.error(err);
    nsMsg.textContent = t('error');
  } finally {
    nsSave.disabled = false;
  }
}

const baseLoadPurchase = loadPurchase;
loadPurchase = async function () {
  await baseLoadPurchase();
  if (![...purSup.options].some(o => o.value === 'new')) purSup.append(new Option(t('newSup'), 'new'));
};
// ---------- New supplier popup design ----------
const supTitle = el('h2');
supDlg.prepend(supTitle);
supDlg.style.cssText = '';
supDlg.className = 'mini';
purSup.addEventListener('change', () => supTitle.textContent = t('addSupplier'));

document.head.append(el('style', `
.mini{margin:auto;width:min(400px,92vw);padding:0;border:0;border-radius:12px;overflow:hidden;background:var(--card);color:var(--ink);box-shadow:0 20px 60px #0006}
.mini::backdrop{background:#0b1f18a6}
.mini h2{margin:0;padding:14px 20px;background:var(--brand);color:#fff;border-bottom:3px solid var(--mark)}
.mini .fld{padding:16px 20px 0;gap:6px}
.mini input{width:100%;padding:10px 12px}
.mini p{padding:10px 20px 0;color:var(--bad)}
.mini p:empty{display:none}
.mini .actions{justify-content:flex-end;margin:18px 0 0;padding:14px 20px;border-top:1px solid var(--line);background:var(--bg)}
.mini .actions button{min-width:110px}
`));
// ---------- Dropdown aur popup animation ----------
document.head.append(el('style', `
@supports (appearance: base-select) {
  select, ::picker(select) { appearance: base-select }
  select { min-height:42px; min-width:150px; align-items:center; justify-content:space-between; gap:10px; border-radius:8px; cursor:pointer; transition:border-color .2s, box-shadow .2s }
  select:hover, select:open { border-color:var(--brand) }
  select:open { box-shadow:0 0 0 3px #0f4c3a26 }
  select::picker-icon { color:var(--brand); transition:rotate .2s }
  select:open::picker-icon { rotate:180deg }
  ::picker(select) {
    margin-block:6px; padding:6px; max-height:260px; overflow-y:auto;
    background:var(--card); border:1px solid var(--line); border-radius:10px; box-shadow:0 14px 34px #0b1f182e;
    opacity:0; translate:0 -8px;
    transition:opacity .2s, translate .2s, overlay .2s allow-discrete, display .2s allow-discrete;
  }
  ::picker(select):popover-open { opacity:1; translate:0 0 }
  @starting-style { ::picker(select):popover-open { opacity:0; translate:0 -8px } }
  option { padding:9px 12px; gap:8px; border-radius:6px; cursor:pointer; color:var(--ink) }
  option:hover, option:focus-visible { background:var(--bg) }
  option:checked { background:var(--brand); color:#fff }
}

dialog, dialog::backdrop {
  opacity:0;
  transition:opacity .22s, transform .22s, overlay .22s allow-discrete, display .22s allow-discrete;
}
dialog { transform:translateY(16px) scale(.96) }
dialog[open] { opacity:1; transform:none }
dialog[open]::backdrop { opacity:1 }
@starting-style {
  dialog[open] { opacity:0; transform:translateY(16px) scale(.96) }
  dialog[open]::backdrop { opacity:0 }
}
@media (prefers-reduced-motion: reduce) {
  select::picker-icon, ::picker(select), dialog, dialog::backdrop { transition:none !important }
}
`));
// ---------- Purchase history + supplier payment ----------
T.purHistory = ['Purchase history', 'Khareedari ka record', 'خریداری کا ریکارڈ'];
T.pay = ['Pay', 'Payment dein', 'ادائیگی کریں'];

let purHist = null, purHistOpen = false;
const phBox = el('section', null, 'box'), phHead = el('h2'), phMsg = el('p'), phTable = el('div');
phBox.append(phHead, phMsg, phTable);
phBox.hidden = true;
$('soon').before(phBox);
const phBtn = button('', () => {
  purHistOpen = !purHistOpen;
  render();
  if (purHistOpen) loadPurHist();
});
purPage.prepend(phBtn);

async function loadPurHist() {
  try {
    purHist = (await api('/purchases-list')).purchases;
    phMsg.textContent = '';
  } catch (err) { console.error(err); phMsg.textContent = t('error'); }
  render();
}

async function cancelPurchase(x, btn) {
  if (!confirm(t('cancel') + ': ' + x.number + '?')) return;
  btn.disabled = true;
  try {
    const r = await api('/purchases-manage', { action: 'cancel', id: String(x.id) });
    if (!r.ok) { phMsg.textContent = r.error; btn.disabled = false; return; }
    await loadPurchase();
    await loadPurHist();
  } catch (err) { console.error(err); phMsg.textContent = t('error'); btn.disabled = false; }
}

const afterPurchase = loadPurchase;
loadPurchase = async function () {
  await afterPurchase();
  if (purHistOpen) await loadPurHist();
};

const payDlg = el('dialog', null, 'mini'), payHead = el('h2'), payAmt = el('input'),
  payMethod = el('select'), payMsg = el('p'), payBtns = el('div', null, 'actions');
payAmt.type = 'number'; payAmt.min = '0'; payAmt.step = 'any';
['cash','bank','easypaisa','jazzcash'].forEach(m => payMethod.append(new Option(m, m)));
let paySup = null, payReq = '';
const paySave = button('', async () => {
  paySave.disabled = true;
  try {
    const r = await api('/purchases-manage', { action: 'pay', request_id: payReq,
      supplier_id: String(paySup.id), amount: payAmt.value, method: payMethod.value });
    if (!r.ok) return payMsg.textContent = r.error;
    payDlg.close();
    await loadSuppliers();
  } catch (err) { console.error(err); payMsg.textContent = t('error'); }
  finally { paySave.disabled = false; }
});
paySave.className = 'btn primary';
const payClose = button('', () => payDlg.close());
payBtns.append(paySave, payClose);
payDlg.append(payHead, field('amount', payAmt), field('method', payMethod), payMsg, payBtns);
document.body.append(payDlg);

function openPay(s) {
  paySup = s;
  payReq = crypto.randomUUID();
  payHead.textContent = s.name + ': ' + money(s.balance);
  payAmt.value = s.balance;
  payMsg.textContent = '';
  paySave.textContent = t('pay');
  payClose.textContent = t('cancel');
  payDlg.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  payDlg.showModal();
}

const phRender = render;
render = function () {
  phRender();
  if (!supPage.hidden && !supErr && supList) {
    supTable.querySelectorAll('tr').forEach((tr, n) => {
      const s = supList[n - 1];
      if (n > 0 && Number(s.balance) > 0) tr.lastChild.append(' ', button(t('pay'), () => openPay(s)));
    });
  }
  phBtn.textContent = phHead.textContent = t('purHistory');
  phBox.hidden = page !== 'purchases' || !purHistOpen;
  if (phBox.hidden) return;
  if (!purHist) return phTable.replaceChildren(el('p', t('loading'), 'empty'));
  table(phTable, purHist.map(x => ({
    date: x.date, ref: x.number, supplier: x.supplier, items: x.items,
    total: money(x.total), due: x.status === 'cancelled' ? '—' : money(x.due),
    status: t(x.status === 'cancelled' ? 'cancelled' : 'confirmed')
  })), ['date', 'ref', 'supplier', 'items', 'total', 'due', 'status']);
  phTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const x = purHist[n - 1], td = el('td');
    if (x.status === 'confirmed') {
      const b = button(t('cancel'), () => cancelPurchase(x, b));
      td.append(b);
    }
    tr.append(td);
  });
};
// ---------- History pehle se khuli ----------
historyOpen = true;
deletedOpen = true;
purHistOpen = true;

const autoLoadSale = loadSale;
loadSale = async function () {
  await autoLoadSale();
  await loadSales();   // tab kholne par aur nayi sale ke baad
};
// ---------- Button animations ----------
document.head.append(el('style', `
.btn{position:relative;transition:transform .18s ease,box-shadow .18s ease,background-color .18s,border-color .18s,filter .18s}
.btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 6px 14px #0b1f1826;border-color:var(--brand)}
.btn.primary:hover:not(:disabled){filter:brightness(1.18)}
.btn:active:not(:disabled){transform:translateY(0) scale(.96);box-shadow:0 1px 3px #0b1f1833;transition-duration:.06s}
.btn:disabled{opacity:.55;cursor:wait}

nav button{transition:background-color .2s,color .2s,border-color .2s,padding .2s}
nav button:hover{background:#ffffff14;color:#fff;padding-inline-start:18px}
nav button:active{background:#ffffff2b}

@media(max-width:800px){
nav button:hover{padding-inline-start:12px}
}
@media(prefers-reduced-motion:reduce){
.btn,nav button{transition:none}
.btn:hover:not(:disabled),.btn:active:not(:disabled){transform:none}
}
`));
