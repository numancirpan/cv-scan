import { callGemini } from './gemini.js';

const $ = (id) => document.getElementById(id);
// kind: ok | err | info — picks the status badge color
const say = (msg, kind = 'err') => { $('status').textContent = msg; $('status').className = kind; };

const READY = "Özgeçmişiniz hazır. Bir iş ilanı açarak analizi başlatabilirsiniz.";
const { apiKey, cvProfile, view = 'list' } = await chrome.storage.local.get(['apiKey', 'cvProfile', 'view']);
$('key').value = apiKey || '';
$(`v-${view}`).checked = true;
if (cvProfile) say(READY, 'ok');
else say(apiKey ? 'Lütfen özgeçmişinizi yükleyin.' : 'Başlamak için lütfen API anahtarınızı kaydedin ve özgeçmişinizi yükleyin.', 'info');

for (const r of document.querySelectorAll('input[name=view]')) {
  r.onchange = () => chrome.storage.local.set({ view: r.value });
}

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
