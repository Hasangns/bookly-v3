import { Redirect } from 'expo-router';

/** Eski geliştirici menüsü; tüm sayfalara artık üst menü ve alt bilgiden ulaşılıyor. */
export default function LegacyMenuRedirect() {
  return <Redirect href="/" />;
}
