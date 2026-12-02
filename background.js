import { analyzeJob, askFollowUp, cvToProfile } from './gemini.js';

async function handle(msg) {
  const { apiKey, cvProfile } = await chrome.storage.local.get(['apiKey', 'cvProfile']);
  if (!apiKey) throw new Error('Lütfen önce eklenti simgesine tıklayarak API anahtarınızı kaydedin.');
  if (msg.type === 'cv') return chrome.storage.local.set({ cvProfile: await cvToProfile(apiKey, msg.base64) });
  if (!cvProfile) throw new Error('Lütfen önce eklenti simgesine tıklayarak özgeçmişinizi yükleyin.');
  if (msg.type === 'ask') return askFollowUp(apiKey, cvProfile, msg.jobText, msg.analysis, msg.history, msg.question);
  return analyzeJob(apiKey, cvProfile, msg.jobText);
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (!['analyze', 'cv', 'ask'].includes(msg.type)) return;
  handle(msg).then(
    (result) => reply({ ok: true, result }),
    (e) => reply({ ok: false, error: e.message }),
  );
  return true; // keep the channel open for the async reply
});
