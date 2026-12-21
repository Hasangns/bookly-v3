import { LegalPage } from '@/components/ui/LegalPage';
import { SITE } from '@/constants/site';
import { tt } from '@/utils/i18n';

export default function PrivacyScreen() {
  return (
    <LegalPage
      title={tt("Gizlilik ve KVKK Aydınlatma Metni")}
      updated={tt("19 Aralık 2026")}
      path="/legal/privacy"
      intro={tt("Bookly, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu sıfatıyla, hangi kişisel verileri neden işlediğini ve haklarınızı aşağıda açıklar. Yalnızca hizmeti sunmak için gereken verileri topluyoruz.")}
      sections={[
        {
          heading: tt("Veri sorumlusu"),
          body: [
            tt("Bookly, {0} öğrencilerinin hazırladığı bir okul projesidir. Veri sorumlusu proje ekibidir.", tt(SITE.school)),
            tt("İletişim: {0}", SITE.email),
          ],
        },
        {
          heading: tt("Hangi verileri işliyoruz?"),
          body: [
            tt("Hesap bilgileri: ad soyad, e-posta adresi, şifre (yalnızca geri döndürülemez bcrypt özeti olarak saklanır), şehir ve ilçe."),
            tt("İşletme sahipleri için ek olarak: işletme adı, adresi ve işletme telefonu."),
            tt("Kullanım verileri: oluşturduğunuz randevular, işletmelerle mesajlarınız, yazdığınız yorumlar ve puanlar, favorileriniz."),
            tt("Ödeme: Bookly ödeme almaz ve kart bilgisi istemez; ödeme işletmede yapılır."),
          ],
        },
        {
          heading: tt("Verileri neden işliyoruz? (Hukuki sebep)"),
          body: [
            tt("Randevu oluşturmak, işletmeye iletmek ve hatırlatmak için (KVKK m.5/2-c: sözleşmenin kurulması ve ifası)."),
            tt("Hesabınızı korumak ve kötüye kullanımı önlemek için (m.5/2-f: meşru menfaat)."),
            tt("Kampanya e-postaları yalnızca ayarlardan açık onay verirseniz gönderilir (m.5/1: açık rıza)."),
          ],
        },
        {
          heading: tt("Veriler nerede saklanıyor?"),
          body: [
            tt("Hesap, randevu, mesaj ve yorum kayıtları Bookly sunucusunda saklanır. İşletmelerin yüklediği belgeler yalnızca işletme sahibi ve Bookly yöneticileri tarafından görülebilir."),
            tt("Tema tercihi, oturum anahtarı ve favorileriniz yalnızca tarayıcınızın yerel deposunda (localStorage) tutulur."),
          ],
        },
        {
          heading: tt("Çerezler ve analiz araçları"),
          body: [
            tt("Bookly reklam veya analiz aracı (ör. Google Analytics) kullanmaz. Oturum ve tercihler için yalnızca zorunlu yerel depolama kullanılır."),
            tt("İşletme haritaları Google Haritalar ile gösterilir ve yalnızca çerez bandında izin verirseniz yüklenir. Ayrıntılar Çerez Politikası sayfasındadır; tercihinizi sayfanın altındaki \"Çerez tercihleri\" bağlantısından değiştirebilirsiniz."),
            tt("Tarayıcının yerel deposunu temizleyerek bu cihazdaki tüm Bookly verilerini istediğiniz an silebilirsiniz."),
          ],
        },
        {
          heading: tt("Üçüncü taraflarla paylaşım"),
          body: [
            tt("Randevu bilgileriniz yalnızca randevu aldığınız işletmeyle paylaşılır."),
            tt("Yapay zekâ özellikleri açıksa, Asistan'a yazdığınız mesaj ve işletme listesi ile yorum metinleri (isimler olmadan) yanıt üretmek için Anthropic'in Claude API'sine gönderilir. Mesajlarınıza kimlik, sağlık veya ödeme bilgisi yazmamanızı öneririz."),
            tt("Fotoğraflar Unsplash üzerinden yüklenir; bu sırada tarayıcınız Unsplash sunucularına bağlanır."),
            tt("Google ile giriş yaparsanız Google bize yalnızca adınızı, e-posta adresinizi ve profil fotoğrafınızı iletir; Google şifrenizi hiçbir zaman görmeyiz."),
            tt("\"Takvime ekle\" bağlantısı Google Takvim'i sizin hesabınızla açar; etkinliği kaydetmeden önce görürsünüz. Bookly takviminize erişmez."),
            tt("Verileriniz satılmaz ve reklam amacıyla paylaşılmaz."),
          ],
        },
        {
          heading: tt("Saklama süresi"),
          body: [
            tt("Hesap verileri hesabınız açık kaldığı sürece saklanır. Profil > Hesap ayarları > \"Hesabımı sil\" ile hesabınızı istediğiniz an silebilirsiniz; kişisel bilgileriniz anonim hale getirilir ve ileri tarihli randevularınız iptal edilir. Yasal saklama yükümlülüğü olan kayıtlar bu süreler boyunca tutulur."),
          ],
        },
        {
          heading: tt("KVKK m.11 kapsamındaki haklarınız"),
          body: [
            tt("Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, işleme amacını öğrenme, aktarıldığı üçüncü kişileri bilme ve zarara uğramanız halinde tazmin talep etme haklarına sahipsiniz."),
            tt("Başvurularınızı İletişim sayfasındaki formdan \"KVKK başvurusu\" konusunu seçerek ya da {0} adresine e-posta göndererek iletebilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır.", SITE.email),
          ],
        },
      ]}
    />
  );
}
