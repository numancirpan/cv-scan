# CV Scan — Chrome eklentisi tasarımı

## Amaç
Kullanıcı CV'sini bir kez yükler; LinkedIn'de bir iş ilanına baktığında eklenti CV'nin ilana uyumunu puanlar, karşılanan ve eksik şartları listeler. Önce kişisel kullanım, ileride Chrome Web Store'da başkalarına dağıtım. Yatırım yok: sunucu yok.

## Hedefler
- PDF CV yükleme, Gemini ile metin profiline çevirme, tarayıcıda saklama.
- LinkedIn ilan sayfasında düğmeyle analiz: puan (0-100), karşılananlar, eksikler, kısa yorum. Türkçe.

## Hedef dışı (şimdilik)
Birden fazla CV, analiz geçmişi, CV yeniden yazma, LinkedIn dışı siteler, LinkedIn DOM değişikliklerine dayanıklılık (ertelendi).

## Anti-hedef
Kullanıcının CV'si veya API anahtarı Gemini dışında bir yere gitmemeli.

## Kısıtlar
- Manifest V3, harici bağımlılık yok.
- Her kullanıcı kendi Gemini API anahtarını girer (ücretsiz kota).
- Veriler `chrome.storage.local` içinde.

## Yaklaşımlar
- **Sunucusuz + Gemini (seçildi):** maliyet yok, dağıtılabilir. Ücretsiz kotada Google veriyi kullanabilir.
- Sunucusuz + Claude/OpenAI: ücretli anahtar gerekir, yatırım istemeyen hedefe ters.
- Yapay zekâsız anahtar kelime eşleştirme: bedava ama eksik tespiti zayıf.
- Sunuculu sürüm: yatırım gerektirir, elendi.

## Kararlar
- PDF doğrudan Gemini'ye gönderilir (PDF kütüphanesi yok); dönen metin profili saklanır, sonraki analizlerde kullanılır.
- Analiz otomatik değil, düğmeyle (kotayı korumak için) — Claude'un kararı, kullanıcı itiraz etmedi.
- Sonuç, sayfa köşesinde bir panelde gösterilir.

## Kurucuya bırakılanlar
Gemini model adı, panel görünümü, ilan metnini sayfadan alma yöntemi.

## Ek (2026-12-02): Glass tema ve sonuç görünümü
- Her madde `{ short, detail }`: `short` 1-3 kelimelik etiket, `detail` bugünkü madde uzunluğunda açıklama (karşılananlarda CV'deki kanıt, eksiklerde neyin eksik olduğu).
- Popup'ta "Sonuç görünümü" ayarı (`view`: `chips` | `list`, varsayılan `list`). Etiket: kısa etiket, hover veya klavye odağında açıklama balonu. Liste: kalın kısa başlık + altında açıklama.
- Popup, LinkedIn düğmesi ve panel onaylanan glass prototipine göre yeniden tasarlanır.
