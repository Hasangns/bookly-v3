import Head from 'expo-router/head';
import { Platform } from 'react-native';

import { SITE } from '@/constants/site';
import { absoluteUrl } from '@/constants/seo';

type SeoProps = {
  /** Sayfa başlığı; sonuna " | Bookly" eklenir */
  title?: string;
  description?: string;
  /** Kanonik yol, ör. /business/1 */
  path?: string;
  image?: string;
  /** schema.org nesneleri */
  jsonLd?: object | object[];
  noindex?: boolean;
};

/** Sayfa başına <title>, açıklama, Open Graph ve schema.org verisi. Yalnızca web'de çalışır. */
export function Seo({ title, description = SITE.description, path, image, jsonLd, noindex }: SeoProps) {
  if (Platform.OS !== 'web') return null;
  const fullTitle = title ? `${title} | ${SITE.name}` : SITE.title;
  const url = path ? absoluteUrl(path) : null;
  const ogImage = image || absoluteUrl('/og-image.png');
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex ? <meta name="robots" content="noindex" /> : null}
      {url ? <link rel="canonical" href={url} /> : null}
      <meta property="og:site_name" content={SITE.name} />
      <meta property="og:locale" content={SITE.locale} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {url ? <meta property="og:url" content={url} /> : null}
      {ogImage ? <meta property="og:image" content={ogImage} /> : null}
      <meta name="twitter:card" content="summary_large_image" />
      {blocks.map((block, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(block)}
        </script>
      ))}
    </Head>
  );
}
