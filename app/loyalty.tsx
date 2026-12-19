import { Redirect } from 'expo-router';

/** Eski sadakat sayfası kaldırıldı; adres hesabına yönlenir. */
export default function LoyaltyRedirect() {
  return <Redirect href="/(tabs)/profile" />;
}
