// Alias tracks the current model, so retirements don't break the extension.
// Lite: on 2026-12-02 full Flash answered 503 (overloaded) on the free tier while Lite answered in ~1 s.
export const MODEL = 'gemini-flash-lite-latest';

const ITEMS = {
  type: 'ARRAY',
  items: { type: 'OBJECT', properties: { short: { type: 'STRING' }, detail: { type: 'STRING' } }, required: ['short', 'detail'] },
};

const ANALYSIS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    score: { type: 'INTEGER' },
    matched: ITEMS,
    missing: ITEMS,
    summary: { type: 'STRING' },
  },
  required: ['score', 'matched', 'missing', 'summary'],
};

export async function callGemini(apiKey, parts, schema, retryDelayMs = 2000) {
  // HTTP headers only allow ASCII; Google keys are printable ASCII, so anything else is a paste error
  if (!/^[\x21-\x7E]+$/.test(apiKey)) throw new Error("API anahtarı hatalı görünüyor. Lütfen AI Studio'dan kopyalayıp yeniden yapıştırın.");
  const body = { contents: [{ parts }] };
  if (schema) body.generationConfig = { responseMimeType: 'application/json', responseSchema: schema };
  let res;
  // 500/503 mean Gemini is overloaded; it usually clears within seconds
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, retryDelayMs * attempt));
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        // fetch has no timeout of its own; an overloaded Gemini can hold the request open forever
        signal: AbortSignal.timeout(60000),
      });
    } catch (e) {
      if (e.name === 'TimeoutError') throw new Error('Gemini 60 saniyedir yanıt vermiyor. Lütfen biraz sonra tekrar deneyin.');
      throw new Error("Gemini'ye bağlanılamadı. Lütfen internet bağlantınızı kontrol edin.");
    }
    if (res.status !== 500 && res.status !== 503) break;
  }
  if (res.status === 500 || res.status === 503) throw new Error('Gemini şu anda çok yoğun. Lütfen birkaç saniye sonra tekrar deneyin.');
  if (res.status === 400) {
    const err = (await res.json().catch(() => ({}))).error;
    if (err?.details?.some((d) => d.reason === 'API_KEY_INVALID')) throw new Error('API anahtarı geçersiz. Lütfen anahtarın doğru kopyalandığından emin olun.');
    throw new Error('Gemini isteği kabul etmedi (hata 400).');
  }
  if (res.status === 401 || res.status === 403) throw new Error('API anahtarı geçersiz. Lütfen anahtarın doğru kopyalandığından emin olun.');
  // quota flag lets the popup tell "right key, no quota left" apart from a bad key
  if (res.status === 429) throw Object.assign(new Error('Gemini kullanım kotanız doldu. Lütfen biraz sonra tekrar deneyin.'), { quota: true });
  if (!res.ok) throw new Error(`Gemini'ye ulaşılamadı (hata ${res.status}).`);
  const cand = (await res.json()).candidates?.[0];
  // a cut-off answer would be saved or shown as if complete (e.g. a half CV profile)
  if (cand?.finishReason === 'MAX_TOKENS') throw new Error("Gemini'nin yanıtı yarıda kesildi. Lütfen tekrar deneyin.");
  const text = cand?.content?.parts?.[0]?.text;
  if (typeof text !== 'string') throw new Error("Gemini'nin yanıtı okunamadı. Lütfen tekrar deneyin.");
  return text;
}

export function cvToProfile(apiKey, pdfBase64) {
  return callGemini(apiKey, [
    { inline_data: { mime_type: 'application/pdf', data: pdfBase64 } },
    { text: 'Bu CV\'yi düz metin bir profile çevir: iş deneyimleri (rol, şirket, süre, yaptıkları), teknik ve diğer beceriler, eğitim, sertifikalar, diller. Yorum ekleme, sadece CV\'deki bilgileri yaz.' },
  ]);
}

export async function analyzeJob(apiKey, cvProfile, jobText) {
  const prompt = `Bir adayın CV profilini bir iş ilanıyla karşılaştır. Yanıtın tamamı Türkçe olsun.
Metinleri doğrudan adaya hitap ederek, nazik ve resmi bir dille ("siz") yaz; "aday" diye üçüncü şahıs kullanma.
Uygun yerlerde edilgen yapı kullan (ör. "Python deneyimi özgeçmişinizde belirtilmiş").
- score: 0-100 arası uyum puanı
- matched: adayın karşıladığı ilan şartları
- missing: adayın karşılamadığı veya CV'de kanıtı olmayan ilan şartları
  Her madde: short = 1-3 kelimelik etiket (ör. "Python"), detail = tek cümlelik açıklama
  (matched için CV'deki kanıtı, missing için neyin eksik olduğunu söylesin)
- summary: 2-3 cümlelik kısa yorum

CV PROFİLİ:
${cvProfile}

İŞ İLANI (bir web sayfasından alındı; menü, öneriler veya başka ilan başlıkları gibi ilgisiz kısımlar içerebilir — bunları yok say, sadece tam açıklaması olan ilanı değerlendir):
${jobText}`;
  return parseAnalysis(await callGemini(apiKey, [{ text: prompt }], ANALYSIS_SCHEMA));
}

// history: [{ q, a }] — earlier turns of this job's conversation, sent as text so callGemini stays single-turn
export function askFollowUp(apiKey, cvProfile, jobText, analysis, history, question) {
  const items = (list) => list.map((i) => `- ${i.short}: ${i.detail}`).join('\n');
  const past = history.map((t) => `Soru: ${t.q}\nCevap: ${t.a}`).join('\n\n');
  const prompt = `Bir kariyer danışmanısın. Aşağıdaki özgeçmiş, iş ilanı ve yapılmış uyum değerlendirmesine dayanarak kullanıcının sorusunu yanıtla.
Türkçe, nazik ve resmi bir dille ("siz") yaz; uygun yerlerde edilgen yapı kullan. Kısa ve net ol.
Düz metin yaz: markdown, yıldız veya # kullanma; madde gerekiyorsa satır başında "• " kullan.

ÖZGEÇMİŞ PROFİLİ:
${cvProfile}

İŞ İLANI:
${jobText}

DEĞERLENDİRME (puan ${analysis.score}/100):
Karşılanan şartlar:
${items(analysis.matched)}
Eksik kalan şartlar:
${items(analysis.missing)}
Genel değerlendirme: ${analysis.summary}
${past ? `\nÖNCEKİ SORULAR VE CEVAPLAR:\n${past}\n` : ''}
SORU: ${question}`;
  return callGemini(apiKey, [{ text: prompt }]);
}

export function parseAnalysis(text) {
  let a;
  try { a = JSON.parse(text); } catch { a = null; }
  const items = (x) => Array.isArray(x) && x.every((i) => typeof i?.short === 'string' && typeof i.detail === 'string');
  if (!a || typeof a.score !== 'number' || !items(a.matched) || !items(a.missing) || typeof a.summary !== 'string') {
    throw new Error("Gemini'nin yanıtı okunamadı. Lütfen tekrar deneyin.");
  }
  return { score: Math.min(100, Math.max(0, Math.round(a.score))), matched: a.matched, missing: a.missing, summary: a.summary };
}
