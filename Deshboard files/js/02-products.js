// ---------- Products page ----------
Object.assign(T, {
  sku:['SKU','SKU','کوڈ'], category:['Category','Category','زمرہ'],
  cost:['Purchase price','Khareed qeemat','قیمت خرید'], price:['Selling price','Farokht qeemat','قیمت فروخت'],
  stockValue:['Stock value','Stock ki maliyat','اسٹاک کی مالیت'],
  search:['Search product','Product talash karein','چیز تلاش کریں'],
  loading:['Loading...','Load ho raha hai...','لوڈ ہو رہا ہے...']
});

let products = null, pErr = '';

const baseRender = render;
render = function () {
  baseRender();
  const on = page === 'products';
  $('products').hidden = !on;
  if (!on) return;
  $('soon').hidden = true;
  $('refresh').hidden = false;
  $('msg').textContent = pErr ? t(pErr) : '';
  $('pSearch').placeholder = t('search');
  $('pValue').textContent = t('stockValue') + ': ' + money(products?.stock_value);

  if (!products) {
    $('pList').replaceChildren(el('p', pErr ? '' : t('loading'), 'empty'));
    return;
  }
  const q = $('pSearch').value.trim().toLowerCase();
  const rows = products.products
    .filter(p => (p.product_name + ' ' + (p.sku || '')).toLowerCase().includes(q))
    .map(p => ({
      name: p.product_name, sku: p.sku, category: p.category,
      cost: money(p.purchase_price), price: money(p.selling_price),
      stock: p.is_low ? '⚠️ ' + p.stock_quantity : p.stock_quantity,
      min_stock: p.minimum_stock
    }));
  table($('pList'), rows, ['name','sku','category','cost','price','stock','min_stock']);
};

async function loadProducts() {
  products = null;
  pErr = (!url || !key) ? 'setup' : '';
  render();
  if (pErr) return;
  try {
    const res = await fetch(url + '/products', {
      headers: { 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    products = await res.json();
  } catch (err) {
    console.error(err);
    pErr = 'error';
  }
  render();
}

const baseGo = go;
go = function (p) {
  baseGo(p);
  if (p === 'products') loadProducts();
};

$('refresh').onclick = () => page === 'products' ? loadProducts() : load();
$('pSearch').oninput = () => render();

// ---------- Add product ----------
const fields = document.querySelectorAll('[data-f]');
const labelKey = { name:'name', sku:'sku', category:'category', purchase_price:'cost',
  selling_price:'price', stock:'stock', minimum_stock:'min_stock' };

const listRender = render;
render = function () {
  listRender();
  fields.forEach(i => {
    i.placeholder = t(labelKey[i.dataset.f]);
    i.setAttribute('aria-label', i.placeholder);
  });
};

function note(text, ok) {
  $('pAddMsg').textContent = text;
  $('pAddMsg').style.color = ok ? 'var(--brand)' : 'var(--bad)';
}

$('pAdd').onclick = async () => {
  if (!url || !key) return note(t('setup'));
  const body = {};
  fields.forEach(i => body[i.dataset.f] = i.value.trim());
  $('pAdd').disabled = true;   // double click se bachao
  note('');
  try {
    const res = await fetch(url + '/products-add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const out = await res.json();
    if (!out.ok) return note(out.error);
    fields.forEach(i => i.value = i.type === 'number' ? '0' : '');
    note('✅ ' + body.name, true);
    loadProducts();
  } catch (err) {
    console.error(err);
    note(t('error'));
  } finally {
    $('pAdd').disabled = false;
  }
};

// ---------- Edit / deactivate ----------
Object.assign(T, {
  edit:['Edit','Edit','ترمیم'], off:['Deactivate','Band karein','غیر فعال کریں'],
  saveEdit:['Save changes','Tabdeeli save karein','تبدیلی محفوظ کریں'],
  cancel:['Cancel','Cancel','منسوخ'],
  editProduct:['Edit product','Product edit karein','چیز میں ترمیم'],
  confirmOff:['Deactivate this product?','Ye product band karna hai?','کیا یہ چیز غیر فعال کریں؟']
});

let editId = null;
const addProduct = $('pAdd').onclick;
const stockInput = document.querySelector('[data-f="stock"]');
const cancelBtn = el('button', '', 'btn');
cancelBtn.style.alignSelf = 'end';
$('pAdd').after(cancelBtn);

function button(label, action) {
  const b = el('button', label, 'btn');
  b.onclick = action;
  return b;
}

function fillForm(p) {
  editId = p ? p.id : null;
  const src = p ? { ...p, name: p.product_name, stock: p.stock_quantity } : {};
  fields.forEach(i => i.value = src[i.dataset.f] ?? (i.type === 'number' ? '0' : ''));
  stockInput.disabled = !!p;   // stock sirf adjustment se badlega
  note('');
  render();
}

async function updateProduct(body) {
  try {
    const res = await fetch(url + '/products-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const out = await res.json();
    if (!out.ok) note(out.error);
    return out.ok;
  } catch (err) {
    console.error(err);
    note(t('error'));
    return false;
  }
}

$('pAdd').onclick = async () => {
  if (!editId) return addProduct();
  const body = { action: 'edit', id: String(editId) };
  fields.forEach(i => body[i.dataset.f] = i.value.trim());
  $('pAdd').disabled = true;
  if (await updateProduct(body)) {
    fillForm(null);
    note('✅ ' + body.name, true);
    loadProducts();
  }
  $('pAdd').disabled = false;
};

cancelBtn.onclick = () => fillForm(null);

async function deactivate(p) {
  if (!confirm(t('confirmOff') + '\n' + p.product_name)) return;
  if (!await updateProduct({ action: 'deactivate', id: String(p.id) })) return;
  if (editId === p.id) fillForm(null);
  loadProducts();
}

const formRender = render;
render = function () {
  formRender();
  const title = t(editId ? 'editProduct' : 'newProduct');
  document.querySelector('#products h2').textContent = title;
  $('pAdd').textContent = t(editId ? 'saveEdit' : 'newProduct');
  cancelBtn.textContent = t('cancel');
  cancelBtn.hidden = !editId;
  if (page !== 'products' || !products) return;

  const q = $('pSearch').value.trim().toLowerCase();
  const list = products.products
    .filter(p => (p.product_name + ' ' + (p.sku || '')).toLowerCase().includes(q));
  $('pList').querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return tr.append(el('th'));
    const p = list[n - 1];
    const td = el('td');
    td.append(
      button(t('edit'), () => { fillForm(p); scrollTo(0, 0); }), ' ',
      button(t('off'), () => deactivate(p))
    );
    tr.append(td);
  });
};

// ---------- Stock adjust / history ----------
Object.assign(T, {
  history:['History','History','تاریخچہ'], quantity:['Quantity','Miqdaar','مقدار'],
  notes:['Reason','Wajah','وجہ'], stockIn:['Stock in','Stock aaya','اسٹاک آیا'],
  stockOut:['Stock out','Stock nikla','اسٹاک نکلا'], close:['Close','Band karein','بند کریں'],
  needBoth:['Enter quantity and reason.','Miqdaar aur wajah likhein.','مقدار اور وجہ لکھیں۔']
});

let sel = null, mode = '', moves = null;
const panel = el('section', null, 'box');
const head = el('h2'), form = el('div', null, 'actions'), info = el('p'), out = el('div');
const type = el('select'), qty = el('input'), why = el('input');
type.append(new Option('', 'in'), new Option('', 'out'));
qty.type = 'number'; qty.min = '0'; qty.step = 'any';

function field(labelKey, input) {
  const l = el('label', null, 'fld'), s = el('span');
  s.dataset.t = labelKey;
  l.append(s, input);
  return l;
}

const okBtn = button('', saveStock);
okBtn.className = 'btn primary';
okBtn.style.alignSelf = type.style.alignSelf = 'end';
const closeBtn = button('', () => { panel.hidden = true; sel = null; });
form.append(type, field('quantity', qty), field('notes', why), okBtn);
panel.append(head, form, info, out, closeBtn);
panel.hidden = true;
$('products').append(panel);

async function api(path, body) {
  const res = await fetch(url + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

async function openPanel(p, m) {
  sel = p; mode = m; moves = null;
  info.textContent = qty.value = why.value = '';
  panel.hidden = false;
  render();
  panel.scrollIntoView();
  if (m !== 'history') return;
  try {
    const data = await api('/stock-history?product_id=' + p.id);
    if (sel !== p || mode !== 'history') return;
    moves = data.history;
  } catch (err) {
    console.error(err);
    info.textContent = t('error');
  }
  render();
}

async function saveStock() {
  if (!(Number(qty.value) > 0) || !why.value.trim()) return info.textContent = t('needBoth');
  okBtn.disabled = true;   // double click se bachao
  try {
    const r = await api('/stock-adjust', {
      id: String(sel.id), type: type.value, quantity: qty.value, note: why.value.trim()
    });
    if (!r.ok) return info.textContent = r.error;
    panel.hidden = true;
    sel = null;
    loadProducts();
  } catch (err) {
    console.error(err);
    info.textContent = t('error');
    loadProducts();
  } finally {
    okBtn.disabled = false;
  }
}

const stockRender = render;
render = function () {
  stockRender();
  type.options[0].text = t('stockIn');
  type.options[1].text = t('stockOut');
  okBtn.textContent = t('save');
  closeBtn.textContent = t('close');
  panel.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));

  if (sel) {
    head.textContent = sel.product_name + ': ' + t(mode === 'history' ? 'history' : 'stock');
    form.hidden = mode === 'history';
    out.hidden = mode !== 'history';
    if (moves) table(out, moves, ['date', 'type', 'quantity', 'notes']);
    else out.replaceChildren(el('p', t('loading'), 'empty'));
  }
  if (page !== 'products' || !products) return;

  const q = $('pSearch').value.trim().toLowerCase();
  const list = products.products
    .filter(p => (p.product_name + ' ' + (p.sku || '')).toLowerCase().includes(q));
  $('pList').querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const p = list[n - 1];
    tr.lastChild.append(' ',
      button(t('stock'), () => openPanel(p, 'stock')), ' ',
      button(t('history'), () => openPanel(p, 'history')));
  });
};

