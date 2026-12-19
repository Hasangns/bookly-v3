import { LegalPage } from '@/components/ui/LegalPage';

export default function CookiesScreen() {
  return (
    <LegalPage
      title="Çerez Politikası"
      updated="18 Aralık 2026"
      path="/legal/cookies"
      intro="Bu sayfa, Bookly'yi kullanırken tarayıcınızda hangi bilgilerin saklandığını ve hangi üçüncü taraf hizmetlerinin yüklendiğini açıklar. Zorunlu olmayan hiçbir içerik siz izin vermeden yüklenmez."
      sections={[
        {
          heading: 'Zorunlu depolama',
          body: [
            'Oturum anahtarı (giriş yaptığınızı hatırlamak için), tema tercihi (açık/koyu), çerez tercihiniz ve favorileriniz tarayıcınızın yerel deposunda (localStorage) tutulur.',
            'Bu bilgiler sitenin çalışması için gereklidir, başka bir siteyle paylaşılmaz ve reklam amacıyla kullanılmaz. Bu nedenle izin gerektirmez.',
          ],
        },
        {
          heading: 'Google Haritalar (isteğe bağlı)',
          body: [
            'İşletmelerin konumunu haritada göstermek için Google Haritalar kullanılır. Harita yüklendiğinde Google, IP adresinizi işleyebilir ve kendi çerezlerini kullanabilir.',
            'Harita yalnızca çerez bandında "Haritaya da izin ver" seçeneğini işaretlerseniz ya da harita alanındaki "Haritayı göster" düğmesine basarsanız yüklenir. İzin vermezseniz yol tarifi bağlantısı çalışmaya devam eder.',
            'Google\'ın verileri nasıl işlediği: policies.google.com/privacy',
          ],
        },
        {
          heading: 'Google ile giriş (isteğe bağlı)',
          body: [
            'Giriş penceresinde "Google ile devam et" düğmesini gösterebilmek için Google\'ın giriş betiği yüklenir. Düğmeye basmadığınız sürece Google hesabınızla ilgili hiçbir bilgi Bookly\'ye gelmez.',
          ],
        },
        {
          heading: 'Kullanmadıklarımız',
          body: ['Bookly reklam çerezi, yeniden hedefleme pikseli ya da analiz aracı (Google Analytics, Meta Pixel vb.) kullanmaz.'],
        },
        {
          heading: 'Tercihinizi değiştirme',
          body: [
            'Sayfanın altındaki "Çerez tercihleri" bağlantısından seçiminizi istediğiniz an değiştirebilirsiniz. Tarayıcı ayarlarından site verilerini silerek tüm yerel kayıtları da kaldırabilirsiniz.',
          ],
        },
      ]}
    />
  );
}
