// ---------- Low stock order to supplier ----------
(() => {
  const dlg = el('dialog', null, 'mini'), head = el('h2', 'Supplier ko order'),
    sup = el('select'), list = el('div'), msg = el('p'), btns = el('div', null, 'actions');
  const supLabel = el('label', null, 'fld');
  supLabel.append(el('span', 'Supplier'), sup);

  const send = button('WhatsApp bhejein', async () => {
    const items = [...list.querySelectorAll('input')]
      .filter(i => Number(i.value) > 0)
      .map(i => ({ id: i.dataset.id, quantity: i.value }));
    if (!sup.value) return msg.textContent = 'Supplier chunein';
    if (!items.length) return msg.textContent = 'Miqdaar likhein';
    send.disabled = true;
    msg.textContent = 'Bhej rahe hain...';
    try {
      const r = await api('/reorder-send', { supplier_id: sup.value, items });
      msg.textContent = r.ok ? '✅ Order bhej diya' : r.error;
      if (!r.ok) send.disabled = false;
    } catch (err) {
      console.error(err);
      msg.textContent = 'Jawab nahi mila. Dobara bhejne se pehle WhatsApp check karein.';
      send.disabled = false;
    }
  });
  send.className = 'btn primary';
  btns.append(send, button('Band karein', () => dlg.close()));
  dlg.append(head, supLabel, list, msg, btns);
  document.body.append(dlg);

  const open = button('📦 Low stock order', async () => {
    msg.textContent = 'Load ho raha hai...';
    list.replaceChildren();
    send.disabled = true;
    dlg.showModal();
    try {
      const [p, s] = await Promise.all([api('/products'), api('/suppliers')]);
      const low = p.products.filter(x => x.is_low);
      sup.replaceChildren(new Option('—', ''), ...s.suppliers.map(x => new Option(x.name, x.id)));
      list.replaceChildren(...low.map(x => {
        const row = el('label', null, 'fld'), qty = el('input');
        qty.type = 'number';
        qty.min = '0';
        qty.step = 'any';
        qty.dataset.id = x.id;
        qty.value = Math.max(Number(x.minimum_stock) * 2 - Number(x.stock_quantity), 1);
        row.append(el('span', `${x.product_name} (stock ${x.stock_quantity})`), qty);
        return row;
      }));
      msg.textContent = low.length ? '' : 'Koi product low stock mein nahi';
      send.disabled = !low.length;
    } catch (err) {
      console.error(err);
      msg.textContent = 'Data load nahi hua';
    }
  });
  $('overview').querySelector('.actions').append(open);

  document.head.append(el('style', `
  dialog.mini[open]{max-height:90vh;overflow:auto}`));
})();
// ---------- Installable offline app ----------
document.head.append(
  Object.assign(el('link'), { rel: 'manifest', href: 'manifest.json' }),
  Object.assign(el('link'), { rel: 'icon', href: 'icon.svg' }));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
// ---------- Offline data ----------
(() => {
  const clearSaved = () => Object.keys(localStorage)
    .filter(k => k.startsWith('off:')).forEach(k => localStorage.removeItem(k));
  // logout ya doosra user: purana data hatao
  if (!key || localStorage.getItem('offOwner') !== key) clearSaved();
  if (!key) return;
  localStorage.setItem('offOwner', key);

  const bar = el('div');
  bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;padding:6px;text-align:center;font-size:.8rem;background:#b45309;color:#fff';
  bar.hidden = true;
  document.body.append(bar);

  const netFetch = window.fetch;
  window.fetch = async (u, o = {}) => {
    if ((o.method || 'GET') !== 'GET' || !String(u).startsWith(url + '/')) return netFetch(u, o);
    const id = 'off:' + String(u).slice(url.length);
    const saved = () => {
      const s = JSON.parse(localStorage.getItem(id) || 'null');
      if (!s) return null;
      bar.textContent = 'Offline: ' + s.at + ' ka saved data';
      bar.hidden = false;
      return new Response(s.body, { headers: { 'Content-Type': 'application/json' } });
    };
    if (!navigator.onLine) { const old = saved(); if (old) return old; }
    try {
      const r = await netFetch(u, o);
      if (r.status === 404 || r.status >= 500) return saved() || r;
      if (r.ok) {
        const body = await r.clone().text();
        try { localStorage.setItem(id, JSON.stringify({ body, at: new Date().toLocaleString('en-GB') })); } catch {}
        bar.hidden = true;
      }
      return r;
    } catch (err) {
      const old = saved();
      if (old) return old;
      throw err;
    }
  };

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  ['/dashboard-overview', '/products', '/sales-list', '/suppliers', '/purchases-list',
   '/customers', '/expenses-list', '/cash?date=' + today, '/settings']
    .forEach(p => fetch(url + p, {
      headers: { 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' }
    }).catch(() => {}));
})();
// ---------- Offline entries + auto sync ----------
(() => {
  const PATHS = ['/sales-create', '/purchases-create', '/expenses-manage', '/cash-manage',
    '/customers-save', '/suppliers-save', '/products-add'];
  const read = () => JSON.parse(localStorage.getItem('outbox') || '[]');
  const write = q => { localStorage.setItem('outbox', JSON.stringify(q)); badge(); };
  // sirf nayi entries; edit aur delete offline nahi
  const canQueue = (path, b) => PATHS.includes(path) && !b.id && b.action !== 'delete';
  const netFetch = window.fetch;

  const btn = button('', showList);
  btn.style.cssText = 'position:fixed;right:12px;bottom:90px;z-index:98;background:#b45309;color:#fff';
  const dlg = el('dialog', null, 'mini');
  document.body.append(btn, dlg);

  function badge() {
    const q = read(), bad = q.filter(x => x.error).length;
    btn.hidden = !q.length;
    btn.textContent = `⏳ ${q.length - bad} pending` + (bad ? ` | ⚠️ ${bad} failed` : '');
  }
  function showList() {
    const q = read();
    dlg.replaceChildren(el('h2', 'Offline entries'), ...q.map(x => {
      const row = el('p', `${x.at} | ${x.path.slice(1)} | ${x.error || 'pending'} `);
      if (x.error) row.append(button('Delete', () => {
        if (!confirm('Ye entry mita dein? Server par save nahi hui.')) return;
        write(read().filter(y => y.n !== x.n));
        showList();
      }));
      return row;
    }), button('Sync now', () => { dlg.close(); sync(); }), button('Band karein', () => dlg.close()));
    if (!dlg.open) dlg.showModal();
  }

  window.fetch = async (u, o = {}) => {
    const path = String(u).slice(url.length);
    if (o.method !== 'POST' || !canQueue(path, JSON.parse(o.body || '{}'))) return netFetch(u, o);
    try {
      if (navigator.onLine) {
        const r = await netFetch(u, o);
        if (![404, 502, 503, 504].includes(r.status)) return r;
      }
    } catch (err) { console.warn(err); }
    write([...read(), { n: crypto.randomUUID(), path, body: o.body, at: new Date().toLocaleString('en-GB') }]);
    alert('Offline save ho gaya. Internet aane par khud sync hoga.');
    return new Response(JSON.stringify({ ok: true, queued: true, invoice: 'OFFLINE' }),
      { headers: { 'Content-Type': 'application/json' } });
  };

  let busy = false;
  async function sync() {
    if (busy || !navigator.onLine || !url || !key) return;
    busy = true;
    try {
      for (const x of read().filter(x => !x.error)) {
        const r = await netFetch(url + x.path, { method: 'POST', body: x.body,
          headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'ngrok-skip-browser-warning': 'true' },
          signal: AbortSignal.timeout(20000) });
        if (!r.ok) break;
        let out = await r.json();
        out = out?.result ?? out;
        write(out.ok === false
          ? read().map(y => y.n === x.n ? { ...y, error: out.error || 'Save nahi hui' } : y)
          : read().filter(y => y.n !== x.n));
      }
    } catch (err) { console.warn(err); }
    finally { busy = false; }
  }
  window.addEventListener('online', sync);
  setInterval(() => { if (read().some(x => !x.error)) sync(); }, 60000);
  badge();
  sync();
})();
load();
