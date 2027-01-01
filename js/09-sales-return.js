// ---------- Sales return ----------
T.ret = ['Sales return', 'Maal wapsi', 'مال واپسی'];
const rtDlg = el('dialog'), rtNo = el('input'), rtList = el('div'), rtAcc = el('select'),
  rtWhy = el('input'), rtMsg = el('p'), rtEnd = el('div');
let rtInv = '', rtReq = '';
rtNo.placeholder = 'Invoice number (INV-000012)';
rtWhy.placeholder = 'Reason / Wajah';
['cash','bank','easypaisa','jazzcash'].forEach(a => rtAcc.append(new Option(a, a)));
rtDlg.style.cssText = 'margin:auto;width:min(520px,94vw);max-height:90vh;overflow:auto;padding:20px;border:0;background:var(--card);color:var(--ink)';
[rtDlg, rtEnd].forEach(e => e.style.gap = '10px');
rtEnd.style.display = 'grid';

const rtFind = button('Find invoice', async () => {
  rtMsg.textContent = '...';
  rtEnd.hidden = true;
  rtList.replaceChildren();
  try {
    const r = await api('/sales-return', { action: 'find', invoice: rtNo.value });
    if (!r.ok) return rtMsg.textContent = r.error;
    rtInv = r.invoice;
    rtReq = crypto.randomUUID();
    rtList.replaceChildren(...r.items.map(i => {
      const row = el('label'), q = el('input');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0';
      q.type = 'number'; q.min = '0'; q.max = i.qty; q.step = 'any'; q.placeholder = '0';
      q.dataset.id = i.id; q.style.width = '90px';
      row.append(el('span', `${i.name} (${i.qty} × ${money(i.price)})`), q);
      return row;
    }));
    rtMsg.textContent = `${r.invoice}: Total ${money(r.total)}, Paid ${money(r.paid)}`;
    rtEnd.hidden = false;
  } catch (err) { console.error(err); rtMsg.textContent = t('error'); }
});

const rtSave = button('Confirm return', async () => {
  const items = [...rtList.querySelectorAll('input')].filter(q => Number(q.value) > 0)
    .map(q => ({ id: q.dataset.id, quantity: q.value }));
  if (!items.length || !confirm('Return confirm karein?')) return;
  rtSave.disabled = true;
  try {
    const r = await api('/sales-return', { invoice: rtInv, request_id: rtReq, method: rtAcc.value, reason: rtWhy.value, items });
    if (!r.ok) return rtMsg.textContent = r.error;
    rtEnd.hidden = true;
    rtList.replaceChildren();
    rtMsg.textContent = `✅ Return: ${money(r.value)} | Wapas dein: ${money(r.refund)}`;
  } catch (err) { console.error(err); rtMsg.textContent = t('error'); }
  finally { rtSave.disabled = false; }
});
rtSave.className = 'btn primary';
rtEnd.append(el('span', 'Refund account'), rtAcc, rtWhy, rtSave);
rtDlg.append(el('h2', 'Sales return'), rtNo, ' ', rtFind, rtMsg, rtList, rtEnd, el('br'), button('✕ Close', () => rtDlg.close()));
document.body.append(rtDlg);

const rtBtn = button(t('ret'), () => {
  rtNo.value = rtWhy.value = rtMsg.textContent = '';
  rtList.replaceChildren();
  rtEnd.hidden = true;
  rtDlg.showModal();
});
salePage.querySelector('.bar').append(rtBtn);
const rtRender = render;
render = function () { rtRender(); rtBtn.textContent = t('ret'); };
render();
// ---------- Sales return: recent invoices ----------
const rtRecent = el('div');
rtRecent.style.cssText = 'display:grid;gap:8px;max-height:260px;overflow:auto;margin:10px 0';
rtNo.before(rtRecent);

async function loadRecent() {
  rtRecent.replaceChildren(el('p', t('loading'), 'empty'));
  try {
    const rows = (await api('/sales-list')).sales.filter(s => s.status === 'confirmed').slice(0, 20);
    rtRecent.replaceChildren(...rows.map(s => {
      const b = button('', () => {
        rtNo.value = s.invoice;
        rtRecent.hidden = true;
        rtFind.click();
      });
      b.style.cssText = 'display:flex;justify-content:space-between;gap:10px;text-align:start';
      const left = el('span'), sub = el('small', `${s.date} · ${s.customer}`);
      sub.style.cssText = 'display:block;color:var(--mute);font-weight:400';
      left.append(s.invoice, sub);
      b.append(left, el('span', money(s.total)));
      return b;
    }));
    if (!rows.length) rtRecent.replaceChildren(el('p', '—', 'empty'));
  } catch (err) {
    console.error(err);
    rtRecent.replaceChildren(el('p', t('error'), 'empty'));
  }
}

const rtOpen = rtBtn.onclick;
rtBtn.onclick = () => {
  rtOpen();
  rtRecent.hidden = false;
  loadRecent();
};
// ---------- Sales return: clear messages ----------
rtSave.after(rtMsg);
rtEnd.hidden = true;
rtList.after(rtMsg);

const rtConfirm = rtSave.onclick;
rtSave.onclick = async () => {
  const any = [...rtList.querySelectorAll('input')].some(q => Number(q.value) > 0);
  if (!any) {
    rtMsg.textContent = '⚠️ Pehle item ke saamne return quantity likhein';
    rtMsg.scrollIntoView({ block: 'nearest' });
    return;
  }
  rtMsg.textContent = '...';
  await rtConfirm();
  rtMsg.scrollIntoView({ block: 'nearest' });
};
// ---------- Return history ----------
Object.entries({ invoice:'Invoice', customer:'Customer', items:'Items', original:'Original bill',
  returned:'Returned', refund:'Cash refund', net:'Bill now', reason:'Reason', date:'Date',
  rtHist:'Return history' }).forEach(([k, v]) => T[k] = T[k] || [v, v, v]);

// return ke saath item ka naam bhi save ho
const rtApi = api;
api = (path, body) => {
  if (path === '/sales-return' && body?.items) body.items.forEach(it => {
    const q = rtList.querySelector(`input[data-id="${it.id}"]`);
    if (q) it.name = q.previousSibling.textContent.replace(/ \([^(]*×[^(]*\)$/, '');
  });
  return rtApi(path, body);
};

const rhDlg = el('dialog', null, 'records'), rhBody = el('div', null, 'body');
rhDlg.append(el('h2', 'Return history'), rhBody, button('✕ Close', () => rhDlg.close()));
document.body.append(rhDlg);

const rhBtn = button(t('rtHist'), async () => {
  rhBody.replaceChildren(el('p', t('loading'), 'empty'));
  rhDlg.showModal();
  try {
    const r = await api('/sales-return', { action: 'history' });
    table(rhBody, r.rows.map(x => ({ ...x, original: money(x.original), returned: money(x.returned),
      refund: money(x.refund), net: money(x.net) })),
      ['date','invoice','customer','items','original','returned','refund','net','reason']);
  } catch (err) {
    console.error(err);
    rhBody.replaceChildren(el('p', t('error'), 'empty'));
  }
});
salePage.querySelector('.bar').append(rhBtn);
// ---------- Return marks on invoices ----------
let returns = {};
async function loadReturns() {
  if (!url || !key) return;
  try {
    const r = await api('/sales-return', { action: 'history' });
    returns = {};
    r.rows.forEach(x => (returns[x.invoice] = returns[x.invoice] || []).push(x));
    markReturns();
  } catch (err) { console.error(err); }
}
function markReturns() {
  document.querySelectorAll('td').forEach(td => {
    const list = returns[td.firstChild?.textContent];
    if (!list || td.querySelector('.rtmark')) return;
    const s = el('small', list.map(x => `↩ Returned: ${x.items} (${money(x.returned)})`).join(' | '), 'rtmark');
    s.style.cssText = 'display:block;color:var(--bad);white-space:normal';
    td.append(s);
  });
}
new MutationObserver(markReturns).observe(document.body, { childList: true, subtree: true });

const doneApi = api;
api = async (path, body) => {
  const r = await doneApi(path, body);
  if (path === '/sales-return' && body?.items && r.ok) loadReturns();
  return r;
};
loadReturns();
const rawPrint = window.print.bind(window);

// ---------- Refund receipt (no discount) ----------
window.print = async () => {
  const h2 = inv.querySelector('h2');
  const no = h2?.textContent.split(' ').pop();
  await loadReturns();
  const list = returns[no];
  if (!list) return rawPrint();

  try {
    const s = await api('/settings');
    Object.assign(SHOP, { name: s.name, address: s.address, phone: s.phone });
  } catch (err) { console.error(err); }

  const sum = k => round2(list.reduce((a, x) => a + (Number(x[k]) || 0), 0));
  const value = sum('returned'), refund = sum('refund');
  const net = Number(list[0].net) || 0, paid = Number(list[0].paid) || 0;
  const due = round2(net - paid);

  const items = el('div');
  table(items, list.flatMap(x => x.lines || []).map(l => ({ name: l.name || 'Item',
    quantity: l.quantity, price: money(l.price), amount: round2(l.quantity * (l.price || 0)) })),
    ['name','quantity','price','amount']);

  const rows = [['Original bill', net + value], ['Returned goods', value]];
  if (net > 0) rows.push(['New bill', net]);
  rows.push(['You had paid', paid + refund], ['REFUNDED TO YOU', refund, true]);
  if (due > 0) rows.push(['Balance due', due]);

  const calc = el('div');
  calc.style.cssText = 'width:300px;margin-inline-start:auto';
  rows.forEach(([label, v, big]) => {
    const line = el('div');
    line.style.cssText = 'display:flex;justify-content:space-between;padding:4px 0' +
      (big ? ';border-block:2px solid #000;font-weight:700;font-size:1.15rem' : '');
    line.append(el('span', label), el('b', money(v)));
    calc.append(line);
  });

  const who = inv.querySelector('.top').nextElementSibling;
  inv.replaceChildren(
    block('top',
      block('', el('h1', SHOP.name), el('p', SHOP.address), el('p', SHOP.phone)),
      block('', el('h2', 'REFUND RECEIPT ' + no), el('p', list[0].date))),
    who, el('h3', 'Returned items'), items, calc,
    el('p', net > 0 ? 'Partial return.' : 'Full return: all items received back.', 'end'));
  rawPrint();
};
