// ---------- Accounts, categories, total balance, walk-in ----------
Object.assign(T, {
  total_money:['Total in all accounts','Tamam accounts ka total','تمام اکاؤنٹس کی کل رقم'],
  addAcc:['Add account','Account add karein','اکاؤنٹ شامل کریں'],
  accName:['New account name','Naye account ka naam','نئے اکاؤنٹ کا نام'],
  addCat:['+ Add category','+ Category add karein','+ زمرہ شامل کریں'],
  catName:['Category name','Category ka naam','زمرے کا نام'],
  walkSales:['Walk-in sales','Walk-in sales','عام گاہک کی فروخت'],
  wToday:['Today','Aaj','آج'], wMonth:['This month','Is mahine','اس مہینے'], wAll:['Recent total','Haliya total','حالیہ کل']
});
if (!STATS.includes('total_money')) STATS.push('total_money');

// n8n agar {result:{...}} bheje to andar wala object lo; har save ke baad balances taaza
let accts = [];
const plainApi = api;
api = async (path, body) => {
  const r = await plainApi(path, body);
  if (body) refreshAccounts();
  return r?.result ?? r;
};

function fillAccountSelects() {
  if (!accts.length) return;
  const sig = JSON.stringify(accts.map(a => [a.account, a.balance]));
  document.querySelectorAll('select').forEach(s => {
    if (s.dataset.sig === sig || !(s.dataset.sig || s.querySelector('option[value="easypaisa"]'))) return;
    const old = s.value;
    s.dataset.sig = sig;
    s.replaceChildren(...accts.map(a => new Option(`${a.account} (${money(a.balance)})`, a.account)));
    s.value = old;
    if (s.selectedIndex < 0) s.selectedIndex = 0;
  });
}
async function refreshAccounts() {
  if (!url || !key) return;
  try { accts = (await plainApi('/cash')).accounts || []; fillAccountSelects(); }
  catch (err) { console.error(err); }
}
new MutationObserver(fillAccountSelects).observe(document.body, { childList: true, subtree: true });

// Cash page: naya account
const accNew = el('input'), accRow = el('div', null, 'actions addrow');
const accBtn = button('', async () => {
  const name = accNew.value.trim();
  if (!name) return accNew.focus();
  accBtn.disabled = true;
  try {
    const r = await api('/cash-manage', { action: 'add_account', name });
    if (!r.ok) return cmMsg.textContent = r.error;
    accNew.value = cmMsg.textContent = '';
    await loadCash();
  } catch (err) { console.error(err); cmMsg.textContent = t('error'); }
  finally { accBtn.disabled = false; }
});
accNew.maxLength = 30;
accRow.append(field('accName', accNew), accBtn);
cmBox.append(accRow);

// Expenses: category dropdown + add button
const catSel = el('select'), catNew = el('input'), catRow = el('div', null, 'catpick'), catAddRow = el('div', null, 'catpick');
const catOpen = button('', () => { catAddRow.hidden = !catAddRow.hidden; catNew.focus(); });
const catSave = button('', async () => {
  const name = catNew.value.trim();
  if (!name) return catNew.focus();
  catSave.disabled = true;
  try {
    const r = await api('/expenses-manage', { action: 'add_category', name });
    if (!r.ok) return exMsg.textContent = r.error;
    exCat.value = name;
    catNew.value = '';
    catAddRow.hidden = true;
    await loadExpenses();
  } catch (err) { console.error(err); exMsg.textContent = t('error'); }
  finally { catSave.disabled = false; }
});
catNew.maxLength = 30;
catSave.className = 'btn primary';
catAddRow.hidden = true;
catRow.append(catSel, catOpen);
catAddRow.append(catNew, catSave);
const catField = exCat.closest('label'), catBox = el('div', null, 'fld'), catLabel = el('span');
catLabel.dataset.t = 'category';
catBox.append(catLabel, catRow, catAddRow);
catField.replaceWith(catBox);
catSel.onchange = () => exCat.value = catSel.value;

function drawCats() {
  const list = [...(exData?.categories || ['Rent','Electricity','Salary','Transport','Food','Other'])];
  if (exCat.value && !list.some(c => c.toLowerCase() === exCat.value.toLowerCase())) list.push(exCat.value);
  catSel.replaceChildren(...list.map(c => new Option(c, c)));
  catSel.value = list.find(c => c.toLowerCase() === exCat.value.toLowerCase()) || list[0];
  exCat.value = catSel.value;
}

// Walk-in sales window
const wkDlg = el('dialog', null, 'records'), wkHead = el('h2'), wkStats = el('div', null, 'stats'),
  wkBody = el('div', null, 'body'), wkClose = button('', () => wkDlg.close());
wkDlg.append(wkHead, wkStats, wkBody, wkClose);
document.body.append(wkDlg);

const wkBtn = button('', async () => {
  wkHead.textContent = t('walkSales');
  wkClose.textContent = t('close');
  wkStats.replaceChildren();
  wkBody.replaceChildren(el('p', t('loading'), 'empty'));
  wkDlg.showModal();
  try {
    const rows = (await api('/records')).sales.filter(s => s.customer === 'Walk-in' && s.status === 'confirmed');
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi',
      day: '2-digit', month: 'short', year: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const month = `${p.month} ${p.year}`, today = `${p.day} ${month}`;
    wkStats.replaceChildren(...[['wToday', s => s.date.startsWith(today)],
      ['wMonth', s => s.date.slice(3, 9) === month], ['wAll', () => true]].map(([label, match]) => {
      const list = rows.filter(match), d = el('div', null, 'stat');
      d.append(el('span', `${t(label)} (${list.length})`), el('b', money(list.reduce((a, s) => a + Number(s.total), 0))));
      return d;
    }));
    table(wkBody, rows.map(s => ({ date: s.date, ref: s.ref, items: s.items, total: money(s.total) })),
      ['date', 'ref', 'items', 'total']);
  } catch (err) {
    console.error(err);
    wkBody.replaceChildren(el('p', t('error'), 'empty'));
  }
});
salePage.querySelector('.bar').append(wkBtn);

document.head.append(el('style', `
.catpick{display:flex;gap:6px}
.catpick[hidden]{display:none}
.catpick select,.catpick input{flex:1;min-width:150px;border-radius:8px}
.catpick .btn{white-space:nowrap}
.addrow{margin-top:14px;padding-top:14px;border-top:1px solid var(--line);align-items:end}
@media screen and (max-width:800px){
  main .actions>.fld:has(.catpick){grid-column:1/-1}
  .catpick select,.catpick input{min-width:0}
  #overview .stats .stat:nth-child(6){grid-column:1/-1}
}`));

const addonRender = render;
render = function () {
  addonRender();
  wkBtn.textContent = t('walkSales');
  accBtn.textContent = t('addAcc');
  catOpen.textContent = t('addCat');
  catSave.textContent = t('saveEdit');
  catNew.placeholder = t('catName');
  catLabel.textContent = t('category');
  if (page === 'expenses') drawCats();
  fillAccountSelects();
};
refreshAccounts();
// ---------- WhatsApp status button alignment ----------
waBtn.style.margin = '0';
salePage.querySelector('.bar').append(waBtn);
// ---------- Instant tabs (data cache) ----------
const realFetch = window.fetch.bind(window);
const cache = new Map();

function pull(u, opt) {
  return realFetch(u, { ...opt, signal: AbortSignal.timeout(15000) }).then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  });
}
function remember(u, opt) {
  const e = { p: pull(u, opt), at: Date.now() };
  cache.set(u, e);
  e.p.catch(() => { if (cache.get(u) === e) cache.delete(u); });
  return e;
}

window.fetch = async (u, opt = {}) => {
  if ((opt.method || 'GET') !== 'GET') {      // save: purana data hata do
    cache.clear();
    try { return await realFetch(u, opt); }
    finally { cache.clear(); setTimeout(warm, 1000); }
  }
  let e = cache.get(u);
  if (!e) e = remember(u, opt);
  else if (Date.now() - e.at > 5000) {        // peeche se taaza karo
    e.at = Date.now();
    const p = pull(u, opt);
    p.then(() => { if (cache.get(u) === e) cache.set(u, { p, at: Date.now() }); }, () => {});
  }
  return new Response(await e.p, { headers: { 'Content-Type': 'application/json' } });
};

function warm() {
  if (!url || !key) return;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  const headers = { 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' };
  ['/dashboard-overview', '/products', '/sales-list', '/records', '/suppliers', '/purchases-list',
   '/customers', '/expenses-list', '/cash?date=' + today, `/reports?from=${today}&to=${today}`]
    .forEach(path => { if (!cache.has(url + path)) remember(url + path, { headers }); });
}

// Refresh button hamesha naya data laye
document.addEventListener('click', e => {
  if (e.target === $('refresh') || e.target === waRefresh) cache.clear();
}, true);
warm();
// ---------- Purchase discount % ----------
const purDisc = el('input');
purDisc.type = 'number'; purDisc.min = '0'; purDisc.max = '100'; purDisc.step = 'any';
purPay.prepend(field('discount', purDisc));

const discPct = () => Math.min(Math.max(Number(purDisc.value) || 0, 0), 100);
const netCost = c => round2(c.cost * (1 - discPct() / 100));
const netTotal = () => round2(purCart.reduce((a, c) => a + round2(c.qty * netCost(c)), 0));

drawPurTotals = function () {
  const total = netTotal(), paid = purPaid.value === '' ? total : Number(purPaid.value);
  purTotals.textContent = t('discount') + ': ' + money(round2(purTotal() - total)) + ' | ' +
    t('total') + ': ' + money(total) + ' | ' + t('due') + ': ' + money(round2(total - paid));
};
purPaid.oninput = purDisc.oninput = () => drawPurTotals();

const noDiscApi = api;
api = async (path, body) => {
  if (path !== '/purchases-create') return noDiscApi(path, body);
  body.items = purCart.map(c => ({ product_id: String(c.p.id), quantity: String(c.qty), cost: String(netCost(c)) }));
  if (purPaid.value === '') body.paid = String(netTotal());
  const r = await noDiscApi(path, body);
  if (r.ok) purDisc.value = '';
  return r;
};
// ---------- Shop settings ----------
Object.assign(T, {
  shopName:['Shop name','Dukaan ka naam','دکان کا نام'], phone:['Phone','Phone','فون'],
  address:['Address','Pata','پتہ'], ownerNo:['Owner WhatsApp','Malik ka WhatsApp','مالک کا واٹس ایپ']
});

const stBox = el('section', null, 'box'), stForm = el('div', null, 'actions'), stMsg = el('p');
const stIn = { name: el('input'), phone: el('input'), address: el('input'), owner: el('input') };
const stSave = button('', async () => {
  stSave.disabled = true;
  try {
    const body = Object.fromEntries(Object.entries(stIn).map(([k, i]) => [k, i.value.trim()]));
    const r = await api('/settings-save', body);
    stMsg.textContent = r.ok ? '✅' : r.error;
    if (r.ok) await loadShop();
  } catch (err) { console.error(err); stMsg.textContent = t('error'); }
  finally { stSave.disabled = false; }
});
stSave.className = 'btn primary';
stForm.append(field('shopName', stIn.name), field('phone', stIn.phone),
  field('address', stIn.address), field('ownerNo', stIn.owner), stSave);
stBox.append(stForm, stMsg);
$('settings').append(stBox);

async function loadShop() {
  if (!url || !key) return;
  try {
    const s = await api('/settings');
    for (const k in stIn) stIn[k].value = s[k] || '';
    Object.assign(SHOP, { name: s.name || '', address: s.address || '', phone: s.phone || '' });
  } catch (err) { console.error(err); }
}

const stRender = render;
render = function () {
  stRender();
  stSave.textContent = t('saveEdit');
  stBox.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
};
loadShop();
// ---------- Multiple summary numbers ----------
T.ownerNo = ['Daily summary numbers', 'Daily summary ke numbers', 'روزانہ رپورٹ کے نمبر'];
T.addNo = ['+ Add another number', '+ Ek aur number', '+ ایک اور نمبر'];
T.badNo = ['Enter a valid number, e.g. 03001234567', 'Sahi number likhein, jaise 03001234567', 'درست نمبر لکھیں'];

const noBox = el('div', null, 'fld'), noLabel = el('span'), noList = el('div', null, 'nolist');
noLabel.dataset.t = 'ownerNo';
const noAdd = button('', () => { noRow(''); noList.lastChild.firstChild.focus(); render(); });
noBox.append(noLabel, noList, noAdd);
stIn.owner.closest('label').replaceWith(noBox);

const noSync = () => stIn.owner.value = [...noList.querySelectorAll('input')]
  .map(i => i.value.trim()).filter(Boolean).join(',');

function noRow(value) {
  const row = el('div', null, 'norow'), input = el('input');
  input.type = 'tel';
  input.value = value;
  input.placeholder = '03001234567';
  input.oninput = noSync;
  const del = button('✕', () => {
    row.remove();
    if (!noList.children.length) noRow('');
    noSync();
  });
  row.append(input, del);
  noList.append(row);
}

const drawNos = () => {
  noList.replaceChildren();
  (stIn.owner.value || '').split(',').forEach(noRow);
};

const oneNoLoad = loadShop;
loadShop = async () => { await oneNoLoad(); drawNos(); };

const oneNoSave = stSave.onclick;
stSave.onclick = () => {
  noSync();
  const bad = stIn.owner.value.split(',').filter(Boolean)
    .some(n => !/^\+?[\d\s-]{10,16}$/.test(n));
  if (bad) return stMsg.textContent = t('badNo');
  return oneNoSave();
};

document.head.append(el('style', `
.nolist{display:grid;gap:8px;margin-bottom:8px}
.norow{display:flex;gap:8px}
.norow input{flex:1;min-width:0}
@media screen and (max-width:800px){ main .actions>.fld:has(.nolist){grid-column:1/-1} }`));

const noRender = render;
render = function () {
  noRender();
  noAdd.textContent = t('addNo');
  noLabel.textContent = t('ownerNo');
};
drawNos();
loadShop();
// ---------- Settings page redesign ----------
Object.assign(T, {
  s1:['Shop details','Dukaan ki details','دکان کی تفصیل'],
  s1h:['Shown on your invoices.','Ye invoice par nazar aata hai.','یہ انوائس پر نظر آتا ہے۔'],
  s2:['Daily report','Daily report','روزانہ رپورٹ'],
  s2h:['WhatsApp numbers that get the summary every night.','In WhatsApp numbers par har raat summary jati hai.','ان نمبروں پر ہر رات رپورٹ جاتی ہے۔'],
  s3:['Connection','Connection','کنکشن'],
  s3h:['Links this dashboard to n8n. Saved in this browser only.','Dashboard ko n8n se jorta hai. Sirf is browser mein save hota hai.','ڈیش بورڈ کو n8n سے جوڑتا ہے۔']
});

function stCard(title, hint, ...body) {
  const card = el('div', null, 'stcard'), side = el('div', null, 'stside'), main = el('div', null, 'stmain');
  const h = el('h3'), p = el('p');
  h.dataset.t = title;
  p.dataset.t = hint;
  side.append(h, p);
  main.append(...body);
  card.append(side, main);
  return card;
}

const numbers = stBox.querySelector('.nolist')?.parentElement || stIn.owner.closest('label');
const shopGrid = el('div', null, 'stgrid');
shopGrid.append(...[stIn.name, stIn.phone, stIn.address].map(i => i.closest('label')));

const conGrid = el('div', null, 'stgrid'), conOld = $('url').closest('section');
['url', 'key'].forEach(id => {
  const f = el('div', null, 'fld');
  f.append(document.querySelector(`label[for="${id}"]`), $(id));
  conGrid.append(f);
});

const stFoot = el('div', null, 'stfoot');
stFoot.append(stSave, stMsg);

stBox.className = 'stwrap';
stBox.replaceChildren(stCard('s1', 's1h', shopGrid), stCard('s2', 's2h', numbers), stFoot);
const conCard = stCard('s3', 's3h', conGrid, $('save'));
$('settings').replaceChildren(stBox, conCard);
conCard.classList.add('stwrap-item');
conOld.remove();

const designRender = render;
render = function () {
  designRender();
  $('settings').querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
};

document.head.append(el('style', `
#settings{max-width:880px}
.stcard{display:grid;grid-template-columns:220px 1fr;gap:24px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px;margin-bottom:14px}
.stside h3{margin:0 0 6px;font-size:1.05rem;color:var(--brand)}
.stside p{margin:0;font-size:.85rem;line-height:1.5;color:var(--mute)}
.stmain{display:grid;gap:14px;align-content:start;min-width:0}
.stgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.stgrid>.fld:last-child:nth-child(odd){grid-column:1/-1}
#settings .fld input{width:100%;min-height:44px;border-radius:8px}
#settings input:focus{outline:2px solid var(--brand);outline-offset:1px}
#settings .nolist+.btn{justify-self:start;border-style:dashed;color:var(--brand)}
.stfoot{display:flex;align-items:center;gap:12px;justify-content:flex-end;margin-bottom:22px}
.stfoot p{margin:0}
.stfoot .btn,#save{min-width:170px;min-height:44px}
#save{justify-self:end}
@media screen and (max-width:800px){
  .stcard{grid-template-columns:1fr;gap:12px;padding:16px}
  .stgrid{grid-template-columns:1fr}
  .stfoot{flex-direction:column-reverse;align-items:stretch}
  #save{justify-self:stretch}
}`));
render();
// ---------- Owner login ----------
const logout = () => { store.set('key', ''); store.set('until', '0'); location.reload(); };

if (!key || Date.now() > Number(store.get('until') || 0)) {
  key = '';
  store.set('key', '');
  const gate = el('div'), card = el('div'), u = el('input'), p = el('input'), msg = el('p');
  u.value = url; u.placeholder = 'n8n webhook URL';
  p.type = 'password'; p.placeholder = 'Password';
  const go1 = button('Login', async () => {
    const base = u.value.trim().replace(/\/+$/, '');
    go1.disabled = true;
    msg.textContent = '...';
    try {
      const res = await fetch(base + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ password: p.value })
      });
      const r = await res.json();
      if (!r.ok) return msg.textContent = r.error;
      store.set('url', base);
      store.set('key', r.key);
      store.set('until', String(Date.now() + 24 * 3600 * 1000));
      location.reload();
    } catch (err) {
      console.error(err);
      msg.textContent = 'Server se rabta nahi hua';
    } finally { go1.disabled = false; }
  });
  go1.className = 'btn primary';
  p.onkeydown = e => { if (e.key === 'Enter') go1.click(); };
  card.append(el('h2', 'Affordable Business Software'), u, p, go1, msg);
  card.style.cssText = 'display:grid;gap:12px;width:min(340px,90vw);background:var(--card);color:var(--ink);padding:26px;border-radius:16px';
  gate.style.cssText = 'position:fixed;inset:0;z-index:999;display:grid;place-items:center;background:var(--brand)';
  gate.append(card);
  document.body.append(gate);
} else {
  const out = button('Logout', logout);
  out.style.justifySelf = 'end';
  $('key').closest('.fld').hidden = true;
  conCard.querySelector('.stmain').append(out);
}
// ---------- Premium theme ----------
document.head.append(Object.assign(el('link'), { rel: 'stylesheet',
  href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap' }));

const NAV_ICONS = {
  overview:'M3 11l9-8 9 8M5 10v10h14V10', sales:'M3 4h2l3 12h10l3-9H6M9 20h.01M17 20h.01',
  purchases:'M5 8h14l-1 13H6zM9 8a3 3 0 016 0', expenses:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  products:'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8', customers:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M22 21c0-3-1-5-4-6',
  suppliers:'M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20h.01M18 20h.01', cash:'M3 7h18v12H3zM3 11h18M16 15h2',
  reports:'M4 20V10M10 20V4M16 20v-7M22 20H2', settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'
};

const themeRender = render;
render = function () {
  themeRender();
  [...$('nav').children].forEach((b, i) => {
    if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin',
      `<svg class="ni" viewBox="0 0 24 24"><path d="${NAV_ICONS[PAGES[i]] || ''}"/></svg>`);
  });
};

document.head.append(el('style', `
:root{--bg:#f5f6f4;--card:#fff;--ink:#101a17;--mute:#6a7772;--line:#e6eae8;--brand:#0c5a42;--mark:#d9a441;--bad:#c0362c;
  --shadow:0 1px 2px #0b1f180a,0 8px 24px #0b1f180d}
body,input,select,.btn,button{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
body{background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}

aside{background:linear-gradient(170deg,#0d3b2e,#06201a)}
.brand h1{letter-spacing:-.02em;font-weight:800}
.brand .code{font-size:.72rem!important;letter-spacing:.14em;text-transform:uppercase;color:var(--mark)}
nav button{display:flex;align-items:center;gap:11px;border-radius:10px;font-weight:500;transition:background .15s}
.ni{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

header h2{font-size:1.6rem;font-weight:800;letter-spacing:-.03em}

input,select,.btn{border-radius:10px;border-color:var(--line)}
input:focus,select:focus{outline:0;border-color:var(--brand);box-shadow:0 0 0 3px #0c5a4224}
.btn{font-weight:600;cursor:pointer;transition:transform .12s,box-shadow .12s,border-color .12s}
.btn:hover{border-color:var(--brand);box-shadow:var(--shadow)}
.btn:active{transform:scale(.97)}
.btn.primary{background:linear-gradient(135deg,#0f7254,#0a4a37);border-color:transparent;color:#fff}

section.box,.stcard{border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow)}
.fld>span{font-weight:600;font-size:.78rem}

.stat{border-radius:16px}
.stat span{font-size:.72rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--mute)}
.stat b{font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums}

main table th,.records table th{font-size:.7rem;text-transform:uppercase;letter-spacing:.07em;color:var(--mute);background:#f7f9f8}
main table td,main table th,.records table td,.records table th{border-color:var(--line);padding-block:12px}
main table td{font-variant-numeric:tabular-nums}

dialog{border-radius:18px;box-shadow:0 30px 80px #0006}
dialog::backdrop{background:#06201a99;backdrop-filter:blur(4px)}

@media screen and (min-width:801px){
  aside{padding-inline:12px}
  nav button{width:100%;padding:11px 14px;color:#c4d8d1}
  nav button:hover{background:#ffffff12;color:#fff}
  nav button.on{background:#ffffff1c;color:#fff;box-shadow:inset 3px 0 0 var(--mark)}
  main{padding:30px 36px}
  .stats{grid-template-columns:repeat(3,1fr);gap:16px;background:none;border:0}
  .stat{background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);padding:22px}
  .stat b{font-size:1.75rem}
  section.box{padding:22px;margin-bottom:18px}
  main table tr:hover td{background:#0c5a420a}
}
@media screen and (max-width:800px){
  body{background:var(--bg)}
  aside{box-shadow:0 8px 24px #06201a40}
  .stat:nth-child(3){background:linear-gradient(135deg,#0f7254,#073527)!important}
  .tabbar{box-shadow:0 -8px 24px #0b1f1814}
}`));
render();
// ---------- Professional brand header ----------
const bx = el('div', null, 'bx');
bx.innerHTML = `
  <div class="bx-logo"><svg viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM10 20v-5h4v5"/></svg></div>
  <div><strong>Affordable Business Software</strong><small>Project Dracarys</small></div>`;
document.querySelector('.brand').replaceWith(bx);

document.querySelector('.made').innerHTML = `
  <span class="bx-goal">Affordable software for small businesses</span>
  <span>A product of</span>
  <b>Depth Business Technologies</b>`;

document.head.append(el('style', `
.bx{display:flex;align-items:center;gap:10px;padding:4px 4px 16px;margin-bottom:10px;border-bottom:1px solid #ffffff1a}
.bx-logo{flex:none;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#f0c56a,#c98f2b);box-shadow:0 4px 12px #0004}
.bx-logo svg{width:22px;height:22px;fill:none;stroke:#0d3b2e;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.bx strong{display:block;color:#fff;font-size:.88rem;line-height:1.25;font-weight:700;letter-spacing:-.01em}
.bx small{display:block;margin-top:3px;color:var(--mark);font-size:.6rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.made{border-top:1px solid #ffffff1a}
.made span,.made b{display:block}
.made b{color:#fff;font-size:.74rem;margin-top:2px}
.made .bx-goal{color:#9fbdb3;margin-bottom:10px;line-height:1.5}

@media screen and (min-width:801px){
  nav button{padding:8px 14px}
}
@media screen and (min-width:801px) and (max-height:700px){
  .bx-goal{display:none!important}
  nav button{padding:6px 12px;font-size:.88rem}
}
@media screen and (max-width:800px){
  .bx{padding:0;margin:0;border:0}
  .bx strong{font-size:.95rem}
}`));
