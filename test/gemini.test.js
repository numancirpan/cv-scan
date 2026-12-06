import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODEL, callGemini, analyzeJob, parseAnalysis, askFollowUp } from '../gemini.js';

const ok = (text) => async (url, init) => {
  ok.last = { url, init };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
};
const fail = (status, body = {}) => async () => ({ ok: false, status, json: async () => body });

test('callGemini rejects malformed key without calling Gemini', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; };
  for (const bad of ['AIzaı123', 'AIza​123', '']) {
    await assert.rejects(callGemini(bad, []), { message: "API anahtarı hatalı görünüyor. Lütfen AI Studio'dan kopyalayıp yeniden yapıştırın." });
  }
  assert.equal(called, false);
});

test('callGemini gives a clear message when Gemini never answers', async () => {
  globalThis.fetch = async (_url, init) => {
    assert.ok(init.signal, 'request must carry a timeout signal');
    throw new DOMException('timed out', 'TimeoutError');
  };
  await assert.rejects(callGemini('k', []), { message: 'Gemini 60 saniyedir yanıt vermiyor. Lütfen biraz sonra tekrar deneyin.' });
});

test('callGemini explains a dropped connection in Turkish', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(callGemini('k', []), { message: "Gemini'ye bağlanılamadı. Lütfen internet bağlantınızı kontrol edin." });
});

test('callGemini retries on 503 then succeeds', async () => {
  let calls = 0;
  globalThis.fetch = async (...args) => (++calls < 3 ? fail(503)() : ok('y')(...args));
  assert.equal(await callGemini('k', [], undefined, 0), 'y');
  assert.equal(calls, 3);
});

test('callGemini gives up on persistent 503 with a clear message', async () => {
  globalThis.fetch = fail(503);
  await assert.rejects(callGemini('k', [], undefined, 0), { message: 'Gemini şu anda çok yoğun. Lütfen birkaç saniye sonra tekrar deneyin.' });
});

test('callGemini tells bad key apart from other 400s', async () => {
  globalThis.fetch = fail(400, { error: { details: [{ reason: 'API_KEY_INVALID' }] } });
  await assert.rejects(callGemini('k', []), { message: 'API anahtarı geçersiz. Lütfen anahtarın doğru kopyalandığından emin olun.' });
  globalThis.fetch = fail(400, { error: { message: 'Unsupported MIME type' } });
  await assert.rejects(callGemini('k', []), { message: 'Gemini isteği kabul etmedi (hata 400).' });
});

test('parseAnalysis returns valid analysis', () => {
  const a = {
    score: 72,
    matched: [{ short: 'SQL', detail: 'Veri tabanı dersi ve stajda SQL kullanmış.' }],
    missing: [{ short: 'K8s', detail: 'CV\'de Kubernetes deneyimi yok.' }],
    summary: 'iyi',
  };
  assert.deepEqual(parseAnalysis(JSON.stringify(a)), a);
});

test('parseAnalysis rejects items without short/detail', () => {
  const base = { score: 5, missing: [], summary: '' };
  assert.throws(() => parseAnalysis(JSON.stringify({ ...base, matched: ['SQL'] })), /Gemini'nin yanıtı okunamadı\. Lütfen tekrar deneyin\./);
  assert.throws(() => parseAnalysis(JSON.stringify({ ...base, matched: [{ short: 'SQL' }] })), /Gemini'nin yanıtı okunamadı\. Lütfen tekrar deneyin\./);
});

test('parseAnalysis clamps and rounds score', () => {
  const base = { matched: [], missing: [], summary: '' };
  assert.equal(parseAnalysis(JSON.stringify({ ...base, score: 140 })).score, 100);
  assert.equal(parseAnalysis(JSON.stringify({ ...base, score: -5 })).score, 0);
  assert.equal(parseAnalysis(JSON.stringify({ ...base, score: 71.6 })).score, 72);
});

test('parseAnalysis rejects garbage and missing fields', () => {
  assert.throws(() => parseAnalysis('çöp'), /Gemini'nin yanıtı okunamadı\. Lütfen tekrar deneyin\./);
  assert.throws(() => parseAnalysis('{"score":5,"matched":[],"summary":""}'), /Gemini'nin yanıtı okunamadı\. Lütfen tekrar deneyin\./);
});

test('callGemini maps HTTP errors', async () => {
  globalThis.fetch = fail(429);
  await assert.rejects(callGemini('k', []), { message: 'Gemini kullanım kotanız doldu. Lütfen biraz sonra tekrar deneyin.', quota: true });
  globalThis.fetch = fail(401);
  await assert.rejects(callGemini('k', []), { message: 'API anahtarı geçersiz. Lütfen anahtarın doğru kopyalandığından emin olun.' });
  globalThis.fetch = fail(403);
  await assert.rejects(callGemini('k', []), { message: 'API anahtarı geçersiz. Lütfen anahtarın doğru kopyalandığından emin olun.' });
  globalThis.fetch = fail(502);
  await assert.rejects(callGemini('k', []), { message: "Gemini'ye ulaşılamadı (hata 502)." });
});

test('callGemini returns text and sends key header', async () => {
  globalThis.fetch = ok('x');
  assert.equal(await callGemini('secret', [{ text: 'hi' }]), 'x');
  assert.ok(ok.last.url.includes(MODEL));
  assert.equal(ok.last.init.headers['x-goog-api-key'], 'secret');
});

test('analyzeJob sends cv and job, returns analysis', async () => {
  globalThis.fetch = ok('{"score":50,"matched":[{"short":"a","detail":"aa"}],"missing":[{"short":"b","detail":"bb"}],"summary":"s"}');
  const a = await analyzeJob('k', 'CV-PROFILI', 'ILAN-METNI');
  assert.equal(a.score, 50);
  assert.ok(ok.last.init.body.includes('CV-PROFILI'));
  assert.ok(ok.last.init.body.includes('ILAN-METNI'));
});

test('askFollowUp sends cv, job, analysis, history and the question; returns the answer', async () => {
  globalThis.fetch = ok('Cevap metni');
  const analysis = { score: 60, matched: [], missing: [{ short: 'K8s', detail: 'Kubernetes yok.' }], summary: 'ÖZET' };
  const answer = await askFollowUp('k', 'CV-PROFILI', 'ILAN-METNI', analysis, [{ q: 'ESKI-SORU', a: 'ESKI-CEVAP' }], 'YENI-SORU');
  assert.equal(answer, 'Cevap metni');
  for (const s of ['CV-PROFILI', 'ILAN-METNI', 'ÖZET', 'Kubernetes yok.', 'ESKI-SORU', 'ESKI-CEVAP', 'YENI-SORU']) {
    assert.ok(ok.last.init.body.includes(s), `${s} missing from request`);
  }
});

test('callGemini rejects a cut-off answer instead of returning it as complete', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'yarım' }] } }] }) });
  await assert.rejects(callGemini('k', []), { message: "Gemini'nin yanıtı yarıda kesildi. Lütfen tekrar deneyin." });
});
