// ---------- Purchase edit + bill ----------
T.bill = ['Bill', 'Bill', 'بل'];
const getPurchase = id => api('/purchases-manage', { action: 'get', id: String(id) });

async function printBill(id) {
  try {
    const d = await getPurchase(id);
    if (!d.ok) return alert(d.error);
    const tableBox = el('div'), sum = el('div', null, 'sum');
    table(tableBox, d.items.map(i => ({ name: i.name, quantity: i.quantity, cost: money(i.cost),
      amount: round2(i.quantity * i.cost) })), ['name', 'quantity', 'cost', 'amount']);
    [['total', d.total], ['paidAmt', d.paid], ['due', round2(d.total - d.paid)]].forEach(([k, v]) => {
      const line = el('div');
      line.style.cssText = 'display:flex;justify-content:space-between;padding:4px 0';
      line.append(el('span', t(k)), el('b', money(v)));
      sum.append(line);
    });
    inv.replaceChildren(
      block('top',
        block('', el('h1', SHOP.name), el('p', SHOP.address), el('p', SHOP.phone)),
        block('', el('h2', t('bill') + ' ' + d.number), el('p', d.date),
          el('p', d.status === 'cancelled' ? t('cancelled') : ''))),
      el('p', t('supplier') + ': ' + (d.supplier || '—')),
      tableBox, sum, el('p', t('method') + ': ' + d.method, 'end'));
    const oldTitle = document.title;
    document.title = d.number;
    window.addEventListener('afterprint', () => document.title = oldTitle, { once: true });
    window.print();
  } catch (err) { console.error(err); alert(t('error')); }
}

const peDlg = el('dialog', null, 'popform'), peHead = el('h2'), peBody = el('div', null, 'pop');
peDlg.append(peHead, peBody);
document.body.append(peDlg);

async function editPurchase(id) {
  try {
    const d = await getPurchase(id);
    if (!d.ok) return alert(d.error);
    const prods = (await api('/products')).products;
    const lines = d.items.map(x => ({ ...x }));
    const box = el('div'), sumText = el('h2'), msg = el('p'), prod = el('select'),
      paid = el('input'), method = el('select');
    (accts.length ? accts.map(a => a.account) : ['cash','bank','easypaisa','jazzcash'])
      .forEach(a => method.append(new Option(a, a)));
    method.value = d.method;
    paid.type = 'number'; paid.min = '0'; paid.step = 'any'; paid.value = d.paid;
    prods.forEach(p => prod.append(new Option(p.product_name, p.id)));

    const total = () => round2(lines.reduce((a, l) => a + round2(l.quantity * l.cost), 0));
    const calc = () => sumText.textContent =
      `${t('total')}: ${money(total())} | ${t('due')}: ${money(round2(total() - Number(paid.value || 0)))}`;
    const num = (value, set) => {
      const i = el('input');
      i.type = 'number'; i.min = '0'; i.step = 'any'; i.value = value;
      i.oninput = () => { set(Number(i.value)); calc(); };
      return i;
    };
    const draw = () => {
      box.replaceChildren(...lines.map((l, n) => {
        const row = el('div'), name = el('b', l.name),
          rm = button(t('remove'), () => { lines.splice(n, 1); draw(); });
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:end;padding:8px 0;border-bottom:1px solid var(--line)';
        name.style.cssText = 'flex:1 1 100%';
        const q = field('quantity', num(l.quantity, v => l.quantity = v)),
          c = field('cost', num(l.cost, v => l.cost = v));
        q.style.cssText = c.style.cssText = 'flex:1;min-width:0';
        row.append(name, q, c, rm);
        return row;
      }));
      box.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
      calc();
    };

    const addRow = el('div', null, 'actions');
    addRow.append(prod, button(t('add'), () => {
      const p = prods.find(x => String(x.id) === prod.value);
      if (!p) return;
      const line = lines.find(l => String(l.product_id) === String(p.id));
      if (line) line.quantity = Number(line.quantity) + 1;
      else lines.push({ product_id: p.id, name: p.product_name, quantity: 1, cost: p.purchase_price });
      draw();
    }));
    const pay = el('div', null, 'actions'), foot = el('div', null, 'actions');
    pay.append(field('paid', paid), field('method', method));
    paid.oninput = calc;

    const save = button(t('saveEdit'), async () => {
      save.disabled = true;
      try {
        const r = await api('/purchases-manage', { action: 'update', id: String(id),
          paid: paid.value || '0', method: method.value,
          items: lines.map(l => ({ product_id: String(l.product_id),
            quantity: String(l.quantity), cost: String(l.cost) })) });
        if (!r.ok) return msg.textContent = r.error;
        peDlg.close();
        await loadPurchase();
      } catch (err) { console.error(err); msg.textContent = t('error'); }
      finally { save.disabled = false; }
    });
    save.className = 'btn primary';
    foot.append(save, button(t('close'), () => peDlg.close()));

    peHead.textContent = `${d.number} · ${d.supplier || ''}`;
    peBody.replaceChildren(box, addRow, pay, sumText, msg, foot);
    peBody.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    draw();
    peDlg.showModal();
  } catch (err) { console.error(err); alert(t('error')); }
}

// ---------- Buttons: purchase history + overview ----------
async function openRecent(row, action) {
  try {
    if (row.type === 'Purchase') {
      const x = (await api('/purchases-list')).purchases.find(p => p.number === row.ref);
      if (x) await printBill(x.id);
      return;
    }
    const s = (await api('/sales-list')).sales.find(x => x.invoice === row.ref);
    if (s) await action(s);
  } catch (err) { console.error(err); alert(t('error')); }
}

const btRender = render;
render = function () {
  btRender();
  if (!phBox.hidden && purHist) phTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const x = purHist[n - 1];
    if (x.status === 'confirmed') tr.lastChild.append(' ', button(t('edit'), () => editPurchase(x.id)));
    tr.lastChild.append(' ', button(t('bill'), () => printBill(x.id)));
  });
  if (page !== 'overview') return;
  $('recent').querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const row = data.recent[n - 1], td = el('td');
    if (row.type === 'Sale') td.append(
      button(t('receipt'), () => openRecent(row, printOld)), ' ',
      button(t('invoice'), () => openRecent(row, printInvoice)));
    if (row.type === 'Purchase') td.append(button(t('bill'), () => openRecent(row)));
    tr.append(td);
  });
};
render();
// ---------- Category report: apni date ----------
T.clear = ['Clear', 'Saaf karein', 'صاف کریں'];

const crFrom = el('input'), crTo = el('input'), crBar = el('div', null, 'actions');
crFrom.type = crTo.type = 'date';
let crPick = null;

const crClear = button('', () => {
  crPick = null;
  crFrom.value = crTo.value = '';
  loadReports();
});
crClear.dataset.t = 'clear';
crClear.style.alignSelf = 'end';
crBar.append(field('from', crFrom), field('to', crTo), crClear);
crHead.after(crBar);

async function crLoad() {
  if (!crFrom.value) return;
  if (!crTo.value || crTo.value < crFrom.value) crTo.value = crFrom.value;
  const f = crFrom.value, to = crTo.value;
  try {
    const r = await api(`/reports?from=${f}&to=${to}`);
    if (f !== crFrom.value || to !== crTo.value) return;
    crPick = { label: f === to ? f : `${f} → ${to}`,
      sums: new Map(r.catsum.map(x => [x.category, x.sel])) };
    render();
  } catch (err) { console.error(err); rpMsg.textContent = t('error'); }
}
crFrom.onchange = crTo.onchange = crLoad;

const selName = T.sel;
const pickRender = render;
render = function () {
  T.sel = crPick ? [crPick.label, crPick.label, crPick.label] : selName;
  if (crPick && rp?.catsum) rp.catsum.forEach(r => r.sel = crPick.sums.get(r.category) || 0);
  pickRender();
};

const pickGo = go;
go = function (p) {
  pickGo(p);
  if (p === 'reports') crLoad();
};
render();
// ---------- 2069 date picker ----------
const cal = el('dialog', null, 'cal'), calWrap = el('div'), calTop = el('div', null, 'cal-top'),
  calTitle = el('strong'), calWeek = el('div', null, 'cal-grid cal-week'),
  calGrid = el('div', null, 'cal-grid'), calFoot = el('div', null, 'cal-foot');
let calInput = null, calY = 0, calM = 0;
const calIso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

function calBtn(label, action, cls) {
  const b = el('button', label, cls);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function calMove(months) {
  const d = new Date(Date.UTC(calY, calM + months, 1));
  calY = d.getUTCFullYear();
  calM = d.getUTCMonth();
  calDraw(Math.sign(months));
}
function calPick(value) {
  calInput.value = value;
  cal.close();
  calInput.dispatchEvent(new Event('change'));
}
function calDraw(dir) {
  calTitle.textContent = new Date(Date.UTC(calY, calM, 1))
    .toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const blank = (new Date(Date.UTC(calY, calM, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(calY, calM + 1, 0)).getUTCDate();
  const today = iso(new Date());
  const cells = Array.from({ length: blank }, () => el('span'));
  for (let d = 1; d <= days; d++) {
    const value = calIso(calY, calM, d);
    cells.push(calBtn(d, () => calPick(value),
      (value === today ? 'now ' : '') + (value === calInput.value ? 'sel' : '')));
  }
  calGrid.replaceChildren(...cells);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) calGrid.animate(
    [{ opacity: 0, transform: `translateX(${dir * 30}px) scale(.96)`, filter: 'blur(8px)' },
     { opacity: 1, transform: 'none', filter: 'blur(0)' }],
    { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function calOpen(input) {
  calInput = input;
  [calY, calM] = (input.value || iso(new Date())).split('-').map(Number);
  calM -= 1;
  calDraw(0);
  cal.showModal();
}

calTop.append(calBtn('«', () => calMove(-12)), calBtn('‹', () => calMove(-1)), calTitle,
  calBtn('›', () => calMove(1)), calBtn('»', () => calMove(12)));
calWeek.append(...['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => el('span', d)));
calFoot.append(calBtn('Today', () => calPick(iso(new Date()))), calBtn('✕', () => cal.close()));
calWrap.append(calTop, calWeek, calGrid, calFoot);
cal.dir = 'ltr';
cal.append(calWrap);
cal.onclick = e => { if (e.target === cal) cal.close(); };
document.body.append(cal);

document.querySelectorAll('input[type=date]').forEach(i => {
  i.readOnly = true;   // purana calendar band
  i.classList.add('neo');
  i.onclick = e => { e.preventDefault(); calOpen(i); };
  i.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); calOpen(i); } };
});

document.head.append(el('style', `
input.neo[type=date]{cursor:pointer;min-height:46px;border:1px solid transparent;border-radius:14px;font-weight:600;
  background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(120deg,#22d3a6,#38bdf8,#d9a441) border-box;
  box-shadow:0 0 0 0 #22d3a600;transition:box-shadow .25s,transform .25s}
input.neo[type=date]:hover,input.neo[type=date]:focus{transform:translateY(-2px);box-shadow:0 8px 26px #22d3a655}
input.neo::-webkit-calendar-picker-indicator{display:none}

dialog.cal{margin:auto;width:min(350px,94vw);padding:1px;border:0;border-radius:26px;overflow:hidden;
  background:linear-gradient(135deg,#22d3a6,#38bdf8 45%,#d9a441);box-shadow:0 0 60px #22d3a655,0 30px 80px #000a}
dialog.cal::backdrop{background:#02100ccc;backdrop-filter:blur(10px)}
.cal>div{padding:18px;border-radius:25px;color:#e8fff8;background:radial-gradient(circle at 20% 0,#104a3a,#06140f 70%)}
.cal button{border:0;background:#ffffff0d;color:inherit;font:inherit;cursor:pointer;border-radius:12px;transition:.18s}
.cal button:hover{background:#22d3a630;box-shadow:0 0 16px #22d3a688;transform:translateY(-2px)}
.cal-top{display:flex;align-items:center;gap:6px;margin-bottom:14px}
.cal-top strong{flex:1;text-align:center;letter-spacing:.04em;text-shadow:0 0 14px #22d3a6}
.cal-top button{width:34px;height:36px;font-size:1.2rem}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.cal-grid button{aspect-ratio:1;font-weight:600}
.cal-week{margin-bottom:6px;text-align:center;font-size:.68rem;font-weight:700;color:#7ee8cb}
.cal button.now{box-shadow:inset 0 0 0 1.5px #d9a441}
.cal button.sel{background:linear-gradient(135deg,#22d3a6,#38bdf8);color:#04130e;box-shadow:0 0 22px #38bdf8aa}
.cal-foot{display:flex;justify-content:space-between;margin-top:14px}
.cal-foot button{padding:9px 20px;font-weight:700}
`));
