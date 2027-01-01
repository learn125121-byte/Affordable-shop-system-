// ---------- Manual backup button ----------
Object.assign(T, {
  s4:['Data backup','Data backup','ڈیٹا بیک اپ'],
  s4h:['Sends a backup file to the first daily report number.','Backup file pehle daily report number par jati hai.','بیک اپ فائل پہلے رپورٹ نمبر پر جاتی ہے۔'],
  bkBtn:['Backup now','Abhi backup lein','ابھی بیک اپ لیں'],
  bkOk:['Backup sent to WhatsApp','Backup WhatsApp par bhej diya','بیک اپ واٹس ایپ پر بھیج دیا']
});

const bkMsg = el('p');
const bkNow = button('', async () => {
  bkNow.disabled = true;
  bkMsg.textContent = t('loading');
  try {
    const r = await api('/backup-now', {});
    bkMsg.textContent = r.ok ? '✅ ' + t('bkOk') : t('error');
  } catch (err) {
    console.error(err);
    bkMsg.textContent = t('error');
  } finally {
    bkNow.disabled = false;
  }
});
bkNow.className = 'btn primary';
bkNow.dataset.t = 'bkBtn';
$('settings').append(stCard('s4', 's4h', bkNow, bkMsg));
render();
// ---------- Restore from file ----------
Object.assign(T, {
  s5:['Restore data','Data wapas laayein','ڈیٹا بحال کریں'],
  s5h:['Replaces all current data. A backup of current data is sent to WhatsApp first.','Maujooda data badal jayega. Pehle us ka backup WhatsApp par jayega.','موجودہ ڈیٹا بدل جائے گا۔ پہلے اس کا بیک اپ واٹس ایپ پر جائے گا۔'],
  rsDrop:['Drop backup file here or click to select','Backup file yahan chhorein ya click karke chunein','بیک اپ فائل یہاں چھوڑیں یا منتخب کریں'],
  rsBtn:['Restore','Restore karein','بحال کریں']
});

const rsKeys = ['shops','accounts','expense_categories','products','customers','suppliers','sales',
  'sale_items','purchases','purchase_items','payments','expenses','stock_movements',
  'cash_transactions','sales_returns','notification_logs'];
let rsData = null, rsPick = 0;

const rsZone = el('label'), rsText = el('span'), rsFile = el('input'), rsMsg = el('p');
rsText.dataset.t = 'rsDrop';
rsFile.type = 'file';
rsFile.accept = '.json,application/json';
rsFile.hidden = true;
rsZone.append(rsText, rsFile);
rsZone.style.cssText = 'display:block;padding:26px 16px;text-align:center;border:2px dashed var(--line);border-radius:12px;cursor:pointer';

async function rsRead(file) {
  const pick = ++rsPick;
  rsData = null;
  rsGo.disabled = true;
  rsMsg.textContent = '';
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (pick !== rsPick) return;
    const missing = rsKeys.filter(k => !(k in d));
    if (missing.length || !Array.isArray(d.shops) || !d.shops.length)
      return rsMsg.textContent = '❌ Ye poori backup file nahi hai. Missing: ' + (missing.join(', ') || 'shops');
    rsData = d;
    rsGo.disabled = false;
    rsMsg.textContent = `✅ ${file.name} | Products: ${d.products?.length || 0}, Sales: ${d.sales?.length || 0}, Customers: ${d.customers?.length || 0}`;
  } catch (err) {
    console.error(err);
    if (pick === rsPick) rsMsg.textContent = '❌ File parhi nahi gayi';
  }
}

const rsGo = button('', async () => {
  if (!rsData) return;
  const word = prompt('Maujooda data is file se badal jayega. Tasdeeq ke liye RESTORE likhein:');
  if (word !== 'RESTORE') return;
  rsGo.disabled = rsFile.disabled = true;
  rsMsg.textContent = '⏳ Pehle backup, phir restore... page band na karein';
  try {
    const res = await fetch(url + '/restore-now', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
      body: JSON.stringify({ data: rsData }),
      signal: AbortSignal.timeout(120000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const r = await res.json();
    if (!r.ok) return rsMsg.textContent = '❌ Restore nahi hua: ' + r.error;
    rsMsg.textContent = '✅ Restore ho gaya';
    setTimeout(() => location.reload(), 2000);
  } catch (err) {
    console.error(err);
    rsMsg.textContent = '❌ Jawab nahi mila. Dobara dabane se pehle n8n → Executions check karein.';
  } finally {
    rsFile.disabled = false;
    rsGo.disabled = !rsData;
  }
});
rsGo.className = 'btn primary';
rsGo.dataset.t = 'rsBtn';
rsGo.disabled = true;

rsFile.onchange = () => { rsRead(rsFile.files[0]); rsFile.value = ''; };
['dragover', 'drop'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));
rsZone.ondrop = e => { e.preventDefault(); if (!rsFile.disabled) rsRead(e.dataTransfer.files[0]); };

$('settings').append(stCard('s5', 's5h', rsZone, rsGo, rsMsg));
render();
// ---------- Staff login ----------
if (key.startsWith('staff-')) {
  const actions = { '/products': 'products', '/customers': 'customers',
    '/sales-create': 'sale', '/customers-save': 'customer_add' };
  const reply = o => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });

  window.fetch = (u, opt = {}) => {
    const action = actions[String(u).slice(url.length).split('?')[0]];
    if (!action) return Promise.resolve(reply({ ok: false, error: 'Ijazat nahi',
      sales: [], deleted: [], rows: [], accounts: [] }));
    return realFetch(url + '/staff', { method: 'POST', headers: opt.headers,
      body: JSON.stringify({ action, data: opt.body ? JSON.parse(opt.body) : {} }),
      signal: AbortSignal.timeout(15000) });
  };

  historyOpen = deletedOpen = false;
  document.body.classList.add('staff');
  document.head.append(el('style', `
  body.staff #nav,body.staff .tabbar,body.staff .bar,body.staff #refresh{display:none!important}`));
  $('lang').parentElement.append(button('Logout', logout));

  const staffGo = go;
  go = () => staffGo('sales');
  go('sales');
}
// ---------- Barcode scanning ----------
T.sku = ['SKU / Barcode', 'SKU / Barcode', 'کوڈ / بارکوڈ'];
T.barcode = ['Scan barcode, or type and press Enter', 'Barcode scan karein ya likh kar Enter dabayein', 'بارکوڈ اسکین کریں'];
T.noCode = ['No product with this barcode', 'Is barcode ka product nahi', 'اس بارکوڈ کی کوئی چیز نہیں'];
T.noCam = ['Camera could not open (needs https or localhost)', 'Camera nahi khula (https ya localhost chahiye)', 'کیمرہ نہیں کھلا'];

const scanDlg = el('dialog', null, 'mini'), scanView = el('div'), scanMsg = el('p'),
  scanBtns = el('div', null, 'actions'), scanClose = button('', () => scanDlg.close());
scanView.id = 'scanView';
scanBtns.append(scanClose);
scanDlg.append(scanView, scanMsg, scanBtns);
document.body.append(scanDlg);
let scanner = null;

function stopScan() {
  const s = scanner;
  scanner = null;
  if (s) s.stop().then(() => s.clear()).catch(() => {});
}
scanDlg.addEventListener('close', stopScan);

async function openScan(done) {
  scanMsg.textContent = t('loading');
  scanClose.textContent = t('close');
  scanDlg.showModal();
  try {
    if (!window.Html5Qrcode) await new Promise((ok, fail) => {
      const sc = el('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
      sc.onload = ok;
      sc.onerror = fail;
      document.head.append(sc);
    });
    if (!scanDlg.open || scanner) return;
    const s = new Html5Qrcode('scanView');
    let found = false;
    await s.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 150 } }, code => {
      if (found) return;
      found = true;
      scanDlg.close();
      done(code);
    });
    scanner = s;
    scanMsg.textContent = '';
    if (!scanDlg.open) stopScan();
  } catch (err) {
    console.error(err);
    scanMsg.textContent = t('noCam');
  }
}

// Sales: scan karte hi bill mein
const bcRow = el('div'), bcIn = el('input'), bcCam = button('📷', () => openScan(addByCode));
bcRow.style.cssText = 'display:flex;gap:8px;margin:8px 0';
bcIn.style.cssText = 'flex:1;min-width:0';
bcRow.append(bcIn, bcCam);
top2.before(bcRow);

function addByCode(code) {
  const v = code.trim().toLowerCase();
  if (!v) return;
  bcIn.value = '';
  const p = products?.products.find(x => String(x.sku || '').trim().toLowerCase() === v);
  if (!p) return saleMsg.textContent = t('noCode') + ': ' + code;
  sProd.value = p.id;
  sQty.value = '1';
  addBtn.click();
  saleMsg.textContent = '✅ ' + p.product_name;
}
bcIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addByCode(bcIn.value); } };

// Products: camera se SKU bharein
const skuIn = document.querySelector('[data-f="sku"]');
const skuCam = button('📷 SKU', () => openScan(code => skuIn.value = code));
skuCam.style.alignSelf = 'end';
skuIn.closest('label').after(skuCam);

const bcRender = render;
render = function () {
  bcRender();
  bcIn.placeholder = t('barcode');
};
render();
// ---------- Thermal receipt ----------
T.receipt = ['Receipt', 'Parchi', 'پرچی'];
T.lastReceipt = ['🧾 Print receipt', '🧾 Parchi print karein', '🧾 پرچی پرنٹ کریں'];

const thermal = el('div'), thStyle = el('style'), thPage = el('style');
thermal.id = 'thermal';
document.body.append(thermal);
document.head.append(thStyle, thPage);
thStyle.textContent = `
#thermal{display:none;margin:0 auto;padding:0 2mm;box-sizing:border-box;background:#fff;color:#000;font:12px/1.4 Arial,sans-serif}
#thermal h3{margin:0;text-align:center;font-size:15px}
#thermal .c{text-align:center}
#thermal .r{display:flex;justify-content:space-between;gap:8px}
#thermal hr{border:0;border-top:1px dashed #000;margin:5px 0}
@media print{
body.thermal>#inv{display:none!important}
body.thermal>#thermal{display:block!important}
}`;

// normal invoice print par thermal setting hata do
const thClear = () => { document.body.classList.remove('thermal'); thPage.textContent = ''; };
const thBefore = window.print;
window.print = (...a) => { thClear(); return thBefore(...a); };
window.addEventListener('afterprint', thClear);

const paper = el('select');
['80', '58'].forEach(w => paper.append(new Option(w + ' mm', w)));
paper.value = store.get('paper') || '80';
paper.onchange = () => store.set('paper', paper.value);

function thRow(a, b, bold) {
  const r = el('div', null, 'r');
  r.append(el('span', a), el('span', b));
  if (bold) r.style.fontWeight = '700';
  return r;
}

function printThermal(s) {
  const total = round2(s.subtotal - s.discount), due = round2(total - s.paid);
  thermal.replaceChildren(
    el('h3', SHOP.name), el('div', SHOP.address, 'c'), el('div', SHOP.phone, 'c'), el('hr'),
    thRow(s.number, s.date), el('div', t('customer') + ': ' + s.customer), el('hr'),
    ...s.items.flatMap(i => [el('div', i.name),
      thRow(`${i.quantity} × ${money(i.price)}`, money(round2(i.quantity * i.price)))]),
    el('hr'),
    thRow(t('subtotal'), money(s.subtotal)),
    thRow(t('discount').replace(' %', ''), money(s.discount)),
    thRow(t('total'), money(total), true),
    thRow(t('paidAmt'), money(s.paid)),
    thRow(t('due'), money(due), true),
    el('hr'), el('div', t('thanks'), 'c'));

  const size = Number(paper.value), width = `${size - 6}mm`;
  thermal.style.cssText = `display:block;position:absolute;left:-9999px;width:${width}`;
  const height = Math.max(Math.ceil(thermal.offsetHeight * 25.4 / 96) + 10, size + 5);
  thermal.style.cssText = `width:${width}`;
  thPage.textContent = `@media print{@page{size:${size}mm ${height}mm;margin:0}}`;
  document.body.classList.add('thermal');
  realPrint();
}

// Nayi sale ke baad parchi (owner aur staff dono)
let lastSale = null;
const lastBtn = button('', () => lastSale && printThermal(lastSale)), thBar = el('div');
lastBtn.hidden = true;
thBar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
thBar.append(lastBtn, paper);
saleMsg.after(thBar);

const thSave = saveSaleBtn.onclick;
saveSaleBtn.onclick = async () => {
  const a = amounts(), before = reqId;
  const snap = { customer: sName.value || 'Walk-in', discount: a.disc, paid: a.paid,
    items: cart.map(c => ({ name: c.p.product_name, quantity: c.qty, price: Number(c.p.selling_price) })) };
  await thSave();
  if (reqId === before) return;   // sale save nahi hui
  snap.subtotal = round2(snap.items.reduce((x, i) => x + round2(i.quantity * i.price), 0));
  snap.number = saleMsg.textContent.match(/INV-\d+/)?.[0] || '';
  snap.date = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi',
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  lastSale = snap;
  lastBtn.hidden = false;
};

// Sales history se dobara parchi
async function printOld(s) {
  try {
    const d = await api('/sales-manage', { action: 'get', sale_id: String(s.id) });
    if (!d.ok) return alert(d.error);
    printThermal({ number: d.invoice, date: s.date, customer: d.customer || 'Walk-in', items: d.items,
      subtotal: Number(d.subtotal), discount: Number(d.discount), paid: Number(d.paid) });
  } catch (err) { console.error(err); alert(t('error')); }
}

const thRender = render;
render = function () {
  thRender();
  lastBtn.textContent = t('lastReceipt');
  if (historyBox.hidden || !salesList) return;
  historyTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n > 0) tr.lastChild.append(' ', button(t('receipt'), () => printOld(salesList[n - 1])));
  });
};

// Staff ke liye dukaan ki details yaad rakho
if (key.startsWith('staff-')) {
  try { Object.assign(SHOP, JSON.parse(store.get('shop'))); } catch {}
} else if (key) {
  api('/settings').then(s => {
    if (s?.name) store.set('shop', JSON.stringify({ name: s.name, address: s.address, phone: s.phone }));
  }).catch(err => console.error(err));
}
render();
// ---------- Customer statement ----------
T.statement = ['Statement', 'Hisaab bhejein', 'حساب بھیجیں'];
T.stSent = ['Statement sent', 'Statement bhej diya', 'حساب بھیج دیا'];

const lgRender = render;
render = function () {
  lgRender();
  if (custPage.hidden || custErr || !custList) return;
  const q = custFind.value.trim().toLowerCase();
  const rows = custList.filter(c => (c.name + ' ' + (c.whatsapp || '')).toLowerCase().includes(q));
  custTable.querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const c = rows[n - 1];
    const b = button(t('statement'), async () => {
      if (!confirm(t('statement') + ': ' + c.name + '?')) return;
      b.disabled = true;
      custMsg.textContent = t('loading');
      try {
        const r = await api('/customer-ledger', { customer_id: String(c.id) });
        custMsg.textContent = r.ok ? `✅ ${t('stSent')}: ${c.name}` : r.error;
      } catch (err) {
        console.error(err);
        custMsg.textContent = t('error');
      } finally {
        b.disabled = false;
        custMsg.scrollIntoView({ block: 'nearest' });
      }
    });
    b.disabled = !c.whatsapp;
    tr.lastChild.append(' ', b);
  });
};
render();
// ---------- Excel product import ----------
T.imTitle = ['Import from Excel', 'Excel se import', 'ایکسل سے درآمد'];
T.imTemplate = ['Download template', 'Template download karein', 'ٹیمپلیٹ ڈاؤن لوڈ کریں'];
T.imPick = ['Choose Excel file', 'Excel file chunein', 'ایکسل فائل منتخب کریں'];
T.imGo = ['Import', 'Import karein', 'درآمد کریں'];
T.imAdded = ['added', 'add hue', 'شامل ہوئے'];
T.imSkipped = ['skipped', 'chhor diye', 'چھوڑ دیے'];
T.row = ['Row', 'Row', 'قطار'];

const IM_COLS = ['name','barcode','category','purchase_price','selling_price','stock','minimum_stock'];
let imRows = [];

const xlsxLib = () => window.XLSX ? Promise.resolve() : new Promise((ok, fail) => {
  const sc = el('script');
  sc.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
  sc.onload = ok;
  sc.onerror = fail;
  document.head.append(sc);
});

const imBox = el('section', null, 'box'), imHead = el('h2'), imBar = el('div', null, 'actions'),
  imFile = el('input'), imMsg = el('p'), imOut = el('div');
imFile.type = 'file';
imFile.accept = '.xlsx,.xls,.csv';
imFile.hidden = true;

const imTpl = button('', async () => {
  try {
    await xlsxLib();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(
      [IM_COLS, ['Sugar 1kg', '8961234567890', 'Grocery', 150, 170, 50, 10]]), 'Products');
    XLSX.writeFile(wb, 'products-template.xlsx');
  } catch (err) { console.error(err); imMsg.textContent = t('error'); }
});

const imChoose = button('', () => imFile.click());

const imSave = button('', async () => {
  imSave.disabled = true;
  imMsg.textContent = t('loading');
  try {
    const r = await api('/products-import', { rows: imRows });
    if (!r.ok) return imMsg.textContent = r.error;
    imMsg.textContent = `✅ ${r.added} ${t('imAdded')}, ${r.skipped.length} ${t('imSkipped')}`;
    if (r.skipped.length) table(imOut, r.skipped.map(x => ({ row: x.row, name: x.name, errorText: x.error })),
      ['row', 'name', 'errorText']);
    else imOut.replaceChildren();
    imRows = [];
    loadProducts();
  } catch (err) {
    console.error(err);
    imMsg.textContent = t('error');
  } finally {
    imSave.disabled = !imRows.length;
  }
});
imSave.className = 'btn primary';
imSave.disabled = true;

imFile.onchange = async () => {
  const file = imFile.files[0];
  imFile.value = '';
  if (!file) return;
  imRows = [];
  imSave.disabled = true;
  imOut.replaceChildren();
  imMsg.textContent = t('loading');
  try {
    await xlsxLib();
    const wb = XLSX.read(await file.arrayBuffer(), { codepage: 65001 });
    const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    imRows = data.map(o => {
      const row = { row: o.__rowNum__ + 1 };
      Object.entries(o).forEach(([k, v]) => {
        const col = k.trim().toLowerCase().replace(/\s+/g, '_');
        if (IM_COLS.includes(col)) row[col] = String(v).trim();
      });
      return row;
    });
    if (!imRows.length || !('name' in imRows[0])) {
      imRows = [];
      return imMsg.textContent = '❌ File khali hai ya "name" column nahi. Template use karein.';
    }
    imSave.disabled = false;
    imMsg.textContent = `${file.name}: ${imRows.length} products`;
    table(imOut, imRows.slice(0, 5).map(x => ({ name: x.name, sku: x.barcode, price: x.selling_price, stock: x.stock })),
      ['name', 'sku', 'price', 'stock']);
  } catch (err) {
    console.error(err);
    imMsg.textContent = '❌ File parhi nahi gayi';
  }
};

imBar.append(imTpl, imChoose, imSave);
imBox.append(imHead, imBar, imFile, imMsg, imOut);
$('products').firstElementChild.after(imBox);

const imRender = render;
render = function () {
  imRender();
  imHead.textContent = t('imTitle');
  imTpl.textContent = t('imTemplate');
  imChoose.textContent = t('imPick');
  imSave.textContent = t('imGo');
};
render();
// ---------- Google Sheets import ----------
T.gsPick = ['Import from Google Sheet', 'Google Sheet se import', 'گوگل شیٹ سے درآمد'];
T.gsAsk = ['Paste the Google Sheet link', 'Google Sheet ka link paste karein', 'گوگل شیٹ کا لنک پیسٹ کریں'];
T.gsFail = ['Sheet could not be read. Set sharing to "Anyone with the link".',
  'Sheet nahi parhi gayi. Sharing "Anyone with the link" karein.', 'شیٹ نہیں پڑھی گئی۔ شیئرنگ چیک کریں۔'];

const gsBtn = button('', async () => {
  const link = prompt(t('gsAsk'), store.get('gsLink'));
  if (!link) return;
  const id = link.match(/\/spreadsheets\/d\/([\w-]{20,})/)?.[1];
  if (!id) return imMsg.textContent = t('gsFail');
  const gid = link.match(/[#&?]gid=(\d+)/)?.[1];
  const tab = gid ? `&gid=${gid}` : '';
  const base = `https://docs.google.com/spreadsheets/d/${id}`;

  const get = async u => {
    const res = await realFetch(u, { signal: AbortSignal.timeout(15000) });
    const text = await res.text();
    if (!res.ok || text.trim().startsWith('<')) throw new Error('Sheet HTTP ' + res.status);
    return text;
  };

  gsBtn.disabled = true;
  imMsg.textContent = t('loading');
  try {
    const text = await get(`${base}/export?format=csv${tab}`)
      .catch(() => get(`${base}/gviz/tq?tqx=out:csv&headers=1${tab}`));
    await xlsxLib();
    const wb = XLSX.read(text, { type: 'string', raw: true });
    const dt = new DataTransfer();
    dt.items.add(new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'Google-Sheet.xlsx'));
    imFile.files = dt.files;
    await imFile.onchange();
    store.set('gsLink', link);
  } catch (err) {
    console.error(err);
    imMsg.textContent = t('gsFail');
  } finally {
    gsBtn.disabled = false;
  }
});
imBar.insertBefore(gsBtn, imSave);

const gsRender = render;
render = function () {
  gsRender();
  gsBtn.textContent = t('gsPick');
};
render();
// ---------- Import preview: har row ki wajah ----------
T.imWill = ['Will be added', 'Add hoga', 'شامل ہوگا'];

const oneImFile = imFile.onchange;
imFile.onchange = async () => {
  await oneImFile();
  if (!imRows.length) return;
  const rows = imRows, title = imMsg.textContent;
  imSave.disabled = true;
  imMsg.textContent = t('loading');
  try {
    const r = await api('/products-import', { preview_rows: rows });
    if (rows !== imRows) return;
    if (!r.ok) return imMsg.textContent = r.error;
    const why = new Map(r.skipped.map(x => [String(x.row), x.error]));
    table(imOut, rows.map(x => ({
      row: x.row, name: x.name || '—', sku: x.barcode, cost: x.purchase_price,
      price: x.selling_price, stock: x.stock,
      status: why.has(String(x.row)) ? '❌ ' + why.get(String(x.row)) : '✅ ' + t('imWill')
    })), ['row', 'name', 'sku', 'cost', 'price', 'stock', 'status']);
    imMsg.textContent = `${title} | ✅ ${r.added} | ❌ ${r.skipped.length}`;
    imSave.disabled = !r.added;
  } catch (err) {
    console.error(err);
    imMsg.textContent = t('error');
  }
};
// ---------- Product delete ----------
async function deleteProduct(p) {
  if (!confirm(t('del') + ': ' + p.product_name + '?')) return;
  try {
    const r = await api('/products-update', { action: 'delete', id: String(p.id) });
    if (!r.ok) return alert(r.error);
    loadProducts();
  } catch (err) { console.error(err); alert(t('error')); }
}

// ---------- Edit popup (product, supplier, customer, expense) ----------
const editDlg = el('dialog', null, 'popform'), editHead = el('h2'), editBody = el('div', null, 'pop');
editDlg.append(editHead, editBody);
document.body.append(editDlg);

const prodBox = $('products').firstElementChild;
const popups = [
  { page: 'products', on: () => editId, nodes: [prodBox], cancel: () => fillForm(null) },
  { page: 'suppliers', on: () => supEdit, nodes: [supForm, supMsg], cancel: () => fillSup(null) },
  { page: 'customers', on: () => custEdit, nodes: [custForm, custMsg], cancel: () => fillCust(null) },
  { page: 'expenses', on: () => exId, nodes: [exBox], cancel: () => fillExpense(null) }
];
let popNow = null, popMarks = [];

function syncPopup() {
  const next = popups.find(x => x.page === page && x.on()) || null;
  if (next === popNow) return;
  if (popNow) {
    popNow.nodes.forEach((n, i) => popMarks[i].replaceWith(n));
    popNow = null;
    if (editDlg.open) editDlg.close();
  }
  if (next) {
    popMarks = next.nodes.map(n => { const m = document.createComment('popup'); n.before(m); return m; });
    editBody.append(...next.nodes);
    popNow = next;
    editHead.hidden = next.page === 'products';
    editDlg.showModal();
  }
}
editDlg.addEventListener('close', () => { if (popNow && !editDlg.open) popNow.cancel(); });

document.head.append(el('style', `
.popform{margin:auto;width:min(620px,94vw);max-height:90vh;overflow:auto;padding:0;border:0;border-radius:14px;background:var(--card);color:var(--ink)}
.popform>h2{margin:0;padding:14px 20px;background:var(--brand);color:#fff;border-bottom:3px solid var(--mark)}
.popform .pop{padding:18px}
.popform section.box{border:0;box-shadow:none;padding:0;margin:0}
.popform .actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0;align-items:end}
.popform .actions>*{min-width:0}
.popform .actions input,.popform .actions select{width:100%;min-width:0}
@media(max-width:560px){.popform .actions{grid-template-columns:1fr}}
`));

const popRender = render;
render = function () {
  popRender();
  prodBox.querySelector('h2').textContent = t(editId ? 'editProduct' : 'newProduct');
  editHead.textContent = t('edit');
  syncPopup();
  if (page !== 'products' || !products) return;
  const q = $('pSearch').value.trim().toLowerCase();
  const list = products.products.filter(p => (p.product_name + ' ' + (p.sku || '')).toLowerCase().includes(q));
  $('pList').querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const b = button(t('del'), () => deleteProduct(list[n - 1]));
    b.style.color = 'var(--bad)';
    tr.lastChild.append(' ', b);
  });
};
render();
// ---------- Expense category report ----------
T.catRep = ['Expenses by category', 'Category wise kharcha', 'زمرہ وار اخراجات'];
T.year = ['This year', 'Is saal', 'اس سال'];
T.sel = ['Selected dates', 'Chuni hui tareekh', 'منتخب تاریخ'];

const crBox = el('section', null, 'box'), crHead = el('h2'), crBody = el('div');
crBox.append(crHead, crBody);
rpStats.after(crBox);
const CR = ['tday', 'week', 'month', 'year', 'sel', 'total'];

const crRender = render;
render = function () {
  crRender();
  if (rpPage.hidden) return;
  crHead.textContent = t('catRep');
  const list = rp?.catsum;
  const toRow = (category, get) => ({ category, ...Object.fromEntries(CR.map(k => [k, money(get(k))])) });
  table(crBody, list && [...list.map(r => toRow(r.category, k => r[k])),
    toRow(t('total'), k => list.reduce((a, r) => a + Number(r[k]), 0))], ['category', ...CR]);
};

