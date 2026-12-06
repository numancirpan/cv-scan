<p align="center"><img src="icons/icon128.png" width="96" alt="CV Scan simgesi"></p>

# CV Scan

İş ilanlarını özgeçmişinizle karşılaştıran bir Chrome eklentisi. Bir ilanda tek tıkla uyum puanını, karşılanan ve eksik kalan şartları görebilir, değerlendirme hakkında sorular sorabilirsiniz.

Yapay zekâ olarak Google Gemini kullanılır. Her kullanıcı kendi ücretsiz Gemini API anahtarını girer; eklentinin bir sunucusu yoktur.

## Özellikler

- **Uyum puanı:** 0-100 arası puan ve "Güçlü / Orta düzey / Düşük uyum" etiketi
- **Karşılanan ve eksik kalan şartlar:** her madde için özgeçmişinizdeki kanıta dayanan açıklama
- **İki görünüm:** detaylı liste veya üzerine gelince açıklaması görünen kısa etiketler
- **Soru-cevap:** değerlendirmenin altında, ilanla ilgili sorular sorulabilir (ör. "Eksiklerimi nasıl kapatabilirim?"); **Ön yazı hazırla** ve **Özgeçmişimi nasıl uyarlarım?** tek tıkla sorulabilir
- **İlk kurulum rehberi:** eklenti penceresi ilk açıldığında adımlar işaretlenerek gösterilir; **Nasıl kullanılır?** bağlantısıyla tekrar açılabilir
- **Her sitede çalışır:** LinkedIn, Kariyer.net, Secretcv, Yenibiris ve Eleman.net ilanlarında düğme kendiliğinden belirir; diğer sitelerde eklenti penceresindeki **✦ Bu sayfadaki ilanı değerlendir** düğmesi kullanılabilir
- **Her dilde çalışır:** ilan ve site arayüzü Türkçe, İngilizce veya başka bir dilde olabilir
- **Gizlilik:** API anahtarı ve özgeçmiş profili yalnızca tarayıcınızda saklanır

## Kurulum

### Chrome Web Store
Yayınlandığında bağlantı buraya eklenecektir.

### Geliştirici modunda (kaynak koddan)
1. Bu depoyu indirin: **Code → Download ZIP** ve klasöre çıkarın (veya `git clone`).
2. Chrome'da `chrome://extensions` adresini açın.
3. Sağ üstten **Geliştirici modu**'nu açın.
4. **Paketlenmemiş öğe yükle**'ye tıklayın ve klasörü seçin.

## Kullanım

1. Eklenti simgesine tıklayın.
2. Gemini API anahtarınızı yapıştırıp **Kaydet**'e basın. Anahtarınız yoksa penceredeki **"Anahtarınız yok mu? Ücretsiz alın →"** bağlantısı, ekran görüntülü bir rehber açar. Herhangi bir Google hesabı yeterlidir.
3. Özgeçmişinizi (PDF, en fazla 10 MB) yükleyin.
4. Bir iş ilanı açın ve sağ alttaki **✦ Bu ilana uygun muyum?** düğmesine basın. Düğme görünmüyorsa eklenti simgesine tıklayıp **✦ Bu sayfadaki ilanı değerlendir**'e basın; analiz doğrudan başlar.

İlan metni otomatik bulunamazsa, ilan açıklamasını fareyle seçip düğmeye tekrar basabilirsiniz.

## Geri bildirim

Bir sorunla karşılaşırsanız veya öneriniz varsa eklenti penceresinin altındaki **"Sorun mu yaşıyorsunuz? Geri bildirim gönderin →"** bağlantısını kullanabilir ya da [geri bildirim formunu](https://forms.gle/B9qwA1Su6qbrGZwH7) doğrudan açabilirsiniz.

## Gizlilik

Özgeçmişiniz, incelenen ilan ve sorularınız yalnızca Google'ın Gemini API servisine gönderilir. Ücretsiz kullanımda Google bu verileri ürünlerini geliştirmek için kullanabilir. Ayrıntılar: [PRIVACY.md](PRIVACY.md)

## Geliştirme

Derleme adımı ve npm bağımlılığı yoktur; düz JavaScript (Manifest V3).

| Dosya | Görevi |
|---|---|
| `manifest.json` | Eklenti tanımı ve izinler |
| `gemini.js` | Tüm Gemini çağrıları: CV'yi profile çevirme, ilan analizi, soru-cevap, hata mesajları |
| `background.js` | Service worker; sayfadan gelen istekleri Gemini'ye iletir |
| `content.js` | İlan sayfasındaki düğme, sonuç paneli ve soru-cevap bölümü |
| `popup.html`, `popup.js` | Ayarlar penceresi (API anahtarı, özgeçmiş, görünüm) |
| `guide/` | API anahtarı rehberi |
| `test/` | `gemini.js` testleri |

### Testler
Node.js 18+ gerekir:
```
npm test
```

### Paketleme
Chrome Web Store'a yüklenecek zip dosyası yalnızca eklentinin çalışması için gereken dosyalarla oluşturulur:
```
powershell -ExecutionPolicy Bypass -File package.ps1
```
Çıktı: `dist/cv-scan-<sürüm>.zip`. Yeni bir sürüm için önce `manifest.json` içindeki `version` artırılmalıdır.

## Chrome Web Store'da yayınlama

1. [Chrome Web Store Geliştirici Paneli](https://chrome.google.com/webstore/devconsole)'nde bir geliştirici hesabı açın. Tek seferlik bir kayıt ücreti alınır (güncel tutar kayıt sırasında gösterilir).
2. **Yeni öğe**'ye tıklayıp `dist/cv-scan-<sürüm>.zip` dosyasını yükleyin.
3. Mağaza bilgilerini doldurun: açıklama, en az bir ekran görüntüsü (1280×800 veya 640×400), kategori.
4. **Gizlilik** sekmesinde:
   - Gizlilik politikası adresi: `https://github.com/numancirpan/cv-scan/blob/main/PRIVACY.md`
   - İzin gerekçeleri:
     - `storage`: API anahtarı, özgeçmiş profili ve görünüm tercihini tarayıcıda saklamak için
     - `generativelanguage.googleapis.com`: Gemini API'ye istek göndermek için
     - `activeTab` ve `scripting`: kullanıcı eklenti penceresindeki düğmeye bastığında, yalnızca o sekmedeki ilan sayfasına analiz düğmesini eklemek için
     - `linkedin.com`, `kariyer.net`, `secretcv.com`, `yenibiris.com`, `eleman.net` içerik betiği: bu iş ilanı sitelerinde analiz düğmesini ilan sayfasında kendiliğinden göstermek için (LinkedIn sayfa yenilemeden gezindiği için betik sitenin tamamında yüklenir, düğme yalnızca ilan sayfasında görünür)
   - Veri kullanımı: "Kişisel iletişim bilgileri / kullanıcı tarafından oluşturulan içerik (özgeçmiş)" işaretlenmeli; verilerin satılmadığı ve yalnızca eklentinin temel işlevi için kullanıldığı belirtilmelidir.
5. İncelemeye gönderin. İnceleme genellikle birkaç gün sürer.

## Bilinen sınırlamalar

- Siteler sayfa yapısını değiştirirse ilan metni otomatik bulunamayabilir; bu durumda metni seçerek kullanmaya devam edilebilir.
- Ücretsiz Gemini kotası dolduğunda bir süre beklemek gerekir.
- Model olarak `gemini-flash-lite-latest` kullanılır; tam Flash modeli ücretsiz katmanda sık sık yoğunluk hatası verdiği için tercih edilmiştir.
