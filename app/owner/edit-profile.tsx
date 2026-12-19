import { Redirect } from 'expo-router';

/** Eski adres: vitrin ve işletme bilgileri tek sayfada düzenleniyor. */
export default function OwnerEditProfileRedirect() {
  return <Redirect href={"/owner/vitrin" as any} />;
}
