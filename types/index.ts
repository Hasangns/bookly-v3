export type UserRole = 'customer' | 'business_owner' | 'admin';

export type PriceRange = string;

export type CategoryId =
  | 'all'
  | 'hair'
  | 'barber'
  | 'nail'
  | 'spa'
  | 'restaurant'
  | 'cafe'
  | 'car_wash'
  | 'auto_mechanic'
  | 'health'
  | 'sports'
  | 'tutoring'
  | 'makeup'
  | 'fitness'
  | 'workshop'
  | 'consulting'
  | 'pet'
  | 'wellness'
  | 'beauty';

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
}

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  interests: string[];
  loyaltyPoints?: number;
  isLoggedIn?: boolean;
  authProvider?: 'google' | 'email' | 'guest';
  linkedBusinessId?: string;
  unreadNotifications?: number;
  city?: string;
  district?: string;
  neighborhood?: string;
  phoneNumber?: string;
  birthDate?: string;
  bio?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  title: string;
  avatarUrl: string;
  rating: number;
}

export interface BeforeAfterItem {
  id: string;
  title: string;
  beforeImage: string;
  afterImage: string;
  description: string;
}

export interface PromoCoupon {
  code: string;
  discountPercent?: number;
  discountFlat?: number;
  minSpend?: number;
  description: string;
}

export interface PaymentCard {
  id: string;
  cardHolder: string;
  cardNumber: string;
  lastFourDigits: string;
  expiryMonth: string;
  expiryYear: string;
  cardType: 'mastercard' | 'visa' | 'troy' | 'amex';
  bankName: string;
  isDefault: boolean;
}

export interface GiftCard {
  id: string;
  senderName: string;
  recipientName: string;
  recipientEmail: string;
  amount: number;
  message: string;
  code: string;
  createdAt: string;
}

export interface BusinessService {
  id: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
}

export interface ReviewItem {
  id: string;
  userName: string;
  /** sample: siteyle gelen örnek yorum (gerçek müşteri yorumu değil) */
  source: 'google_maps' | 'bookly_internal' | 'sample';
  rating: number;
  date: string;
  comment: string;
  /** Sunucudaki yorumlarda: hangi randevu için yazıldığı */
  appointmentId?: string;
  serviceName?: string;
}

export interface AISummaryDetail {
  highlight: string;
  sentimentScore: number;
  qualityScore: number;
  priceTransparency: string;
  atmosphere: string;
  topStrengths: string[];
  reviewSourceCount: {
    googleMaps: number;
    booklyInternal: number;
  };
}

export interface BusinessDocument {
  id: string;
  type: 'tax_plate' | 'trade_registry' | 'identity' | 'other';
  name: string;
  uploadDate: string;
  fileUrl: string;
  status: 'approved' | 'rejected' | 'in_review' | 'verified';
}

export interface BusinessLayoutConfig {
  reviewBarPosition: 'top' | 'middle' | 'bottom';
  showAISentimentBadge: boolean;
  promoBannerText?: string;
  themeColor?: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
  district: string;
  distanceKm?: number;
}

export interface Business {
  id: string;
  name: string;
  location: string;
  address?: string;
  phone?: string;
  workingHours?: string;
  aboutText?: string;
  rating: number;
  reviewCount: number;
  priceRange: PriceRange;
  categoryId: string;
  imageUrl: string;
  /** İşletme sayfasındaki ek fotoğraflar */
  gallery?: string[];
  aiSummary: string;
  aiSummaryDetail?: AISummaryDetail;
  tags?: string[];
  verified: boolean;
  verificationStatus: VerificationStatus;
  documents: BusinessDocument[];
  services: BusinessService[];
  reviews: ReviewItem[];
  availableSlots: { [date: string]: string[] };
  isOpenForBooking?: boolean;
  layoutConfig?: BusinessLayoutConfig;
  coordinates?: Coordinates;
  staffList?: StaffMember[];
  beforeAfterGallery?: BeforeAfterItem[];
  happyHourSlots?: string[];
  amenities?: string[];
  /** İşletme sahibinin vitrin düzeni: bölüm sırası ve gizlenen bölümler */
  storefront?: { order: string[]; hidden: string[]; template?: string };
  /** Sayfanın üstünde görünen kısa duyuru */
  promoText?: string;
  /** Sahibin açtığı işletmelerde: sahibin kullanıcı numarası */
  ownerId?: string;
}

export interface Appointment {
  id: string;
  businessId: string;
  businessName: string;
  businessImage: string;
  serviceName: string;
  price: number;
  date: string;
  timeSlot: string;
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled';
  createdAt: string;
  paymentMethod?: 'credit_card' | 'apple_pay' | 'pay_at_door';
  depositAmount?: number;
  discountAmount?: number;
  couponCode?: string;
  staffMemberName?: string;
  personCount?: number;
  addedToCalendar?: boolean;
  /** Hizmet süresi (dakika); bu süre boyunca işletmenin takvimi dolu sayılır */
  durationMinutes?: number;
  /** Yalnızca işletme sahibi ve yöneticiye gelir */
  customerName?: string;
  customerPhone?: string;
}

export interface NotificationItem {
  id: string;
  recipient: 'customer' | 'business_owner' | 'admin';
  title: string;
  message: string;
  type: 'appointment_confirmed' | 'appointment_cancelled' | 'verification_update' | 'ai_alert';
  timestamp: string;
  read: boolean;
}

export interface ChatMessage {
  id: string;
  businessId: string;
  businessName: string;
  businessImage: string;
  sender: 'user' | 'business';
  text: string;
  timestamp: string;
}

export interface Receipt {
  id: string;
  appointmentId: string;
  businessName: string;
  serviceName: string;
  subtotal: number;
  vat: number;
  total: number;
  paymentMethod: string;
  transactionDate: string;
  authCode: string;
  discountApplied?: number;
}




