import { LegalPage } from '@/components/ui/LegalPage';

export default function TermsScreen() {
  return (
    <LegalPage
      title="Kullanım Koşulları ve İptal Politikası"
      updated="18 Aralık 2026"
      path="/legal/terms"
      intro="Bookly, kullanıcıları yerel işletmelerle buluşturan bir randevu aracıdır. Hizmetin kendisi (saç kesimi, masaj, servis vb.) ilgili işletme tarafından sunulur. Bookly'yi kullanarak aşağıdaki koşulları kabul etmiş olursunuz."
      sections={[
        {
          heading: 'Hesap',
          body: [
            'Kayıt olurken doğru bilgi vermekle ve şifrenizi gizli tutmakla yükümlüsünüz. Hesabınızla yapılan işlemlerden siz sorumlusunuz.',
            'Sistem yöneticisi hesapları yalnızca Bookly tarafından tanımlanır; kayıt formuyla oluşturulamaz.',
          ],
        },
        {
          heading: 'Randevular',
          body: [
            'Randevu, işletmenin o saat için müsait olması halinde oluşur ve onay ekranında gösterilir.',
            'Aynı saat dilimi iki kişiye verilemez; çakışma olursa sistem randevuyu otomatik olarak geri alır ve size bildirir.',
          ],
        },
        {
          heading: 'İptal ve erteleme politikası',
          body: [
            'Randevunuzu, randevu saatinden en az 2 saat öncesine kadar uygulama üzerinden ücretsiz iptal edebilir veya erteleyebilirsiniz.',
            'Son 2 saat içindeki iptallerde ve randevuya gelmemeniz durumunda işletme kendi iptal kurallarını uygulayabilir. Bu kurallar işletme sayfasında belirtilir.',
            'İşletme randevuyu iptal ederse size bildirim gönderilir ve ödeme yapılmışsa tamamı iade edilir.',
          ],
        },
        {
          heading: 'Ödeme ve iade',
          body: [
            'Bookly ödeme almaz. Hizmet bedeli randevu günü doğrudan işletmeye ödenir; randevu belgesi fatura yerine geçmez.',
            'Gerçek bir sürümde ödemeler lisanslı bir ödeme kuruluşu üzerinden alınır ve iadeler aynı karta 14 iş günü içinde yapılır.',
          ],
        },
        {
          heading: 'Yorumlar',
          body: [
            'Yalnızca tamamlanmış randevular için yorum yazılabilir. Hakaret, kişisel veri veya reklam içeren yorumlar kaldırılabilir.',
            'Başlangıçta listelenen işletmeler ve ilk yorumları kurgusaldır; gerçek işletmeleri temsil etmez. İşletme sahiplerinin eklediği işletmeler yönetici onayından sonra yayınlanır.',
          ],
        },
        {
          heading: 'Yapay zekâ önerileri',
          body: [
            'Asistan önerileri bilgi amaçlıdır ve hata içerebilir. Fiyat ve saatleri randevu ekranında kontrol ediniz.',
          ],
        },
        {
          heading: 'Görseller',
          body: [
            'İşletme fotoğrafları Unsplash lisansı kapsamında kullanılmaktadır (unsplash.com/license). Fotoğraflar temsilidir.',
          ],
        },
        {
          heading: 'Sorumluluğun sınırı ve uygulanacak hukuk',
          body: [
            'Bookly, işletmelerin sunduğu hizmetin kalitesinden doğrudan sorumlu değildir; şikâyetleri işletmeye iletmeye aracılık eder.',
            'Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici olarak 6502 sayılı Tüketicinin Korunması Hakkında Kanun\'dan doğan haklarınız saklıdır.',
          ],
        },
      ]}
    />
  );
}
