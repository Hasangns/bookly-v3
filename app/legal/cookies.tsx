import { LegalPage } from '@/components/ui/LegalPage';
import { tt } from '@/utils/i18n';

export default function CookiesScreen() {
  return (
    <LegalPage
      title={tt("Çerez Politikası")}
      updated={tt("18 Aralık 2026")}
      path="/legal/cookies"
      intro={tt("Bu sayfa, Bookly'yi kullanırken tarayıcınızda hangi bilgilerin saklandığını ve hangi üçüncü taraf hizmetlerinin yüklendiğini açıklar. Zorunlu olmayan hiçbir içerik siz izin vermeden yüklenmez.")}
      sections={[
        {
          heading: tt("Zorunlu depolama"),
          body: [
            tt("Oturum anahtarı (giriş yaptığınızı hatırlamak için), tema tercihi (açık/koyu), çerez tercihiniz ve favorileriniz tarayıcınızın yerel deposunda (localStorage) tutulur."),
            tt("Bu bilgiler sitenin çalışması için gereklidir, başka bir siteyle paylaşılmaz ve reklam amacıyla kullanılmaz. Bu nedenle izin gerektirmez."),
          ],
        },
        {
          heading: tt("Google Haritalar (isteğe bağlı)"),
          body: [
            tt("İşletmelerin konumunu haritada göstermek için Google Haritalar kullanılır. Harita yüklendiğinde Google, IP adresinizi işleyebilir ve kendi çerezlerini kullanabilir."),
            tt("Harita yalnızca çerez bandında \"Haritaya da izin ver\" seçeneğini işaretlerseniz ya da harita alanındaki \"Haritayı göster\" düğmesine basarsanız yüklenir. İzin vermezseniz yol tarifi bağlantısı çalışmaya devam eder."),
            tt("Google'ın verileri nasıl işlediği: policies.google.com/privacy"),
          ],
        },
        {
          heading: tt("Google ile giriş (isteğe bağlı)"),
          body: [
            tt("Giriş penceresinde \"Google ile devam et\" düğmesini gösterebilmek için Google'ın giriş betiği yüklenir. Düğmeye basmadığınız sürece Google hesabınızla ilgili hiçbir bilgi Bookly'ye gelmez."),
          ],
        },
        {
          heading: tt("Kullanmadıklarımız"),
          body: [tt("Bookly reklam çerezi, yeniden hedefleme pikseli ya da analiz aracı (Google Analytics, Meta Pixel vb.) kullanmaz.")],
        },
        {
          heading: tt("Tercihinizi değiştirme"),
          body: [
            tt("Sayfanın altındaki \"Çerez tercihleri\" bağlantısından seçiminizi istediğiniz an değiştirebilirsiniz. Tarayıcı ayarlarından site verilerini silerek tüm yerel kayıtları da kaldırabilirsiniz."),
          ],
        },
      ]}
    />
  );
}
