// ---------- Expenses ----------
T.desc = ['Description','Tafseel','تفصیل'];
T.week = ['This week','Is hafte','اس ہفتے'];
T.month = ['This month','Is mahine','اس مہینے'];

let exData = null, exId = null, exReq = crypto.randomUUID();
const exPage = el('div'), exBox = el('section', null, 'box'), exStats = el('div', null, 'stats'),
  exList = el('section', null, 'box'), exForm = el('div', null, 'actions'), exMsg = el('p');
const exDate = el('input'), exCat = el('input'), exDesc = el('input'), exAmt = el('input'), exMethod = el('select');
exDate.type = 'date'; exAmt.type = 'number'; exAmt.min = '0'; exAmt.step = 'any';
const exCats = el('datalist'); exCats.id = 'exCats';
['Rent','Electricity','Salary','Transport','Food','Other'].forEach(c => exCats.append(new Option(c)));
exCat.setAttribute('list', 'exCats');
['cash','bank','easypaisa','jazzcash'].forEach(m => exMethod.append(new Option(m, m)));
const exSave = button('', () => sendExpense({ id: exId ? String(exId) : '', request_id: exReq,
  date: exDate.value, category: exCat.value, description: exDesc.value, amount: exAmt.value, method: exMethod.value }));
const exCancel = button('', () => fillExpense(null));
exSave.className = 'btn primary';
exForm.append(field('date', exDate), field('category', exCat), field('desc', exDesc),
  field('amount', exAmt), field('method', exMethod), exSave, exCancel);
exBox.append(exForm, exCats, exMsg);
exPage.append(exStats, el('br'), exBox, exList);
exPage.hidden = true;
$('soon').before(exPage);

function fillExpense(x) {
  exId = x ? x.id : null;
  exDate.value = x?.day || '';
  exCat.value = x?.category || '';
  exDesc.value = x?.description || '';
  exAmt.value = x?.amount || '';
  exMethod.value = x?.method || 'cash';
  exMsg.textContent = '';
  render();
}

async function loadExpenses() {
  try { exData = await api('/expenses-list'); }
  catch (err) { console.error(err); exMsg.textContent = t('error'); }
  render();
}

async function sendExpense(body) {
  exSave.disabled = true;
  try {
    const r = await api('/expenses-manage', body);
    if (!r.ok) return exMsg.textContent = r.error;
    exReq = crypto.randomUUID();
    fillExpense(null);
    await loadExpenses();
  } catch (err) { console.error(err); exMsg.textContent = t('error'); }
  finally { exSave.disabled = false; }
}

const exRender = render;
render = function () {
  exRender();
  exPage.hidden = page !== 'expenses';
  if (exPage.hidden) return;
  $('soon').hidden = true;
  exSave.textContent = t(exId ? 'saveEdit' : 'newExpense');
  exCancel.textContent = t('cancel');
  exCancel.hidden = !exId;
  exPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  exStats.replaceChildren(...[['today_expenses','today'],['week','week'],['month','month']].map(([label, k]) => {
    const d = el('div', null, 'stat');
    d.append(el('span', t(label)), el('b', money(exData?.[k])));
    return d;
  }));
  table(exList, exData?.expenses, ['day','category','description','amount','method']);
  const heads = exList.querySelectorAll('th');
  ['date','category','desc','amount','method'].forEach((k, i) => heads[i] && (heads[i].textContent = t(k)));
  exList.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const x = exData.expenses[n - 1], td = el('td');
    const del = button(t('del'), () => {
      if (confirm(t('del') + ': ' + money(x.amount) + '?')) sendExpense({ action: 'delete', id: String(x.id) });
    });
    del.style.color = 'var(--bad)';
    td.append(button(t('edit'), () => { fillExpense(x); scrollTo(0, 0); }), ' ', del);
    tr.append(td);
  });
};
T.day = T.date; T.description = T.desc;

const exGo = go;
go = function (p) {
  exGo(p);
  if (p === 'expenses') loadExpenses();
};
// ---------- Cash management ----------
Object.assign(T, {
  account:['Account','Account','اکاؤنٹ'], toAcc:['To account','Kis account mein','کس اکاؤنٹ میں'],
  opening:['Opening','Shuru mein','ابتدائی'], money_in:['Money in','Aaya','آمد'],
  money_out:['Money out','Gaya','خرچ'], closing:['Closing','Aakhir mein','اختتامی'],
  action:['Action','Kaam','عمل'], setOpening:['Opening balance','Opening balance','ابتدائی رقم'],
  deposit:['Add money','Paise daalein','رقم جمع کریں'], withdraw:['Withdraw','Paise nikalein','رقم نکالیں'],
  transfer:['Transfer','Transfer','منتقلی'], reconcile:['Match counted cash','Ginti milayein','گنتی ملائیں']
});

let cmData = null, cmReq = crypto.randomUUID();
const cmPage = el('div'), cmStats = el('div', null, 'stats'), cmBox = el('section', null, 'box'),
  cmDay = el('section', null, 'box'), cmForm = el('div', null, 'actions'), cmMsg = el('p'),
  cmAct = el('select'), cmAcc = el('select'), cmTo = el('select'), cmAmt = el('input'), cmNote = el('input'),
  cmDate = el('input'), cmSum = el('div'), cmRows = el('div');
['deposit','withdraw','transfer','reconcile','opening'].forEach(a => cmAct.append(new Option(a, a)));
['cash','bank','easypaisa','jazzcash'].forEach(a => { cmAcc.append(new Option(a, a)); cmTo.append(new Option(a, a)); });
cmTo.value = 'bank';
cmAmt.type = 'number'; cmAmt.min = '0'; cmAmt.step = 'any';
cmDate.type = 'date';
cmDate.value = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
const cmToField = field('toAcc', cmTo);

const cmSave = button('', async () => {
  cmSave.disabled = true;
  try {
    const r = await api('/cash-manage', { request_id: cmReq, action: cmAct.value, account: cmAcc.value,
      to: cmTo.value, amount: cmAmt.value, note: cmNote.value.trim() });
    if (!r.ok) return cmMsg.textContent = r.error;
    cmReq = crypto.randomUUID();
    cmAmt.value = cmNote.value = cmMsg.textContent = '';
    await loadCash();
  } catch (err) { console.error(err); cmMsg.textContent = t('error'); }
  finally { cmSave.disabled = false; }
});
cmSave.className = 'btn primary';
cmForm.append(field('action', cmAct), field('account', cmAcc), cmToField,
  field('amount', cmAmt), field('notes', cmNote), cmSave);
cmBox.append(cmForm, cmMsg);
cmDay.append(field('date', cmDate), cmSum, el('br'), cmRows);
cmPage.append(cmStats, el('br'), cmBox, cmDay);
cmPage.hidden = true;
$('soon').before(cmPage);

async function loadCash() {
  try { cmData = await api('/cash?date=' + cmDate.value); }
  catch (err) { console.error(err); cmMsg.textContent = t('error'); }
  render();
}
cmDate.onchange = loadCash;
cmAct.onchange = () => render();

const cmRender = render;
render = function () {
  cmRender();
  cmPage.hidden = page !== 'cash';
  if (cmPage.hidden) return;
  $('soon').hidden = true;
  [...cmAct.options].forEach(o => o.text = t(o.value === 'opening' ? 'setOpening' : o.value));
  cmToField.hidden = cmAct.value !== 'transfer';
  cmSave.textContent = t('save').replace(/ settings| karein/i, '');
  cmPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  cmStats.replaceChildren(...(cmData?.accounts || []).map(a => {
    const d = el('div', null, 'stat');
    d.append(el('span', a.account), el('b', money(a.balance)));
    return d;
  }));
  table(cmSum, cmData?.accounts.map(a => ({ account: a.account, opening: money(a.opening),
    money_in: money(a.money_in), money_out: money(a.money_out), closing: money(a.closing) })),
    ['account','opening','money_in','money_out','closing']);
  table(cmRows, cmData?.rows.map(r => ({ date: r.date, account: r.account,
    type: t(r.direction === 'in' ? 'money_in' : 'money_out'), notes: r.note || r.ref_type, amount: r.amount })),
    ['date','account','type','notes','amount']);
};

const cmGo = go;
go = function (p) {
  cmGo(p);
  if (p === 'cash') loadCash();
};
// ---------- Reports ----------
Object.assign(T, {
  from:['From','Se','سے'], to:['To','Tak','تک'], tday:['Today','Aaj','آج'],
  rSales:['Sales','Bikri','فروخت'], cogs:['Cost of goods sold','Bikay maal ki laagat','فروخت شدہ مال کی لاگت'],
  gross:['Gross profit','Gross profit','مجموعی منافع'], net:['Net profit','Net profit','خالص منافع'],
  best:['Best sellers','Sab se zyada bikne wale','زیادہ بکنے والی اشیاء'],
  cashflow:['Cash flow','Cash flow','نقد بہاؤ']
});

let rp = null;
const rpPage = el('div'), rpTop = el('section', null, 'box'), rpBar = el('div', null, 'actions'),
  rpMsg = el('p'), rpStats = el('div', null, 'stats'), rpFrom = el('input'), rpTo = el('input');
rpFrom.type = rpTo.type = 'date';
const iso = d => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
rpFrom.value = rpTo.value = iso(new Date());

function preset(kind) {
  const today = iso(new Date()), d = new Date(today + 'T12:00:00');
  if (kind === 'week') d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  if (kind === 'month') d.setDate(1);
  rpFrom.value = iso(d);
  rpTo.value = today;
  loadReports();
}

const rpBtns = ['tday','week','month'].map(k => {
  const b = button('', () => preset(k === 'tday' ? 'day' : k));
  b.dataset.t = k;
  b.style.alignSelf = 'end';
  return b;
});
rpBar.append(...rpBtns, field('from', rpFrom), field('to', rpTo));
rpTop.append(rpBar, rpMsg);

const rpParts = [
  ['best', 'best', ['name','quantity','amount']],
  ['today_expenses', 'categories', ['category','amount']],
  ['cashflow', 'cashflow', ['type','money_in','money_out']],
  ['low', 'low', ['name','stock','min_stock']],
  ['receivables', 'receivable', ['customer','due']],
  ['payables', 'payable', ['supplier','due']]
].map(([title, data, cols]) => {
  const box = el('section', null, 'box'), h = el('h2'), body = el('div');
  box.append(h, body);
  return { title: title === 'today_expenses' ? 'expenses' : title, data, cols, box, h, body };
});
rpPage.append(rpTop, rpStats, el('br'), ...rpParts.map(p => p.box));
rpPage.hidden = true;
$('soon').before(rpPage);

async function loadReports() {
  if (rpFrom.value > rpTo.value) return rpMsg.textContent = t('from') + ' > ' + t('to');
  rp = null;
  rpMsg.textContent = t('loading');
  render();
  try {
    rp = await api(`/reports?from=${rpFrom.value}&to=${rpTo.value}`);
    rpMsg.textContent = '';
  } catch (err) { console.error(err); rpMsg.textContent = t('error'); }
  render();
}
rpFrom.onchange = rpTo.onchange = loadReports;

const rpRender = render;
render = function () {
  rpRender();
  rpPage.hidden = page !== 'reports';
  if (rpPage.hidden) return;
  $('soon').hidden = true;
  rpPage.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  rpStats.replaceChildren(...[['rSales','sales'],['gross','gross'],['net','net'],['cogs','cogs'],['expenses','expenses']]
    .map(([label, k]) => {
      const d = el('div', null, 'stat');
      d.append(el('span', t(label)), el('b', money(rp?.[k])));
      return d;
    }));
  rpParts.forEach(p => {
    p.h.textContent = t(p.title);
    const rows = rp?.[p.data].map(r => ({ ...r,
      ...(r.due != null && { due: money(r.due) }),
      ...(r.money_in != null && { money_in: money(r.money_in), money_out: money(r.money_out) }) }));
    table(p.body, rows, p.cols);
  });
};

const rpGo = go;
go = function (p) {
  rpGo(p);
  if (p === 'reports') loadReports();
};
// ---------- WhatsApp status window ----------
T.waLog = ['WhatsApp status', 'WhatsApp status', 'واٹس ایپ کی حالت'];
T.attempts = ['Attempts', 'Koshishein', 'کوششیں'];
T.errorText = ['Error', 'Error', 'خرابی'];
T.sending = ['Sending', 'Ja rahi hai', 'بھیجی جا رہی ہے'];
T.sent = ['Sent', 'Bhej di', 'بھیج دی گئی'];
T.failed = ['Failed', 'Nahi gayi', 'ناکام'];

const waDlg = el('dialog', null, 'records'), waHead = el('h2'),
  waTop = el('div', null, 'actions'), waBody = el('div', null, 'body');
const waRefresh = button('', () => loadWa()), waClose = button('', () => waDlg.close());
waTop.append(waRefresh);
waDlg.append(waHead, waTop, waBody, waClose);
document.body.append(waDlg);

async function loadWa() {
  waBody.replaceChildren(el('p', t('loading'), 'empty'));
  try {
    const data = await api('/whatsapp-log');
    table(waBody, data.logs.map(x => ({
      date: x.date, ref: x.ref, customer: x.customer, whatsapp: x.whatsapp,
      status: (x.status === 'sent' ? '✅ ' : x.status === 'failed' ? '❌ ' : '⏳ ') + t(x.status),
      attempts: x.attempts, errorText: x.error
    })), ['date', 'ref', 'customer', 'whatsapp', 'status', 'attempts', 'errorText']);
  } catch (err) {
    console.error(err);
    waBody.replaceChildren(el('p', t('error'), 'empty'));
  }
}

const waBtn = button('', () => {
  waHead.textContent = t('waLog');
  waRefresh.textContent = t('refresh');
  waClose.textContent = t('close');
  waDlg.showModal();
  loadWa();
});
salePage.prepend(waBtn);
waBtn.style.marginInlineEnd = '8px';

const waRender = render;
render = function () {
  waRender();
  waBtn.textContent = t('waLog');
};
