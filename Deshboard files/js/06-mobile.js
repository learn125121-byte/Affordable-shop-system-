// ---------- Mobile friendly ----------
document.head.append(el('style', `
@media screen and (max-width:700px){
  aside{position:sticky;top:0;z-index:20;padding:8px 8px 0}
  aside h1{font-size:1.05rem;padding:0 6px 4px}
  nav{scrollbar-width:none}
  nav button{min-height:44px}
  main{padding:12px;width:100%}
  header{margin-bottom:12px}
  .box{padding:12px;border-radius:10px}
  input,select,.btn{font-size:16px;min-height:44px}
  .actions{gap:8px}
  .actions>*{flex:1 1 140px;min-width:0}
  .actions input,.actions select{width:100%}
  .stats{grid-template-columns:1fr 1fr}
  .stat{padding:12px}
  .stat b{font-size:1.2rem}

  table.cards,table.cards tr,table.cards td{display:block;width:100%}
  table.cards tr:first-child{display:none}
  table.cards tr{border:1px solid var(--line);border-radius:10px;padding:6px 12px;margin-bottom:10px}
  table.cards td{display:flex;justify-content:space-between;gap:12px;padding:6px 0;white-space:normal;text-align:end;overflow-wrap:anywhere}
  table.cards td::before{content:attr(data-label);color:var(--mute);font-size:.85rem;text-align:start}
  table.cards td:last-child{border-bottom:0}
  table.cards td[data-label=""]{flex-wrap:wrap;justify-content:flex-start;gap:8px}
  table.cards td[data-label=""]:empty{display:none}
  table.cards td[data-label=""] .btn{flex:1 1 96px}

  dialog{max-width:96vw}
  .records{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0;padding:0 12px 12px}
  .records h2{margin:0 -12px}
  .records .actions{flex-wrap:nowrap;overflow-x:auto;flex-shrink:0}
  .records .actions>*{flex:0 0 auto}
}`));

// Har table cell par column ka naam lagao (cards ke liye)
function labelTables() {
  document.querySelectorAll('table').forEach(tb => {
    if (tb.closest('#inv')) return;   // invoice print wesi hi rahe
    tb.classList.add('cards');
    const names = [...tb.rows[0]?.cells || []].map(c => c.textContent);
    [...tb.rows].slice(1).forEach(r =>
      [...r.cells].forEach((c, i) => c.dataset.label = names[i] || ''));
  });
}
new MutationObserver(labelTables).observe(document.body, { childList: true, subtree: true });

// Menu mein khula hua tab nazar aaye
$('nav').addEventListener('click', () =>
  $('nav').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
  // ---------- Sales / purchase buttons alignment ----------
function toolbar(box, btns) {
  const bar = el('div', null, 'bar');
  btns.forEach(b => { b.style.margin = '0'; bar.append(b); });
  box.prepend(bar);
}
toolbar(salePage, [recBtns[0], historyBtn, deletedBtn]);
toolbar(purPage, [recBtns[1], phBtn]);

addBtn.classList.add('wide');
purAdd.classList.add('wide');
saveSaleBtn.classList.add('wide');
purSave.classList.add('wide');

document.head.append(el('style', `
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
@media screen and (max-width:700px){
  .bar{display:grid;grid-template-columns:1fr 1fr}
  .bar>.btn:first-child{grid-column:1/-1}
  .bar>.btn{width:100%;padding-inline:8px}
  .actions>.btn.wide{flex:1 1 100%}
  .btn.wide{width:100%;margin-block:4px}
}`));
// ---------- Mobile app design ----------
T.more = ['More', 'Mazeed', 'مزید'];

const ICONS = {
  overview:'M3 11l9-8 9 8M5 10v10h14V10', sales:'M3 4h2l3 12h10l3-9H6M9 20h.01M17 20h.01',
  purchases:'M5 8h14l-1 13H6L5 8zM9 8a3 3 0 016 0', products:'M3 8l9-5 9 5v8l-9 5-9-5V8zm0 0l9 5 9-5m-9 5v8',
  more:'M5 12h.01M12 12h.01M19 12h.01'
};
const MAIN = ['overview','sales','purchases','products'];
const tabbar = el('div', null, 'tabbar'), sheet = el('dialog', null, 'sheet');
document.body.append(tabbar, sheet);

function goTop(p) { sheet.close(); go(p); scrollTo(0, 0); }

function drawTabs() {
  tabbar.replaceChildren(...[...MAIN, 'more'].map(p => {
    const on = p === 'more' ? !MAIN.includes(page) : p === page;
    const b = el('button', null, on ? 'on' : '');
    b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICONS[p]}"/></svg>`;
    b.append(el('span', t(p)));
    b.onclick = () => p === 'more' ? sheet.showModal() : goTop(p);
    return b;
  }));
  sheet.replaceChildren(
    ...PAGES.filter(p => !MAIN.includes(p)).map(p => {
      const b = el('button', t(p), p === page ? 'btn primary' : 'btn');
      b.onclick = () => goTop(p);
      return b;
    }),
    el('p', 'A product of Depth Business Technologies'));
}
sheet.onclick = e => { if (e.target === sheet) sheet.close(); };

const tabRender = render;
render = function () { tabRender(); drawTabs(); };

document.head.append(el('style', `
.tabbar,.sheet:not([open]){display:none}
@media screen and (max-width:800px){
  body{padding-bottom:calc(76px + env(safe-area-inset-bottom));background:#eef2f0}
  aside{position:sticky;top:0;z-index:20;height:auto;padding:10px 16px;border-radius:0 0 18px 18px;box-shadow:0 4px 14px #0b1f1830}
  aside nav,aside .made{display:none}
  aside .brand{padding:0}
  aside .brand h1{font-size:1rem;margin:0;padding:0;line-height:1.35}
  main{padding:14px 12px}
  header{flex-wrap:nowrap;margin-bottom:14px}
  header h2{font-size:1.25rem;margin:0}
  header>div{display:flex;gap:6px}
  header select,header .btn{min-height:38px;font-size:.85rem;padding:6px 10px;min-width:0}

  .stats{grid-template-columns:1fr 1fr;gap:10px;background:none;border:0}
  .stat{background:var(--card);border-radius:14px;outline:0;padding:14px;box-shadow:0 2px 8px #0b1f1812}
  .stat:nth-child(3){order:-1;grid-column:1/-1;background:var(--brand);color:#fff;padding:20px}
  .stat:nth-child(3) span{color:#d5e5df}
  .stat:nth-child(3) b{font-size:2rem}

  main section.box{border:0;border-radius:16px;padding:14px;margin-bottom:12px;box-shadow:0 2px 10px #0b1f1812;overflow:visible}
  main .actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}
  main .actions>*{min-width:0;width:100%}
  main .actions>.fld:has(select),main .actions>.fld:first-child,main .actions>input[type=search],
  main .actions>.btn.primary,main .actions>.btn.wide{grid-column:1/-1}
  #overview .actions>.btn,#overview .actions>.btn.primary{grid-column:auto;min-height:52px;border-radius:12px}
  main input,main select,main .btn{border-radius:10px}

  table.cards tr{background:var(--card);border-radius:14px;box-shadow:0 1px 6px #0b1f1814}
  table.cards td:first-child{justify-content:flex-start;font-weight:600;font-size:1.02rem}
  table.cards td:first-child::before{display:none}

  .tabbar{position:fixed;inset:auto 0 0 0;z-index:30;display:grid;grid-template-columns:repeat(5,1fr);background:var(--card);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
  .tabbar button{display:grid;justify-items:center;gap:2px;border:0;background:none;font:inherit;font-size:.7rem;color:var(--mute);padding:4px 0;border-radius:10px}
  .tabbar button.on{color:var(--brand);background:#0f4c3a14;font-weight:600}
  .tabbar svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

  dialog.sheet,dialog.editor,dialog.mini{margin:auto auto 0;width:100vw;max-width:100vw;border-radius:18px 18px 0 0}
  dialog.sheet[open]{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:18px 14px;border:0;background:var(--card);color:var(--ink)}
  .sheet .btn{min-height:52px}
  .sheet p{grid-column:1/-1;text-align:center;font-size:.75rem;color:var(--mute)}
  .sheet::backdrop{background:#0b1f1899}
}`));
