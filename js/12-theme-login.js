// ---------- Midnight premium theme ----------
const grain = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3"/></filter><rect width="160" height="160" filter="url(#n)" opacity=".07"/></svg>')}")`;

document.head.append(el('meta'));
Object.assign(document.head.lastChild, { name: 'theme-color', content: '#0d0f17' });

document.head.append(el('style', `
:root{--bg:#f3f3f7;--card:#fff;--ink:#12131a;--mute:#6b6e7e;--line:#e6e6ee;--brand:#4f46e5;--mark:#d4af6a;--bad:#d1365b;
  --grad:linear-gradient(135deg,#5b54f0,#7c3aed);--dark:linear-gradient(135deg,#1b1e2e,#0d0f17);
  --shadow:0 1px 2px #12131a0d,0 12px 32px -12px #12131a26}

@media screen{
body{background:${grain},radial-gradient(900px 500px at 100% 0,#7c3aed14,transparent),radial-gradient(700px 500px at 20% 100%,#d4af6a14,transparent),var(--bg);background-attachment:fixed}

aside{background:${grain},radial-gradient(400px 300px at 0 0,#5b54f038,transparent),linear-gradient(180deg,#151826,#090a10);border-inline-end:1px solid #ffffff0f}
.bx-logo svg{stroke:#151826}
.made .bx-goal{color:#9598ad}
.made{color:#b8bacb}

header h2{background:linear-gradient(90deg,#12131a,#4f46e5);-webkit-background-clip:text;background-clip:text;color:transparent}

section.box,.stcard,.stat{background:linear-gradient(180deg,#fff,#fdfdff);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow)}
.stat{position:relative;overflow:hidden;transition:transform .25s,box-shadow .25s}
.stat::after{content:'';position:absolute;inset:0 0 auto;height:3px;background:var(--grad)}
.stat:hover{transform:translateY(-3px);box-shadow:0 18px 40px -16px #4f46e555}

input,select,.btn{border-radius:12px;border-color:var(--line)}
input:focus,select:focus,select:open{box-shadow:0 0 0 4px #4f46e524}
.btn:hover:not(:disabled){box-shadow:0 8px 20px -8px #4f46e566}
.btn.primary{background:var(--grad);border-color:transparent;color:#fff;box-shadow:0 8px 20px -10px #5b54f0}

main table th,.records table th{background:#f7f7fb;color:var(--mute)}
main table tr:hover td{background:#4f46e50a}

dialog::backdrop,.editor::backdrop,.records::backdrop,.mini::backdrop,.sheet::backdrop{background:#0a0b12b3;backdrop-filter:blur(8px)}
.records h2,.mini h2,.popform>h2,.editor>h2:first-child{background:var(--dark);color:#fff;border-bottom:2px solid var(--mark)}

input.neo[type=date]{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(120deg,#5b54f0,#a855f7,#d4af6a) border-box}
input.neo[type=date]:hover,input.neo[type=date]:focus{box-shadow:0 8px 26px #5b54f055}
dialog.cal{background:linear-gradient(135deg,#5b54f0,#a855f7 50%,#d4af6a);box-shadow:0 0 60px #5b54f055,0 30px 80px #000a}
dialog.cal::backdrop{background:#0a0b12cc}
.cal>div{color:#f1f0ff;background:radial-gradient(circle at 20% 0,#2a2657,#0b0c14 70%)}
.cal button:hover{background:#5b54f040;box-shadow:0 0 16px #7c3aed88}
.cal-top strong{text-shadow:0 0 14px #7c3aed}
.cal-week{color:#b9b4ff}
.cal button.sel{background:var(--grad);color:#fff;box-shadow:0 0 22px #7c3aedaa}

@media(min-width:801px){
  nav button{color:#b4b6c8}
  nav button:hover{background:#ffffff0d;color:#fff}
  nav button.on{background:linear-gradient(90deg,#5b54f04d,#5b54f010);color:#fff;box-shadow:inset 3px 0 0 var(--mark)}
}
@media(max-width:800px){
  aside{box-shadow:0 10px 30px -10px #0d0f17aa}
  .stat:nth-child(3){background:${grain},linear-gradient(135deg,#1e2036,#3b2f8f)!important;color:#fff;border:0}
  .stat:nth-child(3) span{color:#c9c7ee}
  .tabbar{background:#ffffffe6;backdrop-filter:blur(14px);box-shadow:0 -10px 30px -12px #12131a33}
  .tabbar button.on{color:var(--brand);background:#4f46e517}
}
}`));
render();
// ---------- Clean theme ----------
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff');

document.head.append(el('style', `
:root{--bg:#f7f8fa;--card:#fff;--ink:#16181d;--mute:#737985;--line:#ebedf0;--brand:#4f46e5;--mark:#4f46e5;
  --grad:linear-gradient(#4f46e5,#4f46e5);--shadow:none}

@media screen{
body{background:var(--bg)}
aside{background:#fff;color:var(--ink);border-inline-end:1px solid var(--line);box-shadow:none}
.bx{border-bottom-color:var(--line)}
.bx-logo{background:var(--brand);box-shadow:none}
.bx-logo svg{stroke:#fff}
.bx strong{color:var(--ink)}
.bx small{color:var(--brand)}
.made{border-top-color:var(--line);color:var(--mute)}
.made b{color:var(--ink)}
.made .bx-goal{color:var(--mute)}
header h2{background:none;color:var(--ink)}

main section.box,.stcard,.stat{background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:none}
.stat{outline:0}
.stat::after{display:none}
.stat:hover{transform:none;box-shadow:none}
.stat span{text-transform:none;letter-spacing:0;font-size:.8rem;font-weight:500}
input,select,.btn{border-radius:10px}
.btn:hover:not(:disabled){transform:none;box-shadow:none}
.btn.primary{box-shadow:none}
main table th,.records table th{background:transparent;text-transform:none;letter-spacing:0;font-size:.8rem}

dialog{box-shadow:0 20px 50px #16181d26}
dialog::backdrop,.editor::backdrop,.records::backdrop,.mini::backdrop,.sheet::backdrop{background:#16181d59;backdrop-filter:blur(3px)}
.records h2,.mini h2,.popform>h2,.editor>h2:first-child{background:#fff;color:var(--ink);border-bottom:1px solid var(--line)}

@media(min-width:801px){
  nav button{color:var(--mute)}
  nav button:hover{background:var(--bg);color:var(--ink)}
  nav button.on{background:#eef0ff;color:var(--brand);box-shadow:none}
}

@media(max-width:800px){
  aside{border:0;border-bottom:1px solid var(--line);border-radius:0;box-shadow:none;padding:12px 16px}
  main{padding:16px}
  header h2{font-size:1.35rem}
  main section.box{padding:16px;margin-bottom:14px;border:1px solid var(--line);box-shadow:none}
  .stats{gap:10px}
  .stat{padding:14px;box-shadow:none}
  .stat:nth-child(3){background:#fff!important;color:var(--ink);border:1px solid var(--line)}
  .stat:nth-child(3) span{color:var(--mute)}
  .stat:nth-child(3) b{color:var(--brand)}
  #overview .actions>.btn{min-height:46px}

  table.cards tr{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;box-shadow:none;padding:12px 0;margin:0}
  table.cards tr:last-child{border-bottom:0}
  table.cards td{border:0;padding:3px 0}
  table.cards td[data-label=""]{padding-top:10px}
  table.cards td[data-label=""] .btn{flex:1 1 84px;min-height:38px;font-size:.82rem}

  .tabbar{background:#fff;backdrop-filter:none;border-top:1px solid var(--line);box-shadow:none}
  .tabbar button.on{background:transparent;color:var(--brand)}
}
}`));
render();
// ---------- Recent transactions: rang aur label ----------
T.tSale = ['Sale', 'Sale', 'فروخت'];
T.tPur = ['Purchase', 'Purchase', 'خریداری'];
T.tExp = ['Expense', 'Kharcha', 'خرچہ'];

const tagRender = render;
render = function () {
  tagRender();
  if (page !== 'overview' || !data?.recent) return;
  $('recent').querySelectorAll('tr').forEach((tr, n) => {
    if (n === 0) return;
    const tag = { Sale: ['tSale', 'tx-sale'], Purchase: ['tPur', 'tx-pur'],
      Expense: ['tExp', 'tx-exp'] }[data.recent[n - 1].type];
    if (!tag) return;
    tr.classList.add('tx', tag[1]);
    tr.cells[1].replaceChildren(el('span', t(tag[0]), 'tag'));
    tr.cells[3].classList.add('amt');
  });
};

document.head.append(el('style', `
.tx-sale{--tx:#2563eb}
.tx-pur{--tx:#d97706}
.tx-exp{--tx:#dc2626}
#recent .tag{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.75rem;font-weight:700;color:var(--tx);background:color-mix(in srgb,var(--tx) 12%,transparent)}
#recent tr.tx td.amt{color:var(--tx);font-weight:700}
@media screen and (min-width:701px){
  #recent tr.tx td:first-child{box-shadow:inset 3px 0 0 var(--tx);padding-inline-start:12px}
}
@media screen and (max-width:700px){
  #recent table.cards tr.tx{border-inline-start:3px solid var(--tx);padding-inline-start:12px}
}`));
render();
// ---------- Realm login ----------
(() => {
  const pass = document.querySelector('input[type=password][placeholder=Password]');
  if (!pass) return;   // pehle se logged in

  const card = pass.parentElement, gate = card.parentElement;
  const server = card.querySelector('input'), login = card.querySelector('button'), msg = card.querySelector('p');
  card.style.cssText = gate.style.cssText = '';
  gate.className = 'got';
  card.className = 'got-card';

  const top = el('div', null, 'got-top');
  top.innerHTML = '<small>PROJECT DRACARYS</small><h1>Affordable Business Software</h1>';
  const embers = el('canvas', null, 'got-fire'), castle = el('div', null, 'got-castle');
  castle.innerHTML = `<svg viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path fill="#050406" d="M0 200V150l60-20 40 15V90h12V75h10v15h14V75h10v15h12v60l50 12 45-30V60l25-45 25 45v70h35v-25h12v12h14v-12h14v12h14v-12h12v60h60V95l20-35 20 35v55l60 15 40-35V70h12V55h10v15h14V55h10v15h12v80l70-10 50 25v35z"/>
    <path fill="#ffb347" d="M118 108h7v14h-7zM251 80h8v18h-8zM477 118h7v14h-7zM670 96h7v15h-7z"/></svg>`;
  gate.prepend(el('div', null, 'got-moon'), castle, embers, top);

  const label = text => el('label', text);
  card.querySelector('h2').textContent = 'Enter the Realm';
  server.before(label('Connection'));
  pass.before(label('Password'));
  server.setAttribute('aria-label', 'Connection');
  pass.setAttribute('aria-label', 'Password');

  const wrap = el('div', null, 'got-pass');
  pass.before(wrap);
  const eye = el('button', 'Show');
  eye.type = 'button';
  eye.onclick = () => {
    pass.type = pass.type === 'password' ? 'text' : 'password';
    eye.textContent = pass.type === 'password' ? 'Show' : 'Hide';
  };
  wrap.append(pass, eye);
  login.textContent = '⚔  Open the Gates';
  msg.after(el('small', 'A product of Depth Business Technologies'));

  const ctx = embers.getContext('2d');
  const sparks = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .5 }));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function draw() {
    if (embers.width !== innerWidth || embers.height !== innerHeight) {
      embers.width = innerWidth;
      embers.height = innerHeight;
    }
    ctx.clearRect(0, 0, embers.width, embers.height);
    sparks.forEach(s => {
      if (!still) {
        s.y = (s.y - s.r * .0006 + 1) % 1;
        s.x = (s.x + Math.sin(s.y * 20) * .0004 + 1) % 1;
      }
      ctx.fillStyle = `rgba(255,${110 + s.r * 40},40,${s.y})`;
      ctx.beginPath();
      ctx.arc(s.x * embers.width, s.y * embers.height, s.r, 0, 7);
      ctx.fill();
    });
    if (!still) requestAnimationFrame(draw);
  })();

  const font = el('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&display=swap';
  document.head.append(font, el('style', `
  .got{position:fixed;inset:0;z-index:999;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:22px;padding:28px 16px;color:#e9dcc0;
    background:radial-gradient(ellipse at 50% 115%,#7a2608 0,transparent 55%),linear-gradient(#070a14,#141020 60%,#1d0f0c)}
  .got-moon{position:fixed;top:8%;right:12%;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff8e6,#cfc4a8);box-shadow:0 0 60px #fff3cc55}
  .got-castle{position:fixed;inset:auto 0 0;height:38vh;pointer-events:none}
  .got-castle svg{width:100%;height:100%}
  .got-fire{position:fixed;inset:0;pointer-events:none}
  .got-top{position:relative;text-align:center;margin-top:auto}
  .got-top small{letter-spacing:.5em;color:#ff8a3d;font-size:.75rem}
  .got h1,.got h2,.got label,.got .btn{font-family:Cinzel,Georgia,serif}
  .got-top h1{font-size:clamp(1.3rem,4vw,2.3rem);margin-top:8px;background:linear-gradient(#fbe8a6,#c9952c 55%,#7d5a14);background-clip:text;color:transparent}
  .got-card{position:relative;display:grid;gap:10px;width:min(390px,100%);margin-bottom:auto;padding:32px 28px;border-radius:6px;background:#100d0cdd;border:1px solid #c9952c;outline:1px solid #c9952c66;outline-offset:6px;box-shadow:0 30px 80px #000c,inset 0 0 50px #c9952c14}
  .got-card h2{margin:0 0 8px;text-align:center;font-size:1.35rem;color:#f3d98b}
  .got-card label{font-size:.75rem;letter-spacing:.2em;text-transform:uppercase;color:#c9a866}
  .got-card input{width:100%;min-height:48px;padding:12px 14px;border-radius:4px;border:1px solid #5c4a28;background:#1b1614;color:#f4ead2;font-size:16px}
  .got-card input:focus{outline:0;border-color:#f3b64a;box-shadow:0 0 18px #ff7a1a55}
  .got-pass{position:relative}
  .got-pass input{padding-right:64px}
  .got-pass button{position:absolute;right:6px;top:50%;translate:0 -50%;border:0;background:none;color:#e0b65a;cursor:pointer;padding:8px;font-size:.8rem}
  .got-card .btn.primary{min-height:52px;margin-top:8px;border-radius:4px;border:1px solid #f3d98b;font-weight:700;letter-spacing:.08em;color:#1a0f02;background:linear-gradient(#f7df8f,#c9952c 60%,#8a6116)}
  .got-card .btn.primary:hover:not(:disabled){box-shadow:0 0 30px #ff8a3daa;filter:brightness(1.1)}
  .got-card p:empty{display:none}
  .got-card p{color:#ff8a75;text-align:center}
  .got-card>small{text-align:center;color:#8d7c5b;font-size:.72rem;margin-top:6px}
  @media(max-width:600px){.got-moon{width:52px;height:52px;top:3%;right:6%}.got-card{padding:24px 18px}}
  `));
  pass.focus();
})();
// ---------- Login photo + pro card ----------
(() => {
  const gate = document.querySelector('.got');
  if (!gate) return;

  gate.querySelector('.got-card').prepend(el('i', '◆', 'got-gem'));

  document.head.append(el('style', `
  .got{justify-content:center;gap:30px;background:#07080c url("login-bg.jpg?v=2") center/cover no-repeat}
  .got-moon,.got-castle{display:none}
  .got-top{margin:0}
  .got-top small{display:flex;align-items:center;justify-content:center;gap:14px;color:#c6a15b;font:500 .78rem Cinzel,Georgia,serif;letter-spacing:.45em}
  .got-top small::before,.got-top small::after{content:"";width:clamp(30px,9vw,130px);height:1px;background:linear-gradient(90deg,transparent,#c6a15b)}
  .got-top small::after{scale:-1 1}
  .got .got-top h1{margin-top:12px;font-weight:700;letter-spacing:.02em;font-size:clamp(1.35rem,3.2vw,2.35rem);background:linear-gradient(#f1d9a0,#b98b3e);background-clip:text;color:transparent;filter:drop-shadow(0 3px 8px #000)}
  .got-card{margin:0;gap:12px;width:min(400px,100%);padding:36px 30px 26px;border-radius:22px;outline:0;border:1px solid #c6a15b80;background:#0c0b0de0;backdrop-filter:blur(10px);box-shadow:0 30px 80px #000d,inset 0 0 0 5px #0c0b0d,inset 0 0 0 6px #c6a15b33}
  .got-gem{position:absolute;top:-13px;left:50%;translate:-50% 0;padding:0 12px;font-style:normal;color:#c6a15b;background:#0c0b0d;border-radius:99px}
  .got-card h2{font-size:1.25rem;color:#ecd5a0;letter-spacing:.04em}
  .got-card label{font-size:.68rem;color:#a89470}
  .got-card input{border-radius:10px;background:#141316;border-color:#c6a15b40;color:#f2ead8}
  .got-card input:focus{border-color:#c6a15b;box-shadow:0 0 0 3px #c6a15b33}
  .got-card .btn.primary{margin-top:10px;border-radius:10px;border-color:#e3c583;letter-spacing:.12em;background:linear-gradient(#d9b770,#8f6a30);color:#140d02}
  .got-card .btn.primary:hover:not(:disabled){box-shadow:0 8px 28px #c6a15b55}
  .got-card>small{font-size:.7rem;color:#8f8169}
  @media(max-width:600px){.got{gap:20px}.got-card{padding:30px 20px 22px}}
  `));
})();
