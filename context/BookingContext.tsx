import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Appointment,
  Business,
  BusinessLayoutConfig,
  ChatMessage,
  GiftCard,
  NotificationItem,
  PromoCoupon,
  Receipt,
  ReviewItem,
  UserProfile,
  UserRole,
  VerificationStatus,
  StaffMember,
  PaymentCard,
} from '@/types';
import {
  availableCoupons as initialCoupons,
  businesses as rawInitialBusinesses,
  currentUser as initialUser,
  initialChatMessages,
  initialGiftCards,
  originalCovers,
} from '@/data/mock';
import { getRelativeISODate, normalizeMockSlots } from '@/utils/dates';
import { loadStoredJSON, removeStoredKey, saveStoredJSON } from '@/utils/storage';
import { api, ApiError, checkHealth, getToken, NetworkError, setToken } from '@/utils/api';
import { photosFor } from '@/data/photos';
import { tServer, tt } from '@/utils/i18n';

const STORAGE_KEY = 'bookly_app_state_v2';

// Fotoğraflar yenilendi: eski kayıtlı veride (localStorage) eski kapak varsa yenisiyle değiştir.
const OLD_COVERS = new Set(Object.values(originalCovers));
const coverById = new Map(rawInitialBusinesses.map((b) => [b.id, b]));
function coverOf(businessId: string): string {
  return coverById.get(businessId)?.imageUrl || '';
}
/**
 * Örnek veri sürümü. Örnek işletmeler (isim, fotoğraf, hizmet adları) değiştiğinde artırılır;
 * tarayıcıda eski sürümle kaydedilmiş veri bir kez güncellenir. Kullanıcının kendi randevuları,
 * yorumları, dolan saatler ve onay durumları korunur; kullanıcının eklediği işletmelere dokunulmaz.
 */
const SEED_VERSION = 4;
function migrateBusiness(b: Business): Business {
  const seed = coverById.get(b.id);
  if (!seed) return b;
  return {
    ...seed,
    rating: b.rating ?? seed.rating,
    reviewCount: b.reviewCount ?? seed.reviewCount,
    reviews: b.reviews ?? seed.reviews,
    availableSlots: b.availableSlots ?? seed.availableSlots,
    verificationStatus: b.verificationStatus ?? seed.verificationStatus,
    verified: b.verified ?? seed.verified,
    documents: b.documents ?? seed.documents,
    isOpenForBooking: b.isOpenForBooking,
  };
}
function migrateAppointment(a: Appointment): Appointment {
  const seed = coverById.get(a.businessId);
  if (!seed) return a;
  return { ...a, businessName: seed.name, businessImage: OLD_COVERS.has(a.businessImage) ? seed.imageUrl : a.businessImage };
}

/**
 * Örnek işletmelerin oturum boyunca değişmeyen ilk hali. Hep aynı nesneler döndüğü için
 * kaydederken bir işletmenin değişip değişmediği sığ karşılaştırmayla anlaşılır.
 */
let BASELINE: Business[] | null = null;
let BASELINE_BY_ID: Map<string, Business> = new Map();
type ServerReview = ReviewItem & { businessId: string; appointmentId: string; date: string };
type BusinessState = {
  verification: Record<string, VerificationStatus>;
  overrides: Record<string, Partial<Business>>;
  custom: Business[];
  reviews: ServerReview[];
};
function relativeDate(iso: string): string {
  const t = Date.parse(iso);
  if (!t) return iso;
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return tt("Bugün");
  if (days === 1) return tt("Dün");
  if (days < 7) return tt("{0} gün önce", days);
  if (days < 30) return tt("{0} hafta önce", Math.floor(days / 7));
  return tt("{0} ay önce", Math.floor(days / 30));
}
/** Sunucudaki ortak veriyi (onaylar, sahip düzenlemeleri, yeni işletmeler, yorumlar) işletme listesine uygular. */
function applyBusinessState(prev: Business[], st: BusinessState): Business[] {
  const byBiz = new Map<string, ServerReview[]>();
  for (const r of st.reviews || []) byBiz.set(r.businessId, [...(byBiz.get(r.businessId) || []), r]);
  const known = new Set(prev.map((b) => b.id));
  const custom = (st.custom || []).filter((b) => !known.has(b.id)).map((b, i) => {
    const p = b.imageUrl ? null : photosFor(b.categoryId, 7 + i);
    return {
      ...b,
      imageUrl: b.imageUrl || p?.cover || '',
      gallery: b.gallery?.length ? b.gallery : p?.gallery,
      availableSlots: normalizeMockSlots(b.availableSlots && Object.keys(b.availableSlots).length ? b.availableSlots : undefined),
    } as Business;
  });
  return [...custom, ...prev].map((b) => {
    const o = st.overrides?.[b.id];
    const v = st.verification?.[b.id];
    const server = byBiz.get(b.id);
    const customNow = (st.custom || []).find((c) => c.id === b.id);
    if (!o && !v && !server && !customNow) return b;
    const seed = BASELINE_BY_ID.get(b.id);
    let next: Business = { ...b, ...(customNow ? { ...customNow, imageUrl: customNow.imageUrl || b.imageUrl, gallery: customNow.gallery?.length ? customNow.gallery : b.gallery, availableSlots: b.availableSlots } : {}), ...(o || {}) };
    if (v) next = { ...next, verificationStatus: v, verified: v === 'approved' };
    if (server) {
      const baseReviews = (seed?.reviews || (customNow ? [] : b.reviews) || []).filter((r) => !r.appointmentId);
      const baseCount = seed?.reviewCount ?? (customNow ? 0 : b.reviewCount);
      const baseRating = seed?.rating ?? (customNow ? 0 : b.rating);
      const sum = server.reduce((t, r) => t + r.rating, 0);
      const count = baseCount + server.length;
      next = {
        ...next,
        reviews: [...server.map((r) => ({ ...r, date: relativeDate(r.date) })), ...baseReviews],
        reviewCount: count,
        rating: count ? Math.round(((baseRating * baseCount + sum) / count) * 10) / 10 : 0,
      };
    }
    return next;
  });
}

function buildInitialBusinesses(): Business[] {
  if (!BASELINE) {
    BASELINE = rawInitialBusinesses.map((b) => ({
      ...b,
      isOpenForBooking: b.isOpenForBooking ?? true,
      availableSlots: normalizeMockSlots(b.availableSlots),
    }));
    BASELINE_BY_ID = new Map(BASELINE.map((b) => [b.id, b]));
  }
  return BASELINE;
}
function changedFromBaseline(b: Business): boolean {
  const base = BASELINE_BY_ID.get(b.id);
  if (!base) return true; // kullanıcının eklediği işletme
  if (b === base) return false;
  const keys = new Set([...Object.keys(b), ...Object.keys(base)]);
  for (const k of keys) if ((b as any)[k] !== (base as any)[k]) return true;
  return false;
}
/**
 * Tarayıcıya yalnızca değişen ya da kullanıcının eklediği işletmeler kaydedilir; binlerce örnek
 * işletmenin tamamını kaydetmek tarayıcının depolama sınırını (~5 MB) aşar.
 */
function compactBusinesses(list: Business[]): Business[] {
  return list.filter(changedFromBaseline);
}

function buildInitialAppointments(): Appointment[] {
  const yesterday = getRelativeISODate(-1);
  const today = getRelativeISODate(0);
  return [
    {
      id: 'apt-1',
      businessId: '1',
      businessName: 'Selin Kuaför',
      businessImage: coverOf('1'),
      serviceName: 'Premium Saç Kesimi ve Tasarım',
      price: 550,
      date: yesterday,
      timeSlot: '14:00',
      status: 'completed',
      paymentMethod: 'credit_card',
      staffMemberName: 'Can Özkan',
      personCount: 1,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'apt-2',
      businessId: '2',
      businessName: 'Nefes Yoga Stüdyosu',
      businessImage: coverOf('2'),
      serviceName: 'Birebir Hatha Yoga Seansı (60 dk)',
      price: 600,
      date: today,
      timeSlot: '16:00',
      status: 'confirmed',
      paymentMethod: 'apple_pay',
      staffMemberName: 'Elif Doğan',
      personCount: 1,
      createdAt: new Date().toISOString(),
    },
  ];
}

const INITIAL_PAYMENT_CARDS: PaymentCard[] = [
  {
    id: 'card-1',
    cardHolder: 'Hasan Güneş',
    cardNumber: '5400 1234 5678 4892',
    lastFourDigits: '4892',
    expiryMonth: '08',
    expiryYear: '28',
    cardType: 'mastercard',
    bankName: 'Garanti BBVA Bonus',
    isDefault: true,
  },
  {
    id: 'card-2',
    cardHolder: 'Hasan Güneş',
    cardNumber: '4543 9876 5432 1045',
    lastFourDigits: '1045',
    expiryMonth: '11',
    expiryYear: '29',
    cardType: 'visa',
    bankName: 'Türkiye İş Bankası Maximum',
    isDefault: false,
  },
];

const INITIAL_RECEIPTS: Receipt[] = [
  {
    id: 'rcp-101',
    appointmentId: 'apt-1',
    businessName: 'Selin Kuaför',
    serviceName: 'Premium Saç Kesimi ve Tasarım',
    subtotal: 458.33,
    vat: 91.67,
    total: 550,
    paymentMethod: 'Garanti BBVA Bonus •••• 4892',
    transactionDate: `${getRelativeISODate(-1)} 14:00`,
    authCode: 'AUTH-9928174',
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    recipient: 'customer',
    title: 'Randevu Onaylandı',
    message: 'Nefes Yoga Stüdyosu randevunuz oluşturuldu. Saat: 16:00',
    type: 'appointment_confirmed',
    timestamp: '15 dk önce',
    read: false,
  },
  {
    id: 'n2',
    recipient: 'customer',
    title: 'AI Kişiselleştirilmiş Tavsiye',
    message: 'İlgi alanlarınıza uygun yeni doğrulanmış stüdyolar keşfedildi.',
    type: 'ai_alert',
    timestamp: '1 saat önce',
    read: false,
  },
  {
    id: 'n3',
    recipient: 'business_owner',
    title: 'İşletme Doğrulama Bildirimi',
    message: 'Selin Kuaför belgeleri incelenip onaylandı.',
    type: 'verification_update',
    timestamp: tt("Dün"),
    read: true,
  },
];

interface PersistedState {
  user: UserProfile;
  businesses: Business[];
  appointments: Appointment[];
  notifications: NotificationItem[];
  favorites: string[];
  chatMessages: ChatMessage[];
  receipts: Receipt[];
  giftCards: GiftCard[];
  paymentCards: PaymentCard[];
  loyaltyPoints: number;
  userInterests: string[];
  currentUserRole: UserRole;
  selectedBusinessId: string;
  /** Örnek veri sürümü (SEED_VERSION) */
  seedVersion?: number;
}

interface SignInExtra {
  city?: string;
  district?: string;
  phoneNumber?: string;
  linkedBusinessId?: string;
}

export interface AuthResult {
  ok: boolean;
  message: string;
  role?: UserRole;
  /** true ise sunucuya ulaşılamadı ve yerel demo moduyla devam edildi */
  offline?: boolean;
}

/** Sunucudaki kullanıcıyı uygulamanın kullanıcı modeline çevirir. */
function toUserProfile(u: any, fallbackInterests: string[]): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    avatarUrl: u.avatarUrl || '',
    interests: u.interests?.length ? u.interests : fallbackInterests,
    loyaltyPoints: u.loyaltyPoints,
    isLoggedIn: true,
    authProvider: u.authProvider || (u.googleSub ? 'google' : 'email'),
    linkedBusinessId: u.linkedBusinessId,
    city: u.city || 'Ankara',
    district: u.district || 'Çankaya',
    phoneNumber: u.phoneNumber,
    birthDate: u.birthDate,
  };
}

export type InboxItem = { id: string; at: string; title: string; text: string; href: string; icon: string; unread: boolean };

interface BookingContextType {
  user: UserProfile;
  businesses: Business[];
  appointments: Appointment[];
  notifications: NotificationItem[];
  /** Sunucudan üretilen bildirimler (randevu, yorum, mesaj) */
  inbox: InboxItem[];
  inboxUnread: number;
  refreshInbox: () => Promise<void>;
  markInboxSeen: () => void;
  favorites: string[];
  chatMessages: ChatMessage[];
  receipts: Receipt[];
  giftCards: GiftCard[];
  availableCoupons: PromoCoupon[];
  paymentCards: PaymentCard[];
  loyaltyPoints: number;
  userInterests: string[];
  currentUserRole: UserRole;
  activeBusiness: Business;
  setActiveBusinessId: (id: string) => void;
  setUserInterests: (interests: string[]) => void;
  setCurrentUserRole: (role: UserRole) => void;
  toggleFavorite: (businessId: string) => void;
  sendChatMessage: (businessId: string, text: string) => void;
  addToCalendar: (appointmentId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  spinLuckyWheel: () => { prize: string; points: number; coupon?: PromoCoupon };
  sendGiftCard: (params: { recipientName: string; recipientEmail: string; amount: number; message: string }) => GiftCard;
  validateCoupon: (code: string, amount: number) => { valid: boolean; discount: number; message: string };
  rescheduleAppointment: (appointmentId: string, newDate: string, newSlot: string) => { success: boolean; message: string };
  joinWaitlist: (businessId: string, date: string, slot: string) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, name?: string, role?: UserRole, extra?: SignInExtra) => void;
  /** Sunucu durumu: null = henüz kontrol edilmedi. */
  backendOnline: boolean | null;
  /** Randevular sunucudan çekilirken true (iskelet ekranı için) */
  appointmentsSyncing: boolean;
  aiEnabled: boolean;
  loginWithPassword: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogleCredential: (credential: string) => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;
  registerAccount: (params: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'business_owner';
    extra?: SignInExtra;
    business?: { name: string; categoryId: string; city: string; district: string; phone?: string };
  }) => Promise<AuthResult>;
  logout: () => void;
  updateUserProfile: (updatedFields: Partial<UserProfile>) => void;
  saveProfile: (fields: Partial<UserProfile>) => Promise<{ ok: boolean; message: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; message: string }>;
  updateBusinessProfile: (businessId: string, updatedFields: Partial<Business>) => void;
  updateBusinessLayoutConfig: (businessId: string, layoutConfig: BusinessLayoutConfig) => void;
  addPaymentCard: (card: {
    cardHolder: string;
    cardNumber: string;
    expiryMonth: string;
    expiryYear: string;
    cardType?: 'mastercard' | 'visa' | 'troy' | 'amex';
    bankName?: string;
  }) => void;
  removePaymentCard: (cardId: string) => void;
  setDefaultPaymentCard: (cardId: string) => void;
  bookAppointment: (params: {
    business: Business;
    serviceName: string;
    price: number;
    date: string;
    timeSlot: string;
    paymentMethod?: 'credit_card' | 'apple_pay' | 'pay_at_door';
    paymentCardLabel?: string;
    couponCode?: string;
    discountAmount?: number;
    staffMemberName?: string;
    personCount?: number;
  }) => { success: boolean; message: string; appointmentId?: string };
  cancelAppointment: (id: string) => void;
  moveAppointment: (appointmentId: string, date: string, timeSlot: string) => Promise<{ ok: boolean; message: string }>;
  createAppointment: (p: {
    business: Business;
    serviceName: string;
    unitPrice: number;
    date: string;
    timeSlot: string;
    staffMemberName?: string;
    personCount?: number;
    durationMinutes?: number;
  }) => Promise<{ ok: boolean; message: string; appointmentId?: string; needLogin?: boolean }>;
  completeAppointment: (id: string) => void;
  confirmAppointment: (id: string) => void;
  refreshAppointments: () => Promise<void>;
  addReviewAndTriggerAI: (businessId: string, reviewText: string, rating: number, userName: string) => void;
  refreshBusinessState: () => Promise<void>;
  saveBusiness: (businessId: string, patch: Partial<Business>) => Promise<{ ok: boolean; message: string }>;
  uploadBusinessPhoto: (dataUrl: string) => Promise<{ ok: boolean; url?: string; message?: string }>;
  submitReview: (appointmentId: string, rating: number, comment: string) => Promise<{ ok: boolean; message: string }>;
  addBusinessService: (businessId: string, name: string, price: number, duration: number, desc: string) => void;
  removeBusinessService: (businessId: string, serviceId: string) => void;
  addBusinessStaff: (businessId: string, name: string, title: string, avatarUrl?: string) => void;
  removeBusinessStaff: (businessId: string, staffId: string) => void;
  addNewBusiness: (businessData: Partial<Business>) => Business;
  updateBusinessVerification: (businessId: string, status: VerificationStatus) => void;
  uploadBusinessDocument: (businessId: string, docName: string) => void;
  resetDemoData: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const persisted = loadStoredJSON<Partial<PersistedState> | null>(STORAGE_KEY, null);
  const migrate = (persisted?.seedVersion ?? 1) < SEED_VERSION;
  const migratedAppointments = persisted?.appointments
    ? migrate
      ? persisted.appointments.map(migrateAppointment)
      : persisted.appointments
    : null;

  const [user, setUser] = useState<UserProfile>(persisted?.user || initialUser);
  const [businesses, setBusinesses] = useState<Business[]>(() => {
    const base = buildInitialBusinesses();
    const stored = persisted?.businesses || [];
    if (stored.length === 0) return base;
    const fixed = (migrate ? stored.map(migrateBusiness) : stored).map((b) => ({
      ...b,
      isOpenForBooking: b.isOpenForBooking ?? true,
      availableSlots: normalizeMockSlots(b.availableSlots),
    }));
    // Kayıtlı hali örnek veriyle aynıysa (kimse dokunmamışsa) örnek nesnesini kullan: kayıt küçük kalır
    const dynamic = (b: Business) =>
      JSON.stringify([b.name, b.imageUrl, b.rating, b.reviewCount, b.reviews, b.availableSlots, b.verificationStatus, b.verified, b.isOpenForBooking, b.services]);
    const byId = new Map(
      fixed.map((b) => {
        const seed = BASELINE_BY_ID.get(b.id);
        return [b.id, seed && dynamic(seed) === dynamic(b) ? seed : b] as const;
      })
    );
    const merged = base.map((b) => byId.get(b.id) || b);
    for (const b of fixed) if (!BASELINE_BY_ID.has(b.id)) merged.unshift(b);
    return merged;
  });
  const [userInterests, setUserInterests] = useState<string[]>(persisted?.userInterests || initialUser.interests);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(persisted?.currentUserRole || 'customer');
  const [favorites, setFavorites] = useState<string[]>(persisted?.favorites || ['1', '4', '6']);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const list = persisted?.chatMessages || initialChatMessages;
    if (!migrate) return list;
    return list.map((m) => {
      const seed = coverById.get(m.businessId);
      return seed ? { ...m, businessName: seed.name, businessImage: OLD_COVERS.has(m.businessImage) ? seed.imageUrl : m.businessImage } : m;
    });
  });
  const [giftCards, setGiftCards] = useState<GiftCard[]>(persisted?.giftCards || initialGiftCards);
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(persisted?.loyaltyPoints ?? 120);
  const [receipts, setReceipts] = useState<Receipt[]>(() => {
    const list = persisted?.receipts || INITIAL_RECEIPTS;
    if (!migrate || !migratedAppointments) return list;
    const nameByAppointment = new Map(migratedAppointments.map((a) => [a.id, a.businessName]));
    return list.map((r) => (nameByAppointment.has(r.appointmentId) ? { ...r, businessName: nameByAppointment.get(r.appointmentId)! } : r));
  });
  const [paymentCards, setPaymentCards] = useState<PaymentCard[]>(persisted?.paymentCards || INITIAL_PAYMENT_CARDS);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>(
    persisted?.selectedBusinessId || persisted?.user?.linkedBusinessId || '1'
  );
  // Yalnızca sunucudan gelmiş (gerçek) randevular tutulur; ziyaretçiye hazır randevu gösterilmez.
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    persisted?.user?.isLoggedIn ? (migratedAppointments || persisted?.appointments || []).filter((a) => /^apt-\d{10,}/.test(a.id)) : []
  );
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [inboxUnread, setInboxUnread] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    persisted?.user?.isLoggedIn ? (persisted?.notifications || []).filter((n) => /-\d{10,}/.test(n.id)) : []
  );

  useEffect(() => {
    saveStoredJSON<PersistedState>(STORAGE_KEY, {
      user,
      businesses: compactBusinesses(businesses),
      appointments,
      notifications,
      favorites,
      chatMessages,
      receipts,
      giftCards,
      paymentCards,
      loyaltyPoints,
      userInterests,
      currentUserRole,
      selectedBusinessId,
      seedVersion: SEED_VERSION,
    });
  }, [
    user,
    businesses,
    appointments,
    notifications,
    favorites,
    chatMessages,
    receipts,
    giftCards,
    paymentCards,
    loyaltyPoints,
    userInterests,
    currentUserRole,
    selectedBusinessId,
  ]);

  const activeBusiness = businesses.find((b) => b.id === selectedBusinessId) || businesses[0];
  const setActiveBusinessId = (id: string) => setSelectedBusinessId(id);

  const toggleFavorite = (businessId: string) => {
    setFavorites((prev) =>
      prev.includes(businessId) ? prev.filter((id) => id !== businessId) : [...prev, businessId]
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const validateCoupon = (code: string, amount: number) => {
    const clean = code.trim().toUpperCase();
    const found = initialCoupons.find((c) => c.code === clean);
    if (!found) {
      return { valid: false, discount: 0, message: tt("Geçersiz kupon kodu.") };
    }
    if (found.minSpend && amount < found.minSpend) {
      return { valid: false, discount: 0, message: tt("Bu kupon en az {0} ₺ harcamalarda geçerlidir.", found.minSpend) };
    }
    const discount = found.discountPercent
      ? Number(((amount * found.discountPercent) / 100).toFixed(2))
      : found.discountFlat || 0;
    return { valid: true, discount, message: `${found.description}` };
  };

  const spinLuckyWheel = () => {
    const prizes = [
      { prize: '+50 Bookly Sadakat Puanı', points: 50 },
      { prize: '%15 İndirim Kuponu (OGRENCI15)', points: 20, coupon: initialCoupons[1] },
      { prize: '+100 Bookly Sadakat Puanı', points: 100 },
      { prize: 'Ücretsiz Kahve ve Saç Bakımı İkramı', points: 30 },
      { prize: '50 ₺ Hediye Çeki (BOOKLY50)', points: 40, coupon: initialCoupons[2] },
    ];
    const picked = prizes[Math.floor(Math.random() * prizes.length)];
    setLoyaltyPoints((prev) => prev + picked.points);

    const notif: NotificationItem = {
      id: `nw-${Date.now()}`,
      recipient: 'customer',
      title: 'Şans Çarkı Ödülü Kazandınız!',
      message: tt("Tebrikler! {0} hesabınıza tanımlandı.", picked.prize),
      type: 'ai_alert',
      timestamp: tt("Şimdi"),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);

    return picked;
  };

  const sendGiftCard = ({
    recipientName,
    recipientEmail,
    amount,
    message,
  }: {
    recipientName: string;
    recipientEmail: string;
    amount: number;
    message: string;
  }) => {
    const newCard: GiftCard = {
      id: `gc-${Date.now()}`,
      senderName: user.name,
      recipientName,
      recipientEmail,
      amount,
      message,
      code: `GIFT-${Math.floor(1000 + Math.random() * 9000)}-${amount}`,
      createdAt: tt("Bugün"),
    };
    setGiftCards((prev) => [newCard, ...prev]);
    pushToServer('/api/loyalty/gift-cards', 'POST', { recipientName, recipientEmail, amount, message });

    const notif: NotificationItem = {
      id: `ngc-${Date.now()}`,
      recipient: 'customer',
      title: tt("Hediye Kartı Gönderildi"),
      message: tt("{0} adına {1} ₺ değerindeki dijital hediye kartınız iletildi.", recipientName, amount),
      type: 'ai_alert',
      timestamp: tt("Şimdi"),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    return newCard;
  };

  /** Randevuyu sunucuda yeni saate taşır; sunucu kabul ederse listede günceller. */
  const moveAppointment = async (appointmentId: string, date: string, timeSlot: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api<{ message: string; appointment: Appointment }>(`/api/appointments/${appointmentId}/reschedule`, { method: 'PUT', body: { date, timeSlot } });
      setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? { ...a, date, timeSlot, status: 'confirmed' } : a)));
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      return { ok: false, message: e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.") };
    }
  };

  const rescheduleAppointment = (appointmentId: string, newDate: string, newSlot: string) => {
    const targetApt = appointments.find((a) => a.id === appointmentId);
    if (!targetApt) return { success: false, message: tt("Randevu bulunamadı.") };

    const isConflict = appointments.some(
      (a) =>
        a.id !== appointmentId &&
        a.businessId === targetApt.businessId &&
        a.date === newDate &&
        a.timeSlot === newSlot &&
        a.status !== 'cancelled'
    );

    if (isConflict) {
      return { success: false, message: tt("Seçtiğiniz yeni saat dilimi az önce doldu.") };
    }

    const oldDate = targetApt.date;
    const oldSlot = targetApt.timeSlot;

    setAppointments((prev) =>
      prev.map((a) => (a.id === appointmentId ? { ...a, date: newDate, timeSlot: newSlot, status: 'confirmed' } : a))
    );
    pushToServer(`/api/appointments/${appointmentId}/reschedule`, 'PUT', { date: newDate, timeSlot: newSlot });

    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== targetApt.businessId) return b;
        const nextSlots = { ...b.availableSlots };
        if (oldDate && oldSlot) {
          const restored = Array.from(new Set([...(nextSlots[oldDate] || []), oldSlot])).sort();
          nextSlots[oldDate] = restored;
        }
        if (nextSlots[newDate]) {
          nextSlots[newDate] = nextSlots[newDate].filter((s) => s !== newSlot);
        }
        return { ...b, availableSlots: nextSlots };
      })
    );

    const notif: NotificationItem = {
      id: `nr-${Date.now()}`,
      recipient: 'customer',
      title: tt("Randevu Tarihiniz Güncellendi"),
      message: tt("{0} randevunuz {1} saat {2} olarak yeniden planlandı.", targetApt.businessName, newDate, newSlot),
      type: 'appointment_confirmed',
      timestamp: tt("Şimdi"),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);

    return { success: true, message: tt("Randevunuz başarıyla yeni saate taşındı.") };
  };

  const joinWaitlist = (businessId: string, date: string, slot: string) => {
    const targetBus = businesses.find((b) => b.id === businessId);
    const busName = targetBus ? targetBus.name : tt("İşletme");
    const notif: NotificationItem = {
      id: `nwl-${Date.now()}`,
      recipient: 'customer',
      title: tt("Bekleme Listesine Eklendiniz"),
      message: tt("{0} için {1} {2} saatinde boşluk oluşursa size öncelikli bildirim iletilecektir.", busName, date, slot),
      type: 'ai_alert',
      timestamp: tt("Şimdi"),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const sendChatMessage = (businessId: string, text: string) => {
    const targetBus = businesses.find((b) => b.id === businessId);
    const busName = targetBus ? targetBus.name : tt("İşletme");
    const busImg = targetBus ? targetBus.imageUrl : 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=200&h=200&fit=crop';

    const userMsg: ChatMessage = {
      id: `cmsg-${Date.now()}`,
      businessId,
      businessName: busName,
      businessImage: busImg,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);

    setTimeout(() => {
      const replies = [
        `Merhaba! Sorunuz için teşekkür ederiz. Randevunuz öncesinde detayları özenle hazırlıyoruz.`,
        `Tabii ki, belirttiğiniz kriterler bizim için uygundur. Randevu saatinde sizi ağırlamaktan mutluluk duyarız`,
        `Bilgilendirme için teşekkürler! İşlem öncesinde özel talebinizi not aldık.`,
      ];
      const botReply: ChatMessage = {
        id: `cmsg-rep-${Date.now()}`,
        businessId,
        businessName: busName,
        businessImage: busImg,
        sender: 'business',
        text: replies[Math.floor(Math.random() * replies.length)],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, botReply]);
    }, 900);
  };

  const addToCalendar = (appointmentId: string) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === appointmentId ? { ...a, addedToCalendar: true } : a))
    );
  };

  const signInWithGoogle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const finalRole: UserRole = currentUserRole || 'customer';
    setUser({
      id: `usr-google-${Date.now()}`,
      name: 'Hasan Güneş',
      email: 'hasan.gunes@gmail.com',
      role: finalRole,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
      interests: userInterests,
      isLoggedIn: true,
      authProvider: 'google',
      linkedBusinessId: selectedBusinessId || '1',
      unreadNotifications: 1,
      city: 'Ankara',
      district: 'Çankaya',
      phoneNumber: '+90 (555) 345 67 89',
    });
  };

  const signInWithEmail = (email: string, name?: string, role?: UserRole, extra?: SignInExtra) => {
    const isEmailAdmin = email.toLowerCase().includes('admin') || role === 'admin';
    const isEmailOwner =
      email.toLowerCase().includes('isletme') ||
      email.toLowerCase().includes('owner') ||
      role === 'business_owner';
    const finalRole: UserRole = isEmailAdmin ? 'admin' : isEmailOwner ? 'business_owner' : 'customer';

    const targetBizId = extra?.linkedBusinessId || selectedBusinessId || '1';
    if (extra?.linkedBusinessId) {
      setSelectedBusinessId(extra.linkedBusinessId);
    }

    setCurrentUserRole(finalRole);
    setUser({
      id: `usr-${Date.now()}`,
      name: name || (isEmailAdmin ? tt("Bookly Sistem Admini") : isEmailOwner ? tt("İşletme Sahibi") : 'Hasan Güneş'),
      email,
      role: finalRole,
      avatarUrl: isEmailAdmin
        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'
        : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
      interests: userInterests,
      isLoggedIn: true,
      authProvider: 'email',
      linkedBusinessId: targetBizId,
      unreadNotifications: isEmailAdmin ? 3 : 1,
      city: extra?.city || 'Ankara',
      district: extra?.district || 'Çankaya',
      phoneNumber: extra?.phoneNumber || '+90 (555) 345 67 89',
    });
  };

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [appointmentsSyncing, setAppointmentsSyncing] = useState(false);

  useEffect(() => {
    checkHealth().then(({ online, ai }) => {
      setBackendOnline(online);
      setAiEnabled(ai);
      if (!online) return;
      // Onaylar, işletme sahiplerinin düzenlemeleri, yeni işletmeler ve yorumlar sunucuda; herkes aynısını görür.
      refreshBusinessState();
    });
  }, []);

  /** Sunucuya giriş yapıldıktan sonra kullanıcının randevularını sunucudan çeker. */
  const syncAppointmentsFromServer = async () => {
    setAppointmentsSyncing(true);
    try {
      const list = await api<Appointment[]>('/api/appointments');
      if (Array.isArray(list)) setAppointments(list);
    } catch {
      // senkronizasyon başarısızsa yerel liste kalır
    } finally {
      setAppointmentsSyncing(false);
    }
  };

  const applyServerSession = (token: string, serverUser: any) => {
    setToken(token);
    const profile = toUserProfile(serverUser, userInterests);
    setUser(profile);
    setCurrentUserRole(profile.role);
    if (profile.linkedBusinessId) setSelectedBusinessId(profile.linkedBusinessId);
    if (typeof serverUser.loyaltyPoints === 'number') setLoyaltyPoints(serverUser.loyaltyPoints);
    setBackendOnline(true);
    syncAppointmentsFromServer();
    return profile;
  };

  const loginWithPassword = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const res = await api<{ token: string; user: any; message: string }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      const profile = applyServerSession(res.token, res.user);
      return { ok: true, message: tServer(res.message), role: profile.role };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      if (e instanceof NetworkError) {
        setBackendOnline(false);
        return { ok: false, message: tt("Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.") };
      }
      return { ok: false, message: tt("Beklenmeyen bir hata oluştu.") };
    }
  };

  /** Google Identity Services'in verdiği ID token'ı sunucuda doğrulatıp oturum açar. */
  const loginWithGoogleCredential = async (credential: string): Promise<AuthResult> => {
    try {
      const res = await api<{ token: string; user: any; message: string }>('/api/auth/google', {
        method: 'POST',
        body: { credential },
        auth: false,
      });
      const profile = applyServerSession(res.token, res.user);
      return { ok: true, message: tServer(res.message), role: profile.role };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      if (e instanceof NetworkError) {
        setBackendOnline(false);
        return { ok: false, message: tt("Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.") };
      }
      return { ok: false, message: tt("Beklenmeyen bir hata oluştu.") };
    }
  };

  /** Sunucudaki ortak işletme verisini çeker ve listeye uygular. */
  const refreshBusinessState = async () => {
    try {
      const st = await api<BusinessState>('/api/businesses/state', { auth: false });
      setBusinesses((prev) => applyBusinessState(prev, st));
    } catch {
      /* sunucu yoksa yerel veriyle devam */
    }
  };

  /** İşletme sahibi (kendi işletmesi) ya da yönetici işletme bilgilerini/vitrin düzenini kaydeder. */
  const saveBusiness = async (businessId: string, patch: Partial<Business>): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api<{ message: string; patch: Partial<Business> }>(`/api/businesses/${businessId}`, { method: 'PUT', body: patch });
      setBusinesses((prev) => prev.map((b) => (b.id === businessId ? { ...b, ...res.patch } : b)));
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      return { ok: false, message: tt("Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.") };
    }
  };

  /** Fotoğrafı sunucuya yükler; sitede kullanılacak adresi döndürür. */
  const uploadBusinessPhoto = async (dataUrl: string): Promise<{ ok: boolean; url?: string; message?: string }> => {
    try {
      const res = await api<{ url: string }>('/api/owner/photos', { method: 'POST', body: { dataUrl } });
      return { ok: true, url: res.url };
    } catch (e) {
      return { ok: false, message: e instanceof ApiError ? e.message : tt("Fotoğraf yüklenemedi. Bağlantını kontrol et.") };
    }
  };

  /** Müşteri, gittiği randevu için yorum yazar (sunucuda saklanır, herkes görür). */
  const submitReview = async (appointmentId: string, rating: number, comment: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api<{ message: string }>('/api/reviews', { method: 'POST', body: { appointmentId, rating, comment } });
      await refreshBusinessState();
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      return { ok: false, message: tt("Sunucuya ulaşılamadı. Yorumun gönderilemedi, biraz sonra tekrar dene.") };
    }
  };

  const registerAccount = async ({
    name,
    email,
    password,
    role,
    extra,
    business,
  }: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'business_owner';
    extra?: SignInExtra;
    business?: { name: string; categoryId: string; city: string; district: string; phone?: string };
  }): Promise<AuthResult> => {
    try {
      const res = await api<{ token: string; user: any; message: string; business?: Business }>('/api/auth/register', {
        method: 'POST',
        body: { name, email, password, role, interests: userInterests, business, city: extra?.city, district: extra?.district, phoneNumber: extra?.phoneNumber },
        auth: false,
      });
      if (res.business) {
        setBusinesses((prev) => applyBusinessState(prev, { verification: {}, overrides: {}, custom: [res.business!], reviews: [] }));
        setSelectedBusinessId(res.business.id);
      }
      const profile = applyServerSession(res.token, { ...res.user, ...extra, linkedBusinessId: res.user?.linkedBusinessId });
      return { ok: true, message: tServer(res.message), role: profile.role };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      if (e instanceof NetworkError) {
        setBackendOnline(false);
        return { ok: false, message: tt("Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.") };
      }
      return { ok: false, message: tt("Beklenmeyen bir hata oluştu.") };
    }
  };

  /** Oturum varsa değişikliği sunucuya da yazar; çakışma olursa kullanıcıya bildirir. */
  const pushToServer = (path: string, method: string, body?: unknown, onConflict?: (msg: string) => void) => {
    if (!user.isLoggedIn || backendOnline === false) return;
    api(path, { method, body }).catch((e) => {
      if (e instanceof ApiError && e.status === 409 && onConflict) onConflict(e.message);
    });
  };

  /** KVKK: hesabı ve kişisel verileri sunucudan siler, sonra oturumu kapatır. */
  const deleteAccount = async (): Promise<AuthResult> => {
    try {
      const res = await api<{ message: string }>('/api/auth/me', { method: 'DELETE' });
      logout();
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.message };
      return { ok: false, message: tt("Sunucuya ulaşılamadı. Hesabın silinmedi; bağlantı gelince tekrar dene.") };
    }
  };

  const refreshInbox = async () => {
    if (!getToken()) return;
    try {
      const r = await api<{ notifications: InboxItem[]; unread: number }>('/api/notifications');
      setInbox(r.notifications);
      setInboxUnread(r.unread);
    } catch {
      // bağlantı yoksa son liste kalır
    }
  };

  const markInboxSeen = () => {
    if (!inboxUnread) return;
    setInboxUnread(0);
    setInbox((list) => list.map((n) => ({ ...n, unread: false })));
    api('/api/notifications/seen', { method: 'POST' }).catch(() => {});
  };

  useEffect(() => {
    if (!user.isLoggedIn) {
      setInbox([]);
      setInboxUnread(0);
      return;
    }
    refreshInbox();
    const t = setInterval(refreshInbox, 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.isLoggedIn, user.id]);

  const logout = () => {
    setToken(null);
    setCurrentUserRole('customer');
    setAppointments([]);
    setNotifications([]);
    setChatMessages([]);
    setUser({
      id: 'guest',
      name: tt("Misafir Kullanıcı"),
      email: '',
      role: 'customer',
      avatarUrl: '',
      interests: ['all'],
      isLoggedIn: false,
      authProvider: 'guest',
      city: 'Ankara',
      district: 'Çankaya',
    });
  };

  const updateUserProfile = (updatedFields: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updatedFields }));
  };

  /** Profil bilgilerini sunucuya kaydeder (ad, şehir, telefon, doğum tarihi, fotoğraf, ilgi alanları). */
  const saveProfile = async (fields: Partial<UserProfile>): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api<{ message: string; user: any }>('/api/auth/me', { method: 'PUT', body: fields });
      setUser((prev) => ({ ...prev, ...toUserProfile(res.user, userInterests) }));
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      return { ok: false, message: e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.") };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api<{ message: string }>('/api/auth/password', { method: 'PUT', body: { currentPassword, newPassword } });
      return { ok: true, message: tServer(res.message) };
    } catch (e) {
      return { ok: false, message: e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.") };
    }
  };

  const updateBusinessProfile = (businessId: string, updatedFields: Partial<Business>) => {
    setBusinesses((prev) =>
      prev.map((b) => (b.id === businessId ? { ...b, ...updatedFields } : b))
    );
  };

  const updateBusinessLayoutConfig = (businessId: string, layoutConfig: BusinessLayoutConfig) => {
    setBusinesses((prev) =>
      prev.map((b) => (b.id === businessId ? { ...b, layoutConfig } : b))
    );
  };

  /**
   * Randevuyu önce sunucuya yazar; sunucu kabul ederse listeye ekler. Böylece aynı saati iki kişi alamaz
   * ve randevu işletme panelinde hemen görünür. Ödeme işletmede yapılır.
   */
  const createAppointment = async (p: {
    business: Business;
    serviceName: string;
    unitPrice: number;
    date: string;
    timeSlot: string;
    staffMemberName?: string;
    personCount?: number;
    durationMinutes?: number;
  }): Promise<{ ok: boolean; message: string; appointmentId?: string; needLogin?: boolean }> => {
    if (!user.isLoggedIn) return { ok: false, needLogin: true, message: tt("Randevu almak için giriş yap.") };
    if (p.business.isOpenForBooking === false) return { ok: false, message: tt("Bu işletme şu an yeni randevu almıyor.") };
    const count = Math.max(1, p.personCount || 1);
    const body = {
      id: `apt-${Date.now()}`,
      businessId: p.business.id,
      businessName: p.business.name,
      businessImage: p.business.imageUrl,
      serviceName: count > 1 ? tt("{0} ({1} kişi)", p.serviceName, count) : p.serviceName,
      price: p.unitPrice * count,
      date: p.date,
      timeSlot: p.timeSlot,
      paymentMethod: 'pay_at_door',
      staffMemberName: p.staffMemberName,
      personCount: count,
      durationMinutes: p.durationMinutes || 30,
    };
    try {
      const res = await api<{ appointment: Appointment }>('/api/appointments', { method: 'POST', body });
      setAppointments((prev) => [res.appointment, ...prev.filter((a) => a.id !== res.appointment.id)]);
      setLoyaltyPoints((v) => v + 30);
      return { ok: true, message: tt("Randevun oluşturuldu."), appointmentId: res.appointment.id };
    } catch (e) {
      if (e instanceof ApiError) return { ok: false, message: e.status === 401 ? tt("Oturumun sona ermiş. Tekrar giriş yap.") : e.message, needLogin: e.status === 401 };
      return { ok: false, message: tt("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.") };
    }
  };

  const bookAppointment = ({
    business,
    serviceName,
    price,
    date,
    timeSlot,
    paymentMethod = 'credit_card',
    paymentCardLabel,
    couponCode,
    discountAmount = 0,
    staffMemberName = tt("Fark Etmez / İlk Müsait Uzman"),
    personCount = 1,
  }: {
    business: Business;
    serviceName: string;
    price: number;
    date: string;
    timeSlot: string;
    paymentMethod?: 'credit_card' | 'apple_pay' | 'pay_at_door';
    paymentCardLabel?: string;
    couponCode?: string;
    discountAmount?: number;
    staffMemberName?: string;
    personCount?: number;
  }) => {
    if (business.isOpenForBooking === false) {
      return {
        success: false,
        message: tt("Bu işletme şu anda geçici olarak yeni randevu alımını durdurmuştur."),
      };
    }

    const isConflict = appointments.some(
      (a) =>
        a.businessId === business.id &&
        a.date === date &&
        a.timeSlot === timeSlot &&
        a.status !== 'cancelled'
    );

    if (isConflict) {
      return { success: false, message: tt("Bu saat dilimi az önce doldu. Lütfen başka bir saat seçin.") };
    }

    const calculatedTotal = Math.max(0, price * personCount - discountAmount);
    const aptId = `apt-${Date.now()}`;
    const newAppointment: Appointment = {
      id: aptId,
      businessId: business.id,
      businessName: business.name,
      businessImage: business.imageUrl,
      serviceName: personCount > 1 ? tt("{0} ({1} Kişi)", serviceName, personCount) : serviceName,
      price: calculatedTotal,
      date,
      timeSlot,
      status: 'confirmed',
      paymentMethod,
      staffMemberName,
      personCount,
      couponCode,
      discountAmount,
      createdAt: new Date().toISOString(),
    };

    setAppointments((prev) => [newAppointment, ...prev]);
    setLoyaltyPoints((prev) => prev + 30);
    pushToServer('/api/appointments', 'POST', newAppointment, (msg) => {
      // Başka bir cihazdan aynı saat alınmışsa yerel randevuyu geri al
      setAppointments((prev) => prev.map((a) => (a.id === aptId ? { ...a, status: 'cancelled' } : a)));
      setNotifications((prev) => [
        { id: `nconf-${Date.now()}`, recipient: 'customer', title: tt("Saat dolu"), message: msg, type: 'appointment_cancelled', timestamp: tt("Şimdi"), read: false },
        ...prev,
      ]);
    });

    const newReceipt: Receipt = {
      id: `rcp-${Date.now()}`,
      appointmentId: aptId,
      businessName: business.name,
      serviceName: personCount > 1 ? tt("{0} ({1} Kişi)", serviceName, personCount) : serviceName,
      subtotal: Number((calculatedTotal * 0.8333).toFixed(2)),
      vat: Number((calculatedTotal * 0.1667).toFixed(2)),
      total: calculatedTotal,
      discountApplied: discountAmount,
      paymentMethod:
        paymentMethod === 'apple_pay'
          ? 'Apple Pay / Google Pay'
          : paymentMethod === 'pay_at_door'
          ? 'Hizmet Yerinde Ödeme'
          : paymentCardLabel || 'Kredi Kartı (MasterCard)',
      transactionDate: `${date} ${timeSlot}`,
      authCode: `AUTH-${Math.floor(1000000 + Math.random() * 9000000)}`,
    };
    setReceipts((prev) => [newReceipt, ...prev]);

    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === business.id && b.availableSlots[date]) {
          return {
            ...b,
            availableSlots: {
              ...b.availableSlots,
              [date]: b.availableSlots[date].filter((slot) => slot !== timeSlot),
            },
          };
        }
        return b;
      })
    );

    const cNotif: NotificationItem = {
      id: `nc-${Date.now()}`,
      recipient: 'customer',
      title: tt("Randevunuz Onaylandı (+30 Puan Kazandınız)"),
      message: tt("{0} randevunuz oluşturuldu ({1} {2}). Uzman: {3}", business.name, date, timeSlot, staffMemberName),
      type: 'appointment_confirmed',
      timestamp: tt("Şimdi"),
      read: false,
    };
    const oNotif: NotificationItem = {
      id: `no-${Date.now() + 1}`,
      recipient: 'business_owner',
      title: tt("Yeni Randevu Talebi"),
      message: tt("{0} ({1} Kişi) randevusu alındı: {2} {3}", serviceName, personCount, date, timeSlot),
      type: 'appointment_confirmed',
      timestamp: tt("Şimdi"),
      read: false,
    };

    setNotifications((prev) => [cNotif, oNotif, ...prev]);
    return { success: true, message: tt("Randevu başarıyla oluşturuldu."), appointmentId: aptId };
  };

  const cancelAppointment = (id: string) => {
    const target = appointments.find((a) => a.id === id);
    if (currentUserRole === 'business_owner' || currentUserRole === 'admin') {
      pushToServer(`/api/owner/appointments/${id}/status`, 'PUT', { status: 'cancelled' });
    } else {
      pushToServer(`/api/appointments/${id}`, 'DELETE');
    }
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === id ? { ...apt, status: 'cancelled' } : apt))
    );

    if (target) {
      setBusinesses((prev) =>
        prev.map((b) => {
          if (b.id !== target.businessId) return b;
          const existing = b.availableSlots[target.date] || [];
          const restored = Array.from(new Set([...existing, target.timeSlot])).sort();
          return {
            ...b,
            availableSlots: {
              ...b.availableSlots,
              [target.date]: restored,
            },
          };
        })
      );

      const notif: NotificationItem = {
        id: `ncan-${Date.now()}`,
        recipient: 'customer',
        title: tt("Randevu İptal Edildi"),
        message: tt("{0} ({1} {2}) randevunuz iptal edildi.", target.businessName, target.date, target.timeSlot),
        type: 'appointment_cancelled',
        timestamp: tt("Şimdi"),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    }
  };

  const confirmAppointment = (id: string) => {
    pushToServer(`/api/owner/appointments/${id}/status`, 'PUT', { status: 'confirmed' });
    setAppointments((prev) => prev.map((apt) => (apt.id === id ? { ...apt, status: 'confirmed' } : apt)));
  };

  const completeAppointment = (id: string) => {
    const target = appointments.find((a) => a.id === id);
    pushToServer(`/api/owner/appointments/${id}/status`, 'PUT', { status: 'completed' });
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === id ? { ...apt, status: 'completed' } : apt))
    );
    if (target) {
      const notif: NotificationItem = {
        id: `ncmp-${Date.now()}`,
        recipient: 'customer',
        title: tt("Hizmet Tamamlandı"),
        message: tt("{0} randevun tamamlandı. Deneyimini Randevularım sayfasından değerlendirebilirsin.", target.businessName),
        type: 'appointment_confirmed',
        timestamp: tt("Şimdi"),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    }
  };

  const addReviewAndTriggerAI = (
    businessId: string,
    reviewText: string,
    rating: number,
    userName: string
  ) => {
    const newReview: ReviewItem = {
      id: `rev-${Date.now()}`,
      userName,
      source: 'bookly_internal',
      rating,
      date: tt("Az önce"),
      comment: reviewText,
    };

    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          const updatedReviews = [newReview, ...b.reviews];
          const newAvgRating = Number(
            ((b.rating * b.reviewCount + rating) / (b.reviewCount + 1)).toFixed(1)
          );
          const currentScore = b.aiSummaryDetail?.sentimentScore || 90;
          const newSentiment = Math.min(100, Math.max(70, currentScore + (rating >= 4 ? 1 : -3)));

          return {
            ...b,
            rating: newAvgRating,
            reviewCount: b.reviewCount + 1,
            reviews: updatedReviews,
            aiSummary: `Son kullanıcı deneyimi: "${reviewText.slice(0, 70)}..."`,
            aiSummaryDetail: {
              highlight: `Son kullanıcı değerlendirmeleriyle zenginleştirildi: ${reviewText.slice(0, 60)}...`,
              sentimentScore: newSentiment,
              qualityScore: Math.min(100, (b.aiSummaryDetail?.qualityScore || 90) + (rating === 5 ? 1 : 0)),
              priceTransparency: b.aiSummaryDetail?.priceTransparency || 'Çok Şeffaf',
              atmosphere: b.aiSummaryDetail?.atmosphere || 'Temiz ve düzenli stüdyo',
              topStrengths: b.aiSummaryDetail?.topStrengths || ['Hızlı servis', 'Güler yüzlü karşılama'],
              reviewSourceCount: {
                googleMaps: b.aiSummaryDetail?.reviewSourceCount.googleMaps || 200,
                booklyInternal: (b.aiSummaryDetail?.reviewSourceCount.booklyInternal || 10) + 1,
              },
            },
          };
        }
        return b;
      })
    );

    // AI anahtarı tanımlıysa, yorumların gerçek özeti Claude ile yeniden üretilir.
    if (aiEnabled) {
      const biz = businesses.find((b) => b.id === businessId);
      const reviews = [newReview, ...(biz?.reviews || [])].map((r) => ({ rating: r.rating, comment: r.comment }));
      api<{ summary: string; sentimentScore: number; topStrengths: string[] }>('/api/ai/review-summary', {
        method: 'POST',
        auth: false,
        body: { businessName: biz?.name, reviews },
      })
        .then((ai) =>
          setBusinesses((prev) =>
            prev.map((b) =>
              b.id === businessId && b.aiSummaryDetail
                ? {
                    ...b,
                    aiSummary: ai.summary || b.aiSummary,
                    aiSummaryDetail: {
                      ...b.aiSummaryDetail,
                      highlight: ai.summary || b.aiSummaryDetail.highlight,
                      sentimentScore: Math.round(ai.sentimentScore ?? b.aiSummaryDetail.sentimentScore),
                      topStrengths: ai.topStrengths?.length ? ai.topStrengths : b.aiSummaryDetail.topStrengths,
                    },
                  }
                : b
            )
          )
        )
        .catch(() => {
          // AI cevap vermezse yerel tahmin olduğu gibi kalır
        });
    }
  };

  const addBusinessService = (businessId: string, name: string, price: number, duration: number, desc: string) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          const newS = { id: `srv-${Date.now()}`, name, price, durationMinutes: duration, description: desc };
          return { ...b, services: [...b.services, newS] };
        }
        return b;
      })
    );
  };

  const removeBusinessService = (businessId: string, serviceId: string) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          return { ...b, services: b.services.filter((s) => s.id !== serviceId) };
        }
        return b;
      })
    );
  };

  const updateBusinessVerification = (businessId: string, status: VerificationStatus) => {
    if (currentUserRole === 'admin') pushToServer(`/api/admin/businesses/${businessId}/verification`, 'PUT', { status });
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              verificationStatus: status,
              verified: status === 'approved',
            }
          : b
      )
    );
  };

  const uploadBusinessDocument = (businessId: string, docName: string) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          const newDoc = {
            id: `doc-${Date.now()}`,
            type: 'tax_plate' as const,
            name: docName,
            uploadDate: getRelativeISODate(0),
            fileUrl: '#',
            status: 'in_review' as const,
          };
          return {
            ...b,
            verificationStatus: 'pending' as const,
            documents: [...b.documents, newDoc],
          };
        }
        return b;
      })
    );
  };

  const addBusinessStaff = (businessId: string, name: string, title: string, avatarUrl?: string) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          const newStaff: StaffMember = {
            id: `stf-${Date.now()}`,
            name,
            title,
            avatarUrl:
              avatarUrl ||
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
            rating: 5.0,
          };
          const staffList = b.staffList || [];
          return { ...b, staffList: [...staffList, newStaff] };
        }
        return b;
      })
    );
  };

  const removeBusinessStaff = (businessId: string, staffId: string) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id === businessId) {
          const staffList = (b.staffList || []).filter((s) => s.id !== staffId);
          return { ...b, staffList };
        }
        return b;
      })
    );
  };

  const addNewBusiness = (data: Partial<Business>): Business => {
    const newId = String(Date.now());
    const newB: Business = {
      id: newId,
      name: data.name || 'Yeni İşletmem',
      location: data.location || 'Çankaya, Ankara',
      address: data.address || 'Kavaklıdere, Ankara',
      phone: data.phone || '+90 (555) 123 45 67',
      workingHours: data.workingHours || '09:00 - 20:00',
      aboutText: data.aboutText || 'Müşteri odaklı premium hizmet deneyimi.',
      rating: 5.0,
      reviewCount: 1,
      priceRange: data.priceRange || '₺₺₺',
      categoryId: data.categoryId || 'hair',
      imageUrl: data.imageUrl || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop',
      aiSummary: 'Yeni açılan modern ve onaylı işletme.',
      verified: true,
      verificationStatus: 'approved',
      isOpenForBooking: true,
      documents: [],
      services: data.services || [
        { id: `srv-${Date.now()}`, name: 'Standart Hizmet', description: 'Temel uygulama', price: 500, durationMinutes: 45 },
      ],
      reviews: [],
      availableSlots: normalizeMockSlots(undefined),
      staffList: [
        {
          id: `stf-1`,
          name: user.name !== 'Misafir Kullanıcı' ? user.name : 'Baş Uzman',
          title: 'Baş Uzman / İşletmeci',
          avatarUrl:
            user.avatarUrl ||
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
          rating: 5.0,
        },
      ],
    };
    setBusinesses((prev) => [newB, ...prev]);
    setSelectedBusinessId(newId);
    return newB;
  };

  const addPaymentCard = (cardData: {
    cardHolder: string;
    cardNumber: string;
    expiryMonth: string;
    expiryYear: string;
    cardType?: 'mastercard' | 'visa' | 'troy' | 'amex';
    bankName?: string;
  }) => {
    const rawNumber = cardData.cardNumber.replace(/\s+/g, '');
    const lastFour = rawNumber.slice(-4) || '1234';
    const isFirst = paymentCards.length === 0;

    let brand: 'mastercard' | 'visa' | 'troy' | 'amex' = cardData.cardType || 'mastercard';
    if (rawNumber.startsWith('4')) brand = 'visa';
    else if (rawNumber.startsWith('5')) brand = 'mastercard';
    else if (rawNumber.startsWith('9')) brand = 'troy';
    else if (rawNumber.startsWith('3')) brand = 'amex';

    const newCard: PaymentCard = {
      id: `card-${Date.now()}`,
      cardHolder: cardData.cardHolder || user.name || 'Kart Sahibi',
      cardNumber: cardData.cardNumber,
      lastFourDigits: lastFour,
      expiryMonth: cardData.expiryMonth || '12',
      expiryYear: cardData.expiryYear || '28',
      cardType: brand,
      bankName: cardData.bankName || 'Banka Kartı',
      isDefault: isFirst,
    };

    setPaymentCards((prev) => [...prev, newCard]);
  };

  const removePaymentCard = (cardId: string) => {
    setPaymentCards((prev) => {
      const remaining = prev.filter((c) => c.id !== cardId);
      if (remaining.length > 0 && !remaining.some((c) => c.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
  };

  const setDefaultPaymentCard = (cardId: string) => {
    setPaymentCards((prev) =>
      prev.map((c) => ({
        ...c,
        isDefault: c.id === cardId,
      }))
    );
  };

  const resetDemoData = () => {
    removeStoredKey(STORAGE_KEY);
    setUser(initialUser);
    setBusinesses(buildInitialBusinesses());
    setAppointments(buildInitialAppointments());
    setNotifications(INITIAL_NOTIFICATIONS);
    setFavorites(['1', '4', '6']);
    setChatMessages(initialChatMessages);
    setGiftCards(initialGiftCards);
    setLoyaltyPoints(120);
    setReceipts(INITIAL_RECEIPTS);
    setPaymentCards(INITIAL_PAYMENT_CARDS);
    setUserInterests(initialUser.interests);
    setCurrentUserRole('customer');
    setSelectedBusinessId('1');
  };

  return (
    <BookingContext.Provider
      value={{
        user,
        backendOnline,
        appointmentsSyncing,
        aiEnabled,
        loginWithPassword,
        loginWithGoogleCredential,
        registerAccount,
        deleteAccount,
        businesses,
        appointments,
        notifications,
        inbox,
        inboxUnread,
        refreshInbox,
        markInboxSeen,
        favorites,
        chatMessages,
        receipts,
        giftCards,
        availableCoupons: initialCoupons,
        paymentCards,
        loyaltyPoints,
        userInterests,
        currentUserRole,
        activeBusiness,
        setActiveBusinessId,
        setUserInterests,
        setCurrentUserRole,
        toggleFavorite,
        sendChatMessage,
        addToCalendar,
        markNotificationRead,
        markAllNotificationsRead,
        spinLuckyWheel,
        sendGiftCard,
        validateCoupon,
        rescheduleAppointment,
        joinWaitlist,
        signInWithGoogle,
        signInWithEmail,
        logout,
        updateUserProfile,
        saveProfile,
        changePassword,
        updateBusinessProfile,
        updateBusinessLayoutConfig,
        addPaymentCard,
        removePaymentCard,
        setDefaultPaymentCard,
        bookAppointment,
        cancelAppointment,
        moveAppointment,
        createAppointment,
        completeAppointment,
        confirmAppointment,
        refreshAppointments: syncAppointmentsFromServer,
        addReviewAndTriggerAI,
        addBusinessService,
        removeBusinessService,
        addBusinessStaff,
        removeBusinessStaff,
        addNewBusiness,
        refreshBusinessState,
        saveBusiness,
        uploadBusinessPhoto,
        submitReview,
        updateBusinessVerification,
        uploadBusinessDocument,
        resetDemoData,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) throw new Error('useBooking must be used within BookingProvider');
  return context;
}
