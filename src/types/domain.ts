export type Locale = 'en' | 'km';
export type Currency = 'USD' | 'KHR';

export type UserRole = 'CUSTOMER' | 'ADMIN';
export type SellerApplicationStatus = 'NOT_APPLIED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type VendorStatus = 'ACTIVE' | 'SUSPENDED';

export type Concentration = 'EDP' | 'EDT' | 'EXTRAIT' | 'PARFUM' | 'COLOGNE';
export type GenderProfile = 'UNISEX' | 'FEMININE' | 'MASCULINE';
export type VariantSizeMl = 30 | 50 | 100;
export type ProductModerationStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'ABA_KHQR' | 'WING_PAY' | 'CARD_SIM' | 'CASH_ON_DELIVERY';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PromotionType = 'PERCENTAGE' | 'FIXED_USD';
export type ReviewModerationStatus = 'PUBLISHED' | 'FLAGGED' | 'HIDDEN';
export type SettlementStatus = 'PENDING' | 'PROCESSING' | 'PAID';

export type AuditActionType =
  | 'SELLER_APP_APPROVED'
  | 'SELLER_APP_REJECTED'
  | 'VENDOR_SUSPENDED'
  | 'VENDOR_REINSTATED'
  | 'PRODUCT_APPROVED'
  | 'PRODUCT_REJECTED'
  | 'COMMISSION_UPDATED'
  | 'SETTLEMENT_CREATED'
  | 'SETTLEMENT_PAID'
  | 'REVIEW_MODERATED'
  | 'CUSTOMER_STATUS_UPDATED'
  | 'BRAND_CATEGORY_UPDATED'
  | 'SETTINGS_UPDATED'
  | 'PAYMENT_UPDATED'
  | 'ORDER_UPDATED';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  province: string;
  district: string;
  streetAddress: string;
  notes?: string;
}

export interface User {
  id: string;
  email: string;
  /** Prototype-only credential comparison field. Never used in production. */
  password: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isProvisionedAdmin?: boolean;
  isActive: boolean;
  avatarInitials: string;
  avatarUrl?: string;
  defaultAddress?: ShippingAddress;
  preferredLocale: Locale;
  preferredCurrency: Currency;
  sellerStatus: SellerApplicationStatus;
  vendorId?: string;
  wishlistProductIds: string[];
  createdAt: string;
}

export interface Vendor {
  id: string;
  ownerUserId: string;
  slug: string;
  shopName: string;
  shopNameKm: string;
  tagline: string;
  taglineKm: string;
  description: string;
  descriptionKm: string;
  province: string;
  address: string;
  phone: string;
  email: string;
  bannerImage: string;
  status: VendorStatus;
  suspensionReason?: string;
  commissionRateOverride?: number;
  payoutBankName: string;
  payoutAccountName: string;
  payoutAccountNumber: string;
  lowStockThreshold: number;
  vacationMode: boolean;
  notifyNewOrders: boolean;
  notifyLowStock: boolean;
  notifyReviews: boolean;
  ratingAverage: number;
  ratingCount: number;
  verified: boolean;
  createdAt: string;
}

export interface SellerApplication {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail: string;
  shopName: string;
  shopSlug: string;
  businessRegistrationNo?: string;
  phone: string;
  province: string;
  address: string;
  description: string;
  tiktokUsername?: string;
  facebookUsername?: string;
  telegramUsername?: string;
  authenticityPledgeAccepted: boolean;
  status: Exclude<SellerApplicationStatus, 'NOT_APPLIED'>;
  rejectionReason?: string;
  reviewedByAdminId?: string;
  reviewedByAdminName?: string;
  reviewedAt?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  description: string;
  descriptionKm: string;
  isActive: boolean;
  featured: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameKm: string;
  description: string;
  descriptionKm: string;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sizeMl: VariantSizeMl;
  sku: string;
  priceUsd: number;
  compareAtPriceUsd?: number;
  stock: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  vendorId: string;
  brandId: string;
  categoryId: string;
  slug: string;
  name: string;
  nameKm: string;
  subtitle: string;
  subtitleKm: string;
  description: string;
  descriptionKm: string;
  concentration: Concentration;
  gender: GenderProfile;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  images: string[];
  moderationStatus: ProductModerationStatus;
  moderationNote?: string;
  isFeatured: boolean;
  isPublished: boolean;
  ratingAverage: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductWithRelations extends Product {
  brand: Brand;
  category: Category;
  vendor: Vendor;
  variants: ProductVariant[];
  minPriceUsd: number;
  maxPriceUsd: number;
  totalStock: number;
}

export interface InventoryLog {
  id: string;
  vendorId: string;
  productId: string;
  variantId: string;
  productName: string;
  sizeMl: VariantSizeMl;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdByUserId: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  brandName: string;
  sizeMl: VariantSizeMl;
  sku: string;
  image: string;
  unitPriceUsd: number;
  quantity: number;
  lineTotalUsd: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  vendorId: string;
  vendorName: string;
  items: OrderItem[];
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  shippingUsd: number;
  totalUsd: number;
  commissionRate: number;
  commissionUsd: number;
  vendorNetUsd: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  shippingAddress: ShippingAddress;
  settled: boolean;
  settlementId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  transactionRef: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  method: PaymentMethod;
  amountUsd: number;
  currencyDisplayed: Currency;
  status: PaymentStatus;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Promotion {
  id: string;
  vendorId: string;
  code: string;
  title: string;
  titleKm: string;
  type: PromotionType;
  value: number;
  minOrderUsd: number;
  maxDiscountUsd?: number;
  usageCount: number;
  usageLimit?: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  vendorId: string;
  customerId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  sellerReply?: string;
  sellerRepliedAt?: string;
  status: ReviewModerationStatus;
  flagReason?: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  batchCode: string;
  vendorId: string;
  vendorName: string;
  periodLabel: string;
  orderIds: string[];
  grossSalesUsd: number;
  commissionUsd: number;
  netPayoutUsd: number;
  status: SettlementStatus;
  payoutMethod: string;
  paidAt?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: AuditActionType;
  targetType: string;
  targetId: string;
  summary: string;
  details?: string;
  createdAt: string;
}

export interface PlatformSettings {
  marketplaceName: string;
  supportEmail: string;
  supportPhone: string;
  usdToKhrRate: number;
  defaultCommissionRate: number;
  defaultShippingUsd: number;
  freeShippingThresholdUsd: number;
  autoApproveProducts: boolean;
  maintenanceBannerEnabled: boolean;
  maintenanceBannerText: string;
  categoryCommissionOverrides: Record<string, number>;
}

export interface CartItem {
  productId: string;
  variantId: string;
  vendorId: string;
  quantity: number;
}

export interface MockDatabase {
  version: number;
  users: User[];
  vendors: Vendor[];
  sellerApplications: SellerApplication[];
  brands: Brand[];
  categories: Category[];
  products: Product[];
  variants: ProductVariant[];
  inventoryLogs: InventoryLog[];
  orders: Order[];
  payments: Payment[];
  promotions: Promotion[];
  reviews: Review[];
  settlements: Settlement[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
}

export const CAMBODIA_PROVINCES = [
  'Phnom Penh',
  'Siem Reap',
  'Preah Sihanouk',
  'Battambang',
  'Kampot',
  'Kandal',
  'Kep',
  'Kampong Cham',
  'Banteay Meanchey',
  'Takeo',
] as const;

export const VARIANT_SIZES: VariantSizeMl[] = [30, 50, 100];
