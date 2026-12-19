import { useLocalSearchParams } from 'expo-router';

import { CategoryListing } from '@/components/site/CategoryListing';

export default function CategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  return <CategoryListing categorySlug={String(category || '')} />;
}
