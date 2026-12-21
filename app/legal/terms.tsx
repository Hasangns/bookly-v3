import { LegalPage } from '@/components/ui/LegalPage';
import { tt } from '@/utils/i18n';

export default function TermsScreen() {
  return (
    <LegalPage
      title={tt("Kullanım Koşulları ve İptal Politikası")}
      updated={tt("18 Aralık 2026")}
      path="/legal/terms"
      intro={tt("Bookly, kullanıcıları yerel işletmelerle buluşturan bir randevu aracıdır. Hizmetin kendisi (saç kesimi, masaj, servis vb.) ilgili işletme tarafından sunulur. Bookly'yi kullanarak aşağıdaki koşulları kabul etmiş olursunuz.")}
      sections={[
        {
          heading: tt("Hesap"),
          body: [
            tt("Kayıt olurken doğru bilgi vermekle ve şifrenizi gizli tutmakla yükümlüsünüz. Hesabınızla yapılan işlemlerden siz sorumlusunuz."),
            tt("Sistem yöneticisi hesapları yalnızca Bookly tarafından tanımlanır; kayıt formuyla oluşturulamaz."),
          ],
        },
        {
          heading: tt("Randevular"),
          body: [
            tt("Randevu, işletmenin o saat için müsait olması halinde oluşur ve onay ekranında gösterilir."),
            tt("Aynı saat dilimi iki kişiye verilemez; çakışma olursa sistem randevuyu otomatik olarak geri alır ve size bildirir."),
          ],
        },
        {
          heading: tt("İptal ve erteleme politikası"),
          body: [
            tt("Randevunuzu, randevu saatinden en az 2 saat öncesine kadar uygulama üzerinden ücretsiz iptal edebilir veya erteleyebilirsiniz."),
            tt("Son 2 saat içindeki iptallerde ve randevuya gelmemeniz durumunda işletme kendi iptal kurallarını uygulayabilir. Bu kurallar işletme sayfasında belirtilir."),
            tt("İşletme randevuyu iptal ederse size bildirim gönderilir ve ödeme yapılmışsa tamamı iade edilir."),
          ],
        },
        {
          heading: tt("Ödeme ve iade"),
          body: [
            tt("Bookly ödeme almaz. Hizmet bedeli randevu günü doğrudan işletmeye ödenir; randevu belgesi fatura yerine geçmez."),
            tt("Gerçek bir sürümde ödemeler lisanslı bir ödeme kuruluşu üzerinden alınır ve iadeler aynı karta 14 iş günü içinde yapılır."),
          ],
        },
        {
          heading: tt("Yorumlar"),
          body: [
            tt("Yalnızca tamamlanmış randevular için yorum yazılabilir. Hakaret, kişisel veri veya reklam içeren yorumlar kaldırılabilir."),
            tt("Başlangıçta listelenen işletmeler ve ilk yorumları kurgusaldır; gerçek işletmeleri temsil etmez. İşletme sahiplerinin eklediği işletmeler yönetici onayından sonra yayınlanır."),
          ],
        },
        {
          heading: tt("Yapay zekâ önerileri"),
          body: [
            tt("Asistan önerileri bilgi amaçlıdır ve hata içerebilir. Fiyat ve saatleri randevu ekranında kontrol ediniz."),
          ],
        },
        {
          heading: tt("Görseller"),
          body: [
            tt("İşletme fotoğrafları Unsplash lisansı kapsamında kullanılmaktadır (unsplash.com/license). Fotoğraflar temsilidir."),
          ],
        },
        {
          heading: tt("Sorumluluğun sınırı ve uygulanacak hukuk"),
          body: [
            tt("Bookly, işletmelerin sunduğu hizmetin kalitesinden doğrudan sorumlu değildir; şikâyetleri işletmeye iletmeye aracılık eder."),
            tt("Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici olarak 6502 sayılı Tüketicinin Korunması Hakkında Kanun'dan doğan haklarınız saklıdır."),
          ],
        },
      ]}
    />
  );
}
