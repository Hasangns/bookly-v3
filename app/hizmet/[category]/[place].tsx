import { useLocalSearchParams } from 'expo-router';

import { CategoryListing } from '@/components/site/CategoryListing';

export default function CategoryPlaceScreen() {
  const { category, place } = useLocalSearchParams<{ category: string; place: string }>();
  return <CategoryListing categorySlug={String(category || '')} placeSlug={String(place || '')} />;
}
