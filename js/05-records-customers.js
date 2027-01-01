// ---------- Records window ----------
Object.assign(T, {
  records:['All records','Sara record','تمام ریکارڈ'],
  payments:['Supplier payments','Supplier payments','سپلائر ادائیگیاں'],
  dues:['Dues','Baqaya jaat','بقایا جات'],
  deleted:['Deleted','Delete hui','حذف شدہ'],
  payment:['Payment','Payment','ادائیگی'], refund:['Refund','Wapsi','واپسی'],
  custDue:['Customer owes you','Gahak se lena hai','گاہک سے وصولی'],
  supDue:['You owe supplier','Supplier ko dena hai','سپلائر کو ادائیگی']
});

let rec = null, recTab = 'sales';
const recDlg = el('dialog', null, 'records'), recHead = el('h2'), recTabs = el('div', null, 'actions'),
  recFind = el('input'), recSum = el('b'), recBody = el('div', null, 'body');
recFind.type = 'search';
const recClose = button('', () => recDlg.close());
recDlg.append(recHead, recTabs, recFind, recSum, recBody, recClose);
document.body.append(recDlg);

document.head.append(el('style', `
.records[open]{display:flex;flex-direction:column;gap:12px}
.records{margin:auto;width:min(980px,95vw);height:85vh;padding:0 20px 16px;border:0;border-radius:12px;background:var(--card);color:var(--ink);box-shadow:0 20px 60px #0006}
.records::backdrop{background:#0b1f18a6}
.records h2{margin:0 -20px;padding:14px 20px;background:var(--brand);color:#fff;border-bottom:3px solid var(--mark)}
.records .actions{margin:0}
.records .body{flex:1;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:0 10px}
.records>button{align-self:flex-end}
`));

function drawRecords() {
  recHead.textContent = t('records');
  recFind.placeholder = '🔍';
  recClose.textContent = t('close');
  recTabs.replaceChildren(...['sales','purchases','payments','dues'].map(k =>
    button(t(k), () => { recTab = k; drawRecords(); })));
  [...recTabs.children].forEach((b, n) => {
    if (['sales','purchases','payments','dues'][n] === recTab) b.classList.add('primary');
  });
  recSum.textContent = '';
  if (!rec) return recBody.replaceChildren(el('p', t('loading'), 'empty'));

  const q = recFind.value.trim().toLowerCase();
  const rows = rec[recTab].filter(r => Object.values(r).join(' ').toLowerCase().includes(q));
  const state = s => t(s === 'cancelled' ? 'cancelled' : s === 'deleted' ? 'deleted' : 'confirmed');
  const sum = list => list.reduce((a, r) => a + Number(r.due), 0);

  if (recTab === 'payments') {
    table(recBody, rows.map(r => ({ ...r, type: t(r.direction === 'out' ? 'payment' : 'refund') })),
      ['date','supplier','ref','type','method','amount']);
  } else if (recTab === 'dues') {
    table(recBody, rows.map(r => ({
      customer: r.name, type: t(r.kind === 'customer' ? 'custDue' : 'supDue'), due: money(r.due)
    })), ['customer','type','due']);
    const first = recBody.querySelector('th');
    if (first) first.textContent = '';
    recSum.textContent = t('receivables') + ': ' + money(sum(rows.filter(r => r.kind === 'customer'))) +
      ' | ' + t('payables') + ': ' + money(sum(rows.filter(r => r.kind === 'supplier')));
  } else {
    const who = recTab === 'sales' ? 'customer' : 'supplier';
    table(recBody, rows.map(r => ({
      ...r, total: money(r.total), due: r.status === 'confirmed' ? money(r.due) : '—', status: state(r.status)
    })), ['date','ref',who,'items','total','due','status']);
    if (recTab === 'sales') recBody.querySelectorAll('tr').forEach((tr, n) => {
      if (n === 0) return tr.append(el('th'));
      const td = el('td');
      if (rows[n - 1].status !== 'deleted')
        td.append(button(t('invoice'), () => printInvoice(rows[n - 1])));
      tr.append(td);
    });
  }
}
recFind.oninput = drawRecords;

async function openRecords(tab) {
  recTab = tab;
  rec = null;
  recFind.value = '';
  drawRecords();
  recDlg.showModal();
  try {
    rec = await api('/records');
    drawRecords();
  } catch (err) {
    console.error(err);
    recBody.replaceChildren(el('p', t('error'), 'empty'));
  }
}

const recBtns = [[salePage, 'sales'], [purPage, 'purchases'], [supPage, 'payments']].map(([box, tab]) => {
  const b = button('', () => openRecords(tab));
  b.className = 'btn primary';
  b.style.marginInlineEnd = '8px';
  box.prepend(b);
  return b;
});

const recRender = render;
render = function () {
  recRender();
  recBtns.forEach(b => b.textContent = t('records'));
};
// ---------- Receivables aur payables tabs ----------
T.receivable = ['Customer receivables', 'Gahak se lena hai', 'گاہک سے وصولی'];
T.payable = ['Supplier payables', 'Supplier ko dena hai', 'سپلائر کو ادائیگی'];

const oldDraw = drawRecords;
const recNames = ['sales', 'purchases', 'payments', 'receivable', 'payable'];

drawRecords = function () {
  const isDue = recTab === 'receivable' || recTab === 'payable';
  if (!isDue) {
    oldDraw();
  } else {
    recHead.textContent = t('records');
    recFind.placeholder = '🔍';
    recClose.textContent = t('close');
    recSum.textContent = '';
    if (!rec) {
      recBody.replaceChildren(el('p', t('loading'), 'empty'));
    } else {
      const kind = recTab === 'receivable' ? 'customer' : 'supplier';
      const q = recFind.value.trim().toLowerCase();
      const rows = rec.dues
        .filter(r => r.kind === kind && r.name.toLowerCase().includes(q))
        .sort((a, b) => b.due - a.due);
      const col = kind === 'customer' ? 'customer' : 'supplier';
      table(recBody, rows.map(r => ({ [col]: r.name, due: money(r.due) })), [col, 'due']);
      recSum.textContent = t('total') + ': ' + money(rows.reduce((a, r) => a + Number(r.due), 0));
    }
  }

  recTabs.replaceChildren(...recNames.map(k => {
    const b = button(t(k), () => { recTab = k; drawRecords(); });
    if (k === recTab) b.classList.add('primary');
    return b;
  }));
};
recFind.oninput = () => drawRecords();
// ---------- Pay / receive buttons ----------
T.receive = ['Receive payment', 'Payment lein', 'رقم وصول کریں'];

const dueDlg = el('dialog', null, 'mini'), dueHead = el('h2'), dueAmt = el('input'),
  dueMethod = el('select'), dueMsg = el('p'), dueBtns = el('div', null, 'actions');
dueAmt.type = 'number'; dueAmt.min = '0'; dueAmt.step = 'any';
['cash','bank','easypaisa','jazzcash'].forEach(m => dueMethod.append(new Option(m, m)));
let dueRow = null, dueReq = '';

const dueSave = button('', async () => {
  dueSave.disabled = true;
  const isCust = dueRow.kind === 'customer';
  const body = { request_id: dueReq, amount: dueAmt.value, method: dueMethod.value };
  body[isCust ? 'customer_id' : 'supplier_id'] = String(dueRow.id);
  if (!isCust) body.action = 'pay';
  try {
    const r = await api(isCust ? '/customers-pay' : '/purchases-manage', body);
    if (!r.ok) return dueMsg.textContent = r.error;
    dueDlg.close();
    rec = await api('/records');
    drawRecords();
    if (page === 'suppliers') loadSuppliers();
    if (page === 'sales') loadSales();
    if (page === 'purchases') loadPurHist();
  } catch (err) { console.error(err); dueMsg.textContent = t('error'); }
  finally { dueSave.disabled = false; }
});
dueSave.className = 'btn primary';
const dueClose = button('', () => dueDlg.close());
dueBtns.append(dueSave, dueClose);
dueDlg.append(dueHead, field('amount', dueAmt), field('method', dueMethod), dueMsg, dueBtns);
document.body.append(dueDlg);

function openDue(row) {
  dueRow = row;
  dueReq = crypto.randomUUID();
  dueHead.textContent = row.name + ': ' + money(row.due);
  dueAmt.value = row.due;
  dueMsg.textContent = '';
  dueSave.textContent = t(row.kind === 'customer' ? 'receive' : 'pay');
  dueClose.textContent = t('cancel');
  dueDlg.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  dueDlg.showModal();
}

const drawNoButtons = drawRecords;
drawRecords = function () {
  drawNoButtons();
  if (!rec || (recTab !== 'receivable' && recTab !== 'payable')) return;
  const kind = recTab === 'receivable' ? 'customer' : 'supplier';
  const q = recFind.value.trim().toLowerCase();
  const rows = rec.dues
    .filter(r => r.kind === kind && r.name.toLowerCase().includes(q))
    .sort((a, b) => b.due - a.due);
  recBody.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const td = el('td');
    const b = button(t(kind === 'customer' ? 'receive' : 'pay'), () => openDue(rows[n - 1]));
    b.classList.add('primary');
    td.append(b);
    tr.append(td);
  });
};
// ---------- Customer payments tab ----------
T.custpay = ['Customer payments', 'Customer payments', 'گاہک کی ادائیگیاں'];
recNames.splice(3, 0, 'custpay');

const drawBeforeCust = drawRecords;
drawRecords = function () {
  if (recTab !== 'custpay') return drawBeforeCust();
  recTab = 'receivable';
  drawBeforeCust();
  recTab = 'custpay';
  [...recTabs.children].forEach((b, n) => b.classList.toggle('primary', recNames[n] === recTab));
  recSum.textContent = '';
  if (!rec) return;
  const q = recFind.value.trim().toLowerCase();
  const rows = rec.custpay.filter(r => Object.values(r).join(' ').toLowerCase().includes(q));
  table(recBody, rows.map(r => ({ ...r, type: t(r.direction === 'in' ? 'payment' : 'refund') })),
    ['date', 'customer', 'ref', 'type', 'method', 'amount']);
};
// ---------- Customers ----------
T.addCustomer = ['Add customer', 'Customer add karein', 'گاہک شامل کریں'];

let custList = null, custEdit = null, custErr = '';
const custPage = el('section', null, 'box');
custPage.hidden = true;
$('soon').before(custPage);

const custName = el('input'), custPhone = el('input'), custFind = el('input'),
  custMsg = el('p'), custTable = el('div'), custForm = el('div', null, 'actions');
custFind.type = 'search';
const custRecords = button('', () => openRecords('custpay'));
custRecords.className = 'btn primary';
const custSave = button('', () => sendCustomer({
  id: custEdit ? String(custEdit) : '', name: custName.value.trim(), whatsapp: custPhone.value.trim()
}));
const custCancel = button('', () => fillCust(null));
custSave.className = 'btn primary';
custSave.style.alignSelf = custCancel.style.alignSelf = 'end';
custForm.append(field('customer', custName), field('whatsapp', custPhone), custSave, custCancel);
custPage.append(custRecords, custForm, custMsg, custFind, custTable);

function fillCust(c) {
  custEdit = c ? c.id : null;
  custName.value = c?.name || '';
  custPhone.value = c?.whatsapp || '';
  custMsg.textContent = '';
  render();
}

async function loadCustomers() {
  custErr = (!url || !key) ? 'setup' : '';
  if (!custErr) try {
    custList = (await api('/customers')).customers;
  } catch (err) { console.error(err); custErr = 'error'; }
  render();
}

async function sendCustomer(body) {
  custSave.disabled = true;
  try {
    const r = await api('/customers-save', body);
    if (!r.ok) return custMsg.textContent = r.error;
    fillCust(null);
    await loadCustomers();
  } catch (err) { console.error(err); custMsg.textContent = t('error'); }
  finally { custSave.disabled = false; }
}

const custRender = render;
render = function () {
  custRender();
  custPage.hidden = page !== 'customers';
  if (custPage.hidden) return;
  $('soon').hidden = true;
  custRecords.textContent = t('records');
  custSave.textContent = t(custEdit ? 'saveEdit' : 'addCustomer');
  custCancel.textContent = t('cancel');
  custCancel.hidden = !custEdit;
  custFind.placeholder = '🔍';
  custPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  if (custErr) return custTable.replaceChildren(el('p', t(custErr), 'empty'));
  if (!custList) return custTable.replaceChildren(el('p', t('loading'), 'empty'));

  const q = custFind.value.trim().toLowerCase();
  const rows = custList.filter(c => (c.name + ' ' + (c.whatsapp || '')).toLowerCase().includes(q));
  table(custTable, rows.map(c => ({
    customer: c.name, whatsapp: c.whatsapp, total: money(c.total), due: money(c.due)
  })), ['customer', 'whatsapp', 'total', 'due']);

  custTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const c = rows[n - 1], td = el('td');
    td.append(
      button(t('edit'), () => { fillCust(c); scrollTo(0, 0); }), ' ',
      button(t('history'), () => { openRecords('sales'); recFind.value = c.name; }), ' ');
    if (Number(c.due) > 0)
      td.append(button(t('receive'), () => openDue({ id: c.id, name: c.name, kind: 'customer', due: c.due })), ' ');
    const del = button(t('del'), () => {
      if (confirm(t('del') + ': ' + c.name + '?')) sendCustomer({ action: 'delete', id: String(c.id) });
    });
    del.style.color = 'var(--bad)';
    td.append(del);
    tr.append(td);
  });
};
custFind.oninput = () => render();
dueDlg.addEventListener('close', () => { if (page === 'customers') loadCustomers(); });

const custGo = go;
go = function (p) {
  custGo(p);
  if (p === 'customers') loadCustomers();
};
// ---------- Sales: customer dropdown ----------
T.walkin = ['Walk-in customer', 'Walk-in gahak', 'عام گاہک'];
T.newCust = ['+ New customer', '+ Naya customer', '+ نیا گاہک'];

const saleCust = el('select');
sName.parentElement.hidden = true;
sPhone.parentElement.hidden = true;
top1.append(field('customer', saleCust));

const ncDlg = el('dialog', null, 'mini'), ncHead = el('h2'), ncName = el('input'),
  ncPhone = el('input'), ncMsg = el('p'), ncBtns = el('div', null, 'actions');
const ncSave = button('', createCustomer), ncCancel = button('', () => ncDlg.close());
ncSave.className = 'btn primary';
ncBtns.append(ncSave, ncCancel);
ncDlg.append(ncHead, field('customer', ncName), field('whatsapp', ncPhone), ncMsg, ncBtns);
document.body.append(ncDlg);

async function fillSaleCust() {
  try {
    const list = (await api('/customers')).customers;
    saleCust.replaceChildren(new Option(t('walkin'), ''),
      ...list.map(c => new Option(c.name, c.name)),
      new Option(t('newCust'), '__new'));
    saleCust.value = list.some(c => c.name === sName.value) ? sName.value : '';
    sName.value = saleCust.value;
  } catch (err) {
    console.error(err);
    saleMsg.textContent = t('error');
  }
}

saleCust.onchange = () => {
  if (saleCust.value !== '__new') { sName.value = saleCust.value; return; }
  saleCust.value = sName.value;
  ncName.value = ncPhone.value = ncMsg.textContent = '';
  ncHead.textContent = ncSave.textContent = t('addCustomer');
  ncCancel.textContent = t('cancel');
  ncDlg.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  ncDlg.showModal();
};

async function createCustomer() {
  const name = ncName.value.trim();
  ncSave.disabled = true;
  try {
    const r = await api('/customers-save', { id: '', name, whatsapp: ncPhone.value.trim() });
    if (!r.ok) return ncMsg.textContent = r.error;
    ncDlg.close();
    sName.value = name;
    await fillSaleCust();
  } catch (err) {
    console.error(err);
    ncMsg.textContent = t('error');
  } finally {
    ncSave.disabled = false;
  }
}

const saleBeforeCust = loadSale;
loadSale = async function () {
  await saleBeforeCust();
  await fillSaleCust();
};

const custDropRender = render;
render = function () {
  custDropRender();
  const o = saleCust.options;
  if (o.length) { o[0].text = t('walkin'); o[o.length - 1].text = t('newCust'); }
};
