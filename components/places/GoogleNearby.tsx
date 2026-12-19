export type GoogleNearbyProps = {
  /** Google'da aranacak metin, ör. "Kuaför Ostim Sanayi, Ankara" */
  query: string;
  /** Kullanıcıya gösterilen bölge adı, ör. "Ostim Sanayi, Ankara" */
  areaLabel: string;
  /** Kategori adı, ör. "Kuaför" */
  categoryLabel: string;
};

/** Mobil uygulamada Google Places (Maps JavaScript API) yok; bu bölüm yalnızca web'de görünür. */
export function GoogleNearby(_props: GoogleNearbyProps) {
  return null;
}
