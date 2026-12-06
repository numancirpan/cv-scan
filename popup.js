import { callGemini } from './gemini.js';

const $ = (id) => document.getElementById(id);
// kind: ok | err | info — picks the status badge color
const say = (msg, kind = 'err') => { $('status').textContent = msg; $('status').className = kind; };

const READY = "Özgeçmişiniz hazır. Bir iş ilanı açarak analizi başlatabilirsiniz.";
const { apiKey, cvProfile, view = 'list', tourStep = 0 } = await chrome.storage.local.get(['apiKey', 'cvProfile', 'view', 'tourStep']);
$('key').value = apiKey || '';
$(`v-${view}`).checked = true;
if (cvProfile) say(READY, 'ok');
else say(apiKey ? 'Lütfen özgeçmişinizi yükleyin.' : 'Başlamak için lütfen API anahtarınızı kaydedin ve özgeçmişinizi yükleyin.', 'info');

for (const r of document.querySelectorAll('input[name=view]')) {
  r.onchange = () => chrome.storage.local.set({ view: r.value });
}

// first-run tour; the step is saved because following step 1's link closes the popup
const TOUR = [
  ['.help', 'Önce ücretsiz bir Gemini API anahtarı alınmalıdır. Lütfen bu bağlantıdaki adım adım rehberi izleyin.'],
  ['.inline', 'Anahtarınızı buraya yapıştırıp "Kaydet"e basın; anahtar otomatik olarak doğrulanır.'],
  ['.file', 'Özgeçmişiniz (PDF) bir kez yüklenir ve yalnızca tarayıcınızda saklanır.'],
  ['#here', 'LinkedIn, Kariyer.net gibi sitelerde ilan açıldığında sağ altta düğme kendiliğinden belirir. Diğer sitelerde lütfen bu düğmeyi kullanın.'],
];
let step = 0;
function showStep(n) {
  step = n;
  chrome.storage.local.set({ tourStep: n });
  if (n >= TOUR.length) { $('tour').hidden = true; return; }
  $('tour').hidden = false;
  const [sel, text] = TOUR[n];
  const r = document.querySelector(sel).getBoundingClientRect();
  Object.assign($('spot').style, { left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
  $('tstep').textContent = `${n + 1} / ${TOUR.length}`;
  $('ttext').textContent = text;
  $('tback').hidden = !n;
  $('tnext').textContent = n === TOUR.length - 1 ? 'Başlayalım' : 'İleri →';
  const tip = $('ttip');
  const above = r.top > innerHeight / 2; // keep the bubble inside the small popup
  tip.className = above ? 'above' : 'below';
  tip.style.top = `${above ? r.top - 16 - tip.offsetHeight : r.bottom + 16}px`;
  // arrow points at the element's center; the tip starts 10px from the left edge
  tip.style.setProperty('--ax', `${Math.min(Math.max(r.left + r.width / 2 - 18, 12), tip.offsetWidth - 28)}px`);
  $('tnext').focus();
}
$('tnext').onclick = () => showStep(step + 1);
$('tback').onclick = () => showStep(step - 1);
$('tskip').onclick = () => showStep(TOUR.length);
$('howto').onclick = () => showStep(0);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('tour').hidden) showStep(TOUR.length); });
if (tourStep < TOUR.length) showStep(tourStep);

$('here').onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    // activeTab: opening the popup grants access to this one tab, so no site list is needed
    const target = { tabId: tab.id };
    const [{ result: loaded }] = await chrome.scripting.executeScript({ target, func: () => !!window.cvScanRun });
    if (!loaded) await chrome.scripting.executeScript({ target, files: ['content.js'] });
    await chrome.scripting.executeScript({ target, func: () => window.cvScanRun() });
    window.close();
  } catch {
    say('Bu sayfada değerlendirme yapılamıyor. Lütfen bir iş ilanı sayfasında tekrar deneyin.');
  }
};

$('save').onclick = async () => {
  const key = $('key').value.trim();
  $('save').disabled = true;
  say('Anahtarınız kontrol ediliyor… Lütfen pencereyi kapatmayın.', 'info');
  try {
    // a tiny real request proves the key, the API access and the model all work
    await callGemini(key, [{ text: 'ping' }]);
    await chrome.storage.local.set({ apiKey: key });
    say('Anahtarınız doğrulandı ve kaydedildi.', 'ok');
  } catch (e) {
    if (!e.quota) return say(`Anahtar kaydedilemedi. ${e.message}`);
    await chrome.storage.local.set({ apiKey: key });
    say('Anahtarınız kaydedildi; ancak Gemini kullanım kotanız şu anda dolu. Lütfen biraz sonra tekrar deneyin.', 'info');
  } finally {
    $('save').disabled = false;
  }
};

$('cv').onchange = async () => {
  const file = $('cv').files[0];
  if (!file) return;
  $('fname').textContent = file.name;
  if (file.type !== 'application/pdf') return say('Lütfen bir PDF dosyası seçin.');
  // base64 grows the file by 4/3; Gemini's inline request limit is ~20 MB
  if (file.size > 10 * 1024 * 1024) return say('Dosya boyutu en fazla 10 MB olabilir.');
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (!apiKey) return say('Lütfen önce API anahtarınızı kaydedin.');
  say('Özgeçmişiniz okunuyor… Pencereyi kapatsanız da işlem devam eder.', 'info');
  try {
    // data URL "data:application/pdf;base64,XXXX" -> XXXX
    const base64 = await new Promise((ok, fail) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.split(',')[1]);
      r.onerror = () => fail(r.error);
      r.readAsDataURL(file);
    });
    // background does the call so closing the popup doesn't drop it
    const res = await chrome.runtime.sendMessage({ type: 'cv', base64 });
    if (res.ok) say(READY, 'ok'); else say(res.error);
  } catch (e) {
    say(e.message);
  }
};
