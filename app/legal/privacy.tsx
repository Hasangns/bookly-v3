import { LegalPage } from '@/components/ui/LegalPage';
import { SITE } from '@/constants/site';

export default function PrivacyScreen() {
  return (
    <LegalPage
      title="Gizlilik ve KVKK Aydınlatma Metni"
      updated="19 Aralık 2026"
      path="/legal/privacy"
      intro="Bookly, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu sıfatıyla, hangi kişisel verileri neden işlediğini ve haklarınızı aşağıda açıklar. Yalnızca hizmeti sunmak için gereken verileri topluyoruz."
      sections={[
        {
          heading: 'Veri sorumlusu',
          body: [
            `Bookly, ${SITE.school} öğrencilerinin hazırladığı bir okul projesidir. Veri sorumlusu proje ekibidir.`,
            `İletişim: ${SITE.email}`,
          ],
        },
        {
          heading: 'Hangi verileri işliyoruz?',
          body: [
            'Hesap bilgileri: ad soyad, e-posta adresi, şifre (yalnızca geri döndürülemez bcrypt özeti olarak saklanır), şehir ve ilçe.',
            'İşletme sahipleri için ek olarak: işletme adı, adresi ve işletme telefonu.',
            'Kullanım verileri: oluşturduğunuz randevular, işletmelerle mesajlarınız, yazdığınız yorumlar ve puanlar, favorileriniz.',
            'Ödeme: Bookly ödeme almaz ve kart bilgisi istemez; ödeme işletmede yapılır.',
          ],
        },
        {
          heading: 'Verileri neden işliyoruz? (Hukuki sebep)',
          body: [
            'Randevu oluşturmak, işletmeye iletmek ve hatırlatmak için (KVKK m.5/2-c: sözleşmenin kurulması ve ifası).',
            'Hesabınızı korumak ve kötüye kullanımı önlemek için (m.5/2-f: meşru menfaat).',
            'Kampanya e-postaları yalnızca ayarlardan açık onay verirseniz gönderilir (m.5/1: açık rıza).',
          ],
        },
        {
          heading: 'Veriler nerede saklanıyor?',
          body: [
            'Hesap, randevu, mesaj ve yorum kayıtları Bookly sunucusunda saklanır. İşletmelerin yüklediği belgeler yalnızca işletme sahibi ve Bookly yöneticileri tarafından görülebilir.',
            'Tema tercihi, oturum anahtarı ve favorileriniz yalnızca tarayıcınızın yerel deposunda (localStorage) tutulur.',
          ],
        },
        {
          heading: 'Çerezler ve analiz araçları',
          body: [
            'Bookly reklam veya analiz aracı (ör. Google Analytics) kullanmaz. Oturum ve tercihler için yalnızca zorunlu yerel depolama kullanılır.',
            'İşletme haritaları Google Haritalar ile gösterilir ve yalnızca çerez bandında izin verirseniz yüklenir. Ayrıntılar Çerez Politikası sayfasındadır; tercihinizi sayfanın altındaki "Çerez tercihleri" bağlantısından değiştirebilirsiniz.',
            'Tarayıcının yerel deposunu temizleyerek bu cihazdaki tüm Bookly verilerini istediğiniz an silebilirsiniz.',
          ],
        },
        {
          heading: 'Üçüncü taraflarla paylaşım',
          body: [
            'Randevu bilgileriniz yalnızca randevu aldığınız işletmeyle paylaşılır.',
            'Yapay zekâ özellikleri açıksa, Asistan\'a yazdığınız mesaj ve işletme listesi ile yorum metinleri (isimler olmadan) yanıt üretmek için Anthropic\'in Claude API\'sine gönderilir. Mesajlarınıza kimlik, sağlık veya ödeme bilgisi yazmamanızı öneririz.',
            'Fotoğraflar Unsplash üzerinden yüklenir; bu sırada tarayıcınız Unsplash sunucularına bağlanır.',
            'Google ile giriş yaparsanız Google bize yalnızca adınızı, e-posta adresinizi ve profil fotoğrafınızı iletir; Google şifrenizi hiçbir zaman görmeyiz.',
            '"Takvime ekle" bağlantısı Google Takvim\'i sizin hesabınızla açar; etkinliği kaydetmeden önce görürsünüz. Bookly takviminize erişmez.',
            'Verileriniz satılmaz ve reklam amacıyla paylaşılmaz.',
          ],
        },
        {
          heading: 'Saklama süresi',
          body: [
            'Hesap verileri hesabınız açık kaldığı sürece saklanır. Profil > Hesap ayarları > "Hesabımı sil" ile hesabınızı istediğiniz an silebilirsiniz; kişisel bilgileriniz anonim hale getirilir ve ileri tarihli randevularınız iptal edilir. Yasal saklama yükümlülüğü olan kayıtlar bu süreler boyunca tutulur.',
          ],
        },
        {
          heading: 'KVKK m.11 kapsamındaki haklarınız',
          body: [
            'Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, işleme amacını öğrenme, aktarıldığı üçüncü kişileri bilme ve zarara uğramanız halinde tazmin talep etme haklarına sahipsiniz.',
            `Başvurularınızı İletişim sayfasındaki formdan "KVKK başvurusu" konusunu seçerek ya da ${SITE.email} adresine e-posta göndererek iletebilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır.`,
          ],
        },
      ]}
    />
  );
}
