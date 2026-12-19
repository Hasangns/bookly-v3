import { Redirect } from 'expo-router';

/** Eski adres: rakamlar artık işletme panelinin üstünde. */
export default function OwnerAnalyticsRedirect() {
  return <Redirect href="/owner/dashboard" />;
}
