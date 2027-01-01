  // Mobile (http) par crypto.randomUUID nahi hota
if (!crypto.randomUUID) {
  crypto.randomUUID = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
    (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
}
const PAGES = ['overview','sales','purchases','expenses','products','customers','suppliers','cash','reports','settings'];
const STATS = ['today_sales','today_expenses','cash_in_hand','receivables','payables'];

// Har key: [English, Roman Urdu, Urdu]
const T = {
  overview:['Overview','Khulasa','خلاصہ'], sales:['Sales','Bikri','فروخت'],
  purchases:['Purchases','Khareedari','خریداری'], expenses:['Expenses','Kharchay','اخراجات'],
  products:['Products','Products','اشیاء'], customers:['Customers','Gahak','گاہک'],
  suppliers:['Suppliers','Suppliers','سپلائرز'], cash:['Cash Management','Cash Hisaab','نقد رقم'],
  reports:['Reports','Reports','رپورٹس'], settings:['Settings','Settings','ترتیبات'],
  today_sales:["Today's sales",'Aaj ki bikri','آج کی فروخت'],
  today_expenses:["Today's expenses",'Aaj ka kharcha','آج کے اخراجات'],
  cash_in_hand:['Cash in hand','Haath mein cash','موجود نقد'],
  receivables:['Total receivables','Lena hai','وصول طلب رقم'],
  payables:['Total payables','Dena hai','واجب الادا رقم'],
  recent:['Recent transactions','Haaliya transactions','حالیہ لین دین'],
  low:['Low stock','Kam stock','کم اسٹاک'],
  newSale:['New sale','Nayi sale','نئی فروخت'], newPurchase:['New purchase','Nayi khareedari','نئی خریداری'],
  newExpense:['Add expense','Kharcha likhein','خرچہ درج کریں'], newProduct:['Add product','Product add karein','نئی چیز شامل کریں'],
  refresh:['Refresh','Refresh','تازہ کریں'], save:['Save settings','Settings save karein','ترتیبات محفوظ کریں'],
  key:['Access key','Access key','رسائی کلید'],
  soon:['This section will be built in a later phase.','Ye section agle phase mein banega.','یہ حصہ اگلے مرحلے میں بنے گا۔'],
  none:['No records yet.','Abhi koi record nahi.','ابھی کوئی ریکارڈ نہیں۔'],
  setup:['Add your webhook URL and access key in Settings.','Settings mein webhook URL aur access key dalein.','ترتیبات میں ویب ہک یو آر ایل اور رسائی کلید درج کریں۔'],
  error:['Could not load data. Check that n8n is running and Settings are correct.','Data load nahi hua. Check karein n8n chal raha hai aur Settings sahi hain.','ڈیٹا لوڈ نہیں ہوا۔ این ایٹ این اور ترتیبات چیک کریں۔'],
  date:['Date','Tareekh','تاریخ'], type:['Type','Qisam','قسم'], ref:['Reference','Reference','حوالہ'],
  amount:['Amount','Raqam','رقم'], name:['Product','Product','چیز'], stock:['Stock','Stock','اسٹاک'], min_stock:['Minimum','Kam az kam','کم از کم']
};

const $ = id => document.getElementById(id);
const store = {
  get(k, s = localStorage) { try { return s.getItem(k) || ''; } catch { return ''; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch {} }
};
let lang = store.get('lang') || 'en', page = 'overview', data = null, msgKey = '';
let url = store.get('url'), key = '';
key = store.get('key');

const t = k => T[k][{en:0, rm:1, ur:2}[lang]];
const money = v => v == null ? '—' : 'Rs ' + Number(v).toLocaleString('en-PK');

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;   // innerHTML nahi: XSS se bachao
  if (cls) e.className = cls;
  return e;
}

function table(box, rows, cols) {
  box.replaceChildren();
  if (!rows?.length) return box.append(el('p', t('none'), 'empty'));
  const tb = el('table'), head = el('tr');
  cols.forEach(c => head.append(el('th', t(c))));
  tb.append(head);
  rows.forEach(r => {
    const tr = el('tr');
    cols.forEach(c => tr.append(el('td', c === 'amount' ? money(r[c]) : r[c] ?? '—')));
    tb.append(tr);
  });
  box.append(tb);
}

function render() {
  document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  $('title').textContent = t(page);
  $('nav').replaceChildren(...PAGES.map(p => {
    const b = el('button', t(p), p === page ? 'on' : '');
    b.onclick = () => go(p);
    return b;
  }));
  $('overview').hidden = page !== 'overview';
  $('settings').hidden = page !== 'settings';
  $('soon').hidden = page === 'overview' || page === 'settings';
  $('refresh').hidden = page !== 'overview';
  $('stats').replaceChildren(...STATS.map(s => {
    const d = el('div', null, 'stat');
    d.append(el('span', t(s)), el('b', money(data?.[s])));
    return d;
  }));
  table($('recent'), data?.recent, ['date','type','ref','amount']);
  table($('low'), data?.low_stock, ['name','stock','min_stock']);
  $('msg').textContent = msgKey ? t(msgKey) : '';
}

function go(p) { page = p; render(); }

async function load() {
  data = null;
  if (!url || !key) { msgKey = 'setup'; return render(); }
  msgKey = ''; render();
  try {
    const res = await fetch(url + '/dashboard-overview', {
      headers: { 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    data = await res.json();
  } catch (err) {
    console.error(err);
    msgKey = 'error';
  }
  render();
}

$('lang').value = lang;
$('lang').onchange = e => { lang = e.target.value; store.set('lang', lang); render(); };
$('refresh').onclick = load;
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('url').value = url;
$('key').value = key;
$('save').onclick = () => {
  url = $('url').value.trim().replace(/\/+$/, '');
  key = $('key').value.trim();
  store.set('url', url);
   store.set('key', key);
  page = 'overview';
  load();
};

