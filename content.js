// One floating button, job text read at click time. Loaded by the manifest on known job sites,
// or injected by the popup's "evaluate this page" button anywhere else.
const host = document.createElement('div');
host.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483647';
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = `<style>
  :host { --ink: #1b1f3b; --muted: #5b6080; --edge: rgba(255,255,255,.7); --a1: #6a5cff; --a2: #22b8ff; }
  * { box-sizing: border-box; }
  .glass { background: rgba(255,255,255,.6); backdrop-filter: blur(18px) saturate(160%); border: 1px solid var(--edge);
    box-shadow: 0 8px 32px rgba(40,40,90,.18), inset 0 1px 0 rgba(255,255,255,.8); }
  #go { display: block; margin-left: auto; border: 0; border-radius: 999px; padding: 10px 18px; cursor: pointer; color: #fff;
    font: 600 14px "Segoe UI", system-ui, sans-serif; background: linear-gradient(135deg, var(--a1), var(--a2));
    box-shadow: 0 4px 14px rgba(106,92,255,.35), inset 0 1px 0 rgba(255,255,255,.35); }
  #go:disabled { opacity: .7; cursor: wait; }
  :focus-visible { outline: 2px solid var(--a1); outline-offset: 2px; }
  #panel { display: none; width: 360px; max-height: 70vh; overflow: auto; margin-bottom: 10px; padding: 16px 18px;
    border-radius: 18px; color: var(--ink); font: 14px/1.45 "Segoe UI", system-ui, sans-serif; }
  .head { display: flex; align-items: center; gap: 14px; }
  .ring { width: 64px; height: 64px; border-radius: 50%; flex: none; display: grid; place-items: center; }
  .ring b { width: 50px; height: 50px; border-radius: 50%; background: rgba(255,255,255,.92); display: grid; place-items: center; font-size: 17px; }
  .sub { color: var(--muted); font-size: 12px; }
  #close { margin-left: auto; align-self: flex-start; width: 28px; height: 28px; border-radius: 50%; border: 0; cursor: pointer;
    background: rgba(255,255,255,.6); font-size: 16px; color: var(--muted); }
  h3 { margin: 14px 0 8px; font-size: 13px; }
  .ok { color: #0b6e47; } .bad { color: #a5223a; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { font-size: 12.5px; padding: 5px 10px; border-radius: 999px; cursor: help; }
  .chip.ok { background: rgba(18,164,107,.12); } .chip.bad { background: rgba(224,68,91,.12); }
  ul { margin: 0; padding-left: 18px; } li { margin-bottom: 6px; } li span { display: block; color: #33385a; font-size: 13px; }
  .summary { margin: 14px 0 0; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.55); color: #33385a; font-size: 13px; }
  .thread { display: flex; flex-direction: column; gap: 8px; }
  .msg { max-width: 88%; padding: 8px 12px; border-radius: 14px; font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }
  .msg.q { align-self: flex-end; border-bottom-right-radius: 4px; color: #2a2170;
    background: linear-gradient(135deg, rgba(106,92,255,.18), rgba(34,184,255,.18)); border: 1px solid rgba(106,92,255,.25); }
  .msg.a { align-self: flex-start; border-bottom-left-radius: 4px; color: #33385a;
    background: rgba(255,255,255,.7); border: 1px solid var(--edge); }
  .msg.pending { color: var(--muted); font-style: italic; }
  .msg.err { color: #a5223a; background: rgba(224,68,91,.1); border-color: rgba(224,68,91,.25); }
  .ask { display: flex; align-items: center; gap: 6px; margin-top: 10px; padding: 4px 4px 4px 14px; border-radius: 999px;
    background: rgba(255,255,255,.65); border: 1px solid var(--edge); box-shadow: inset 0 1px 2px rgba(40,40,90,.08); }
  .ask:focus-within { border-color: rgba(106,92,255,.6); }
  .ask input { flex: 1; min-width: 0; border: 0; background: none; padding: 6px 0; color: var(--ink);
    font: 13px "Segoe UI", system-ui, sans-serif; }
  .ask input:focus { outline: none; }
  .ask button { flex: none; width: 32px; height: 32px; border: 0; border-radius: 50%; cursor: pointer; color: #fff; font-size: 13px;
    background: linear-gradient(135deg, var(--a1), var(--a2)); box-shadow: 0 2px 8px rgba(106,92,255,.35); }
  .ask button:disabled { opacity: .5; cursor: wait; }
  .quick { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .quick button { border: 1px solid rgba(106,92,255,.3); border-radius: 999px; padding: 5px 10px; cursor: pointer; color: #2a2170;
    font: 12.5px "Segoe UI", system-ui, sans-serif; background: linear-gradient(135deg, rgba(106,92,255,.12), rgba(34,184,255,.12)); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  #tip { position: fixed; display: none; max-width: 260px; padding: 8px 12px; border-radius: 12px; pointer-events: none;
    font: 12.5px/1.4 "Segoe UI", system-ui, sans-serif; color: var(--ink); background: rgba(255,255,255,.95); }
</style>
<div id="panel" class="glass" role="region" aria-label="CV uyum sonucu" aria-live="polite"><div id="body"></div></div>
<button id="go">✦ Bu ilana uygun muyum?</button>
<div id="tip" class="glass" role="tooltip"></div>`;
document.body.appendChild(host);

const $ = (id) => root.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

// in-app navigation never reloads the page, so check the path instead of relying on manifest matches
let shownFor = location.href; // the job page the panel's result belongs to
// the open job's follow-up conversation { jobText, analysis, history: [{ q, a }] }; never stored, gone with the panel
let convo = null;
const JOB_PAGE = /linkedin\.com\/jobs|kariyer\.net\/is-ilani\/|eleman\.net\/is-ilani\/|secretcv\.com\/.+-is-ilanlari-\d+|yenibiris\.com\/.*ilan/;
const toggle = () => {
  host.hidden = !(window.cvScanManual || JOB_PAGE.test(location.host + location.pathname));
  if (location.href !== shownFor) { $('panel').style.display = 'none'; $('tip').style.display = 'none'; convo = null; }
};
toggle();
setInterval(toggle, 1000);
// the popup's button starts the analysis directly; the flag keeps the button (and panel) visible on unknown sites
window.cvScanRun = () => { window.cvScanManual = true; toggle(); $('go').click(); };

function show(...nodes) {
  shownFor = location.href;
  hideTip();
  $('body').replaceChildren(...nodes);
  $('panel').style.display = 'block';
}

// plain message (errors) with the same close button as results
const message = (text) => { const h = document.createElement('div'); h.className = 'head'; h.append(el('p', text), closeButton()); return h; };

function closeButton() {
  const b = el('button', '×');
  b.id = 'close';
  b.setAttribute('aria-label', 'Kapat');
  b.onclick = () => { $('panel').style.display = 'none'; hideTip(); convo = null; $('go').focus(); };
  return b;
}

// tooltip lives outside the panel: the panel's backdrop-filter and scrolling would clip it
function showTip(chip, text) {
  const tip = $('tip');
  tip.textContent = text;
  tip.style.display = 'block';
  const r = chip.getBoundingClientRect();
  const w = tip.offsetWidth;
  tip.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
  const above = r.top - tip.offsetHeight - 6;
  tip.style.top = `${above >= 8 ? above : r.bottom + 6}px`; // flip below when there's no room above
}
const hideTip = () => { $('tip').style.display = 'none'; };

function section(title, items, kind, view) {
  const h = el('h3', title);
  h.className = kind;
  if (view === 'list') {
    const ul = document.createElement('ul');
    for (const i of items) {
      const li = el('li', '');
      li.append(el('b', i.short), el('span', i.detail));
      ul.append(li);
    }
    return [h, ul];
  }
  const box = document.createElement('div');
  box.className = 'chips';
  for (const i of items) {
    const c = el('span', i.short);
    c.className = `chip ${kind}`;
    c.tabIndex = 0; // keyboard users get the detail too
    c.append(Object.assign(el('span', `: ${i.detail}`), { className: 'sr' })); // screen readers read the detail inline
    c.onmouseenter = c.onfocus = () => showTip(c, i.detail);
    c.onmouseleave = c.onblur = hideTip;
    box.append(c);
  }
  return [h, box];
}

function result(a, view) {
  const ring = document.createElement('div');
  ring.className = 'ring';
  ring.style.background = `conic-gradient(#6a5cff ${a.score}%, rgba(106,92,255,.15) 0)`;
  ring.append(el('b', a.score));
  const label = a.score >= 70 ? 'Güçlü uyum' : a.score >= 45 ? 'Orta düzey uyum' : 'Düşük uyum';
  const info = el('div', '');
  info.append(el('b', label), Object.assign(el('div', 'Uyum puanı · 100 üzerinden'), { className: 'sub' }));
  const head = document.createElement('div');
  head.className = 'head';
  head.append(ring, info, closeButton());
  return [head, ...section('✓ Karşılanan şartlar', a.matched, 'ok', view), ...section('✗ Eksik kalan şartlar', a.missing, 'bad', view),
    el('h3', 'Genel değerlendirme'), Object.assign(el('p', a.summary), { className: 'summary' }), ...askBox()];
}

// sendMessage throws when the extension was reloaded (runtime id gone) or the worker dropped the reply
const lostMessage = () => (chrome.runtime?.id
  ? 'Yanıt alınamadı. Lütfen tekrar deneyin.'
  : 'Eklenti güncellendi. Devam etmek için lütfen sayfayı yenileyin.');

const bubble = (cls, text) => Object.assign(el('div', text), { className: `msg ${cls}` });

function askBox() {
  const thread = document.createElement('div');
  thread.className = 'thread';
  const form = document.createElement('form');
  form.className = 'ask';
  const input = Object.assign(document.createElement('input'), { placeholder: 'Bu değerlendirmeyle ilgili bir soru sorun…', maxLength: 500 });
  input.setAttribute('aria-label', 'Sorunuz');
  input.onkeydown = (e) => {
    if (e.key === 'Escape') hideTip();
    e.stopPropagation(); // keep LinkedIn's page-wide keyboard shortcuts from reacting to typing
  };
  const send = el('button', '➤');
  send.type = 'submit';
  send.setAttribute('aria-label', 'Soruyu gönder');
  form.append(input, send);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const question = input.value.trim();
    const mine = convo;
    if (!question || !mine || send.disabled) return;
    input.value = '';
    send.disabled = true;
    const answer = bubble('a pending', 'Yanıt hazırlanıyor…');
    thread.append(bubble('q', question), answer);
    answer.scrollIntoView({ block: 'nearest' });
    try {
      const res = await chrome.runtime.sendMessage({ type: 'ask', jobText: mine.jobText, analysis: mine.analysis, history: mine.history, question });
      if (convo !== mine) return; // panel closed or job changed meanwhile
      if (res.ok) mine.history.push({ q: question, a: res.result });
      else if (!input.value) input.value = question; // give the question back so it can be resent
      answer.textContent = res.ok ? res.result : res.error;
      answer.className = `msg a${res.ok ? '' : ' err'}`;
    } catch {
      if (!input.value) input.value = question;
      answer.textContent = lostMessage();
      answer.className = 'msg a err';
    } finally {
      send.disabled = false;
      answer.scrollIntoView({ block: 'nearest' });
      if (convo === mine) input.focus(); // disabling the focused button dropped focus to the page
    }
  };
  // ready-made questions go through the same submit path as typed ones
  const quick = document.createElement('div');
  quick.className = 'quick';
  for (const [label, q] of [['✦ Ön yazı hazırla', 'Bu ilan için kısa bir ön yazı hazırlar mısınız?'],
    ['✦ Özgeçmişimi nasıl uyarlarım?', 'Özgeçmişimi bu ilana göre nasıl uyarlayabilirim?']]) {
    const b = el('button', label);
    b.type = 'button';
    b.onclick = () => { if (!send.disabled) { input.value = q; form.requestSubmit(); } };
    quick.append(b);
  }
  return [el('h3', 'Sorularınız'), thread, quick, form];
}

// no "İş": JS case-insensitive matching can't pair Turkish İ with i
const HEADING = /about the job|ilanı hakkında/i;

function jobText() {
  // the user can always select the description by hand
  const picked = getSelection().toString().trim();
  if (picked.length > 200) return picked;
  // LinkedIn's class names and ids are generated and change; the "About the job" heading is the only steady marker
  const h = [...document.querySelectorAll('h1, h2, h3')].find((e) => HEADING.test(e.textContent));
  for (let n = h; n; n = n.parentElement) {
    const t = n.innerText.trim();
    if (t.length > 300) return t;
  }
  // other UI languages: send the page's main area, the prompt tells Gemini to ignore non-job parts
  // shortcut: capped at 30k chars, enough for a job page; raise if long postings get cut
  return (document.querySelector('main') ?? document.body).innerText.trim().slice(0, 30000) || null;
}

$('panel').onscroll = hideTip; // a fixed-position tip would stay behind while its chip scrolls away
root.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
$('go').onmousedown = (e) => e.preventDefault(); // keep the user's text selection alive through the click

$('go').onclick = async () => {
  const text = jobText();
  if (!text) return show(message('İlan metni bulunamadı. Lütfen ilan açıklamasını fareyle seçip düğmeye tekrar basın.'));
  const askedFor = location.href;
  $('go').disabled = true;
  $('go').textContent = 'İlan inceleniyor…';
  try {
    const res = await chrome.runtime.sendMessage({ type: 'analyze', jobText: text });
    if (location.href !== askedFor) return; // user moved to another job; this result isn't for it
    if (!res.ok) return show(message(res.error));
    const { view = 'list' } = await chrome.storage.local.get('view');
    convo = { jobText: text, analysis: res.result, history: [] };
    show(...result(res.result, view));
  } catch (e) {
    show(message(lostMessage()));
  } finally {
    $('go').disabled = false;
    $('go').textContent = '✦ Bu ilana uygun muyum?';
  }
};
