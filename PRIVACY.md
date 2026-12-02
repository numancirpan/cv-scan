# CV Scan Gizlilik Politikası

Son güncelleme: 3 Aralık 2026

CV Scan, LinkedIn iş ilanlarını özgeçmişinizle karşılaştıran bir Chrome eklentisidir. Bu sayfada hangi verilerin işlendiği, nerede saklandığı ve kimlerle paylaşıldığı açıklanmaktadır.

## Toplanan ve işlenen veriler

| Veri | Neden kullanılır | Nerede saklanır |
|---|---|---|
| Gemini API anahtarınız | Gemini servisine istek gönderebilmek için | Yalnızca tarayıcınızda (`chrome.storage.local`) |
| Özgeçmişiniz (PDF) | Metin profiline dönüştürülmek üzere Gemini'ye bir kez gönderilir | PDF saklanmaz; elde edilen metin profili yalnızca tarayıcınızda saklanır |
| İncelediğiniz iş ilanının metni | Uyum analizi için Gemini'ye gönderilir | Saklanmaz |
| Analiz sonrası sorduğunuz sorular ve yanıtlar | Sorunuzun yanıtlanması için Gemini'ye gönderilir | Saklanmaz; panel kapandığında veya başka bir ilana geçildiğinde silinir |
| Sonuç görünümü tercihiniz | Sonuçların seçtiğiniz biçimde gösterilmesi için | Yalnızca tarayıcınızda |

## Verilerin paylaşıldığı taraflar

Yukarıdaki veriler **yalnızca Google'ın Gemini API servisine** (`generativelanguage.googleapis.com`) gönderilir. Eklentinin geliştiricisine ait bir sunucu yoktur; geliştirici hiçbir veriye erişemez.

Gemini API'nin ücretsiz kullanımında Google, gönderilen verileri ürünlerini geliştirmek amacıyla kullanabilir. Ayrıntılar için [Gemini API Kullanım Koşulları](https://ai.google.dev/gemini-api/terms) incelenebilir.

## Kullanılmayanlar

- Analitik, izleme veya reklam araçları kullanılmaz.
- Veriler satılmaz ve üçüncü taraflara aktarılmaz.
- LinkedIn sayfası yalnızca siz düğmeye bastığınızda okunur. Normalde yalnızca ilan açıklaması gönderilir; ilan bölümü tanınamazsa (ör. desteklenmeyen bir arayüz dilinde) sayfanın ana bölümünün metni gönderilir ve bu metin sayfada görünen başka bilgileri (ör. önerilen kişilerin adları) içerebilir. Mesajlarınız ve bağlantı listeniz okunmaz.

## Verilerin silinmesi

Eklentiyi Chrome'dan kaldırdığınızda tarayıcıda saklanan tüm veriler (API anahtarı, özgeçmiş profili, tercihler) silinir.

## İletişim

Sorularınız ve geri bildirimleriniz için: https://forms.gle/B9qwA1Su6qbrGZwH7

GitHub kullanıyorsanız: https://github.com/numancirpan/cv-scan/issues

Geri bildirim formu Google Formlar üzerinden çalışır; forma yazdıklarınız ve isteğe bağlı olarak bıraktığınız e-posta adresi yalnızca geliştiriciye iletilir.
