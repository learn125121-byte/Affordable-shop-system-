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
load();
