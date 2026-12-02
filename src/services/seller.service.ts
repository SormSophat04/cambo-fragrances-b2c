import { slugify } from '@/lib/format';
import { hydrateProduct } from '@/services/catalog.service';
import { generateId, getMockDb, mutateMockDb, simulateLatency } from '@/services/mock-db';
import type {
  Concentration,
  GenderProfile,
  InventoryLog,
  MockDatabase,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  ProductWithRelations,
  Promotion,
  PromotionType,
  Review,
  SellerApplication,
  SellerApplicationStatus,
  Settlement,
  VariantSizeMl,
  Vendor,
} from '@/types/domain';

export interface SellerAccessState {
  canAccessDashboard: boolean;
  sellerStatus: SellerApplicationStatus;
  vendorStatus?: 'ACTIVE' | 'SUSPENDED';
  suspensionReason?: string;
  vendor?: Vendor;
  application?: SellerApplication;
  reasonCode: 'OK' | 'UNAUTHENTICATED' | 'NOT_APPLIED' | 'PENDING' | 'REJECTED' | 'SUSPENDED';
}

export interface SubmitSellerApplicationInput {
  shopName: string;
  businessRegistrationNo?: string;
  phone: string;
  province: string;
  address: string;
  description: string;
  tiktokUsername?: string;
  facebookUsername?: string;
  telegramUsername?: string;
  authenticityPledgeAccepted: boolean;
}

export interface UpsertProductInput {
  id?: string;
  brandId: string;
  categoryId: string;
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
  isPublished: boolean;
  variants: Array<{
    id?: string;
    sizeMl: VariantSizeMl;
    sku: string;
    priceUsd: number;
    compareAtPriceUsd?: number;
    stock: number;
    isActive: boolean;
  }>;
}

export interface UpsertPromotionInput {
  id?: string;
  code: string;
  title: string;
  titleKm: string;
  type: PromotionType;
  value: number;
  minOrderUsd: number;
  maxDiscountUsd?: number;
  usageLimit?: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

export type AnalyticsTimeframe = '7d' | '30d' | '90d' | 'all';

function assertActiveSeller(db: MockDatabase, actorUserId: string): { userId: string; vendor: Vendor } {
  const user = db.users.find((u) => u.id === actorUserId);
  if (!user) throw new Error('UNAUTHENTICATED');
  if (user.sellerStatus !== 'APPROVED' || !user.vendorId) {
    throw new Error('SELLER_NOT_APPROVED');
  }
  const vendor = db.vendors.find((v) => v.id === user.vendorId && v.ownerUserId === user.id);
  if (!vendor) throw new Error('VENDOR_NOT_FOUND');
  if (vendor.status === 'SUSPENDED') {
    throw new Error('SELLER_SUSPENDED');
  }
  return { userId: user.id, vendor };
}

function getCutoffTimestamp(timeframe: AnalyticsTimeframe): number {
  const now = Date.now();
  if (timeframe === '7d') return now - 7 * 86400 * 1000;
  if (timeframe === '30d') return now - 30 * 86400 * 1000;
  if (timeframe === '90d') return now - 90 * 86400 * 1000;
  return 0;
}

export const sellerService = {
  async getSellerAccessState(userId: string | null): Promise<SellerAccessState> {
    return simulateLatency(() => {
      if (!userId) {
        return {
          canAccessDashboard: false,
          sellerStatus: 'NOT_APPLIED',
          reasonCode: 'UNAUTHENTICATED',
        };
      }
      const db = getMockDb();
      const user = db.users.find((u) => u.id === userId);
      if (!user) {
        return {
          canAccessDashboard: false,
          sellerStatus: 'NOT_APPLIED',
          reasonCode: 'UNAUTHENTICATED',
        };
      }
      const application = db.sellerApplications
        .filter((a) => a.userId === user.id)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
      const vendor = user.vendorId
        ? db.vendors.find((v) => v.id === user.vendorId && v.ownerUserId === user.id)
        : undefined;

      if (vendor?.status === 'SUSPENDED') {
        return {
          canAccessDashboard: false,
          sellerStatus: user.sellerStatus,
          vendorStatus: 'SUSPENDED',
          suspensionReason: vendor.suspensionReason,
          vendor,
          application,
          reasonCode: 'SUSPENDED',
        };
      }

      if (user.sellerStatus === 'APPROVED' && vendor?.status === 'ACTIVE') {
        return {
          canAccessDashboard: true,
          sellerStatus: 'APPROVED',
          vendorStatus: 'ACTIVE',
          vendor,
          application,
          reasonCode: 'OK',
        };
      }

      return {
        canAccessDashboard: false,
        sellerStatus: user.sellerStatus,
        vendorStatus: vendor?.status,
        vendor,
        application,
        reasonCode: user.sellerStatus === 'PENDING'
          ? 'PENDING'
          : user.sellerStatus === 'REJECTED'
            ? 'REJECTED'
            : 'NOT_APPLIED',
      };
    }, 15);
  },

  async submitSellerApplication(
    userId: string,
    input: SubmitSellerApplicationInput
  ): Promise<SellerApplication> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw new Error('UNAUTHENTICATED');
        if (user.role === 'ADMIN') throw new Error('ADMIN_CANNOT_APPLY');
        if (user.sellerStatus === 'PENDING') throw new Error('APPLICATION_ALREADY_PENDING');
        if (user.sellerStatus === 'APPROVED') throw new Error('ALREADY_APPROVED_SELLER');
        if (!input.authenticityPledgeAccepted) throw new Error('PLEDGE_REQUIRED');

        const nowIso = new Date().toISOString();
        const existingApp = db.sellerApplications.find((a) => a.userId === user.id);

        if (existingApp && existingApp.status === 'REJECTED') {
          existingApp.shopName = input.shopName.trim();
          existingApp.shopSlug = slugify(input.shopName);
          existingApp.businessRegistrationNo = input.businessRegistrationNo?.trim() || undefined;
          existingApp.phone = input.phone.trim();
          existingApp.province = input.province;
          existingApp.address = input.address.trim();
          existingApp.description = input.description.trim();
          existingApp.tiktokUsername = input.tiktokUsername?.trim() || undefined;
          existingApp.facebookUsername = input.facebookUsername?.trim() || undefined;
          existingApp.telegramUsername = input.telegramUsername?.trim() || undefined;
          existingApp.authenticityPledgeAccepted = true;
          existingApp.status = 'PENDING';
          existingApp.rejectionReason = undefined;
          existingApp.reviewedAt = undefined;
          existingApp.reviewedByAdminId = undefined;
          existingApp.reviewedByAdminName = undefined;
          existingApp.updatedAt = nowIso;
          user.sellerStatus = 'PENDING';
          return { ...existingApp };
        }

        const app: SellerApplication = {
          id: generateId('app'),
          userId: user.id,
          applicantName: user.fullName,
          applicantEmail: user.email,
          shopName: input.shopName.trim(),
          shopSlug: slugify(input.shopName),
          businessRegistrationNo: input.businessRegistrationNo?.trim() || undefined,
          phone: input.phone.trim(),
          province: input.province,
          address: input.address.trim(),
          description: input.description.trim(),
          tiktokUsername: input.tiktokUsername?.trim() || undefined,
          facebookUsername: input.facebookUsername?.trim() || undefined,
          telegramUsername: input.telegramUsername?.trim() || undefined,
          authenticityPledgeAccepted: true,
          status: 'PENDING',
          submittedAt: nowIso,
          updatedAt: nowIso,
        };
        db.sellerApplications.unshift(app);
        user.sellerStatus = 'PENDING';
        return { ...app };
      })
    );
  },

  async getOverview(userId: string) {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);

      const vendorProducts = db.products.filter((p) => p.vendorId === vendor.id);
      const vendorProductIds = new Set(vendorProducts.map((p) => p.id));
      const vendorVariants = db.variants.filter((v) => vendorProductIds.has(v.productId));
      const vendorOrders = db.orders
        .filter((o) => o.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const validOrders = vendorOrders.filter((o) => o.status !== 'CANCELLED');
      const grossRevenueUsd = Number(validOrders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
      const netEarningsUsd = Number(validOrders.reduce((s, o) => s + o.vendorNetUsd, 0).toFixed(2));
      const unsettledBalanceUsd = Number(
        validOrders
          .filter((o) => o.status === 'DELIVERED' && !o.settled)
          .reduce((s, o) => s + o.vendorNetUsd, 0)
          .toFixed(2)
      );
      const lowStockVariants = vendorVariants.filter((v) => v.stock <= vendor.lowStockThreshold);

      return {
        vendor,
        metrics: {
          grossRevenueUsd,
          netEarningsUsd,
          totalOrders: vendorOrders.length,
          activeProducts: vendorProducts.filter((p) => p.moderationStatus === 'APPROVED').length,
          pendingProducts: vendorProducts.filter((p) => p.moderationStatus === 'PENDING_REVIEW').length,
          lowStockCount: lowStockVariants.length,
          unsettledBalanceUsd,
          ratingAverage: vendor.ratingAverage,
          ratingCount: vendor.ratingCount,
        },
        recentOrders: vendorOrders.slice(0, 6),
        lowStockItems: lowStockVariants.slice(0, 6).map((v) => ({
          variant: v,
          product: vendorProducts.find((p) => p.id === v.productId)!,
        })),
      };
    }, 20);
  },

  async updateShopProfile(
    userId: string,
    input: {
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
    }
  ): Promise<Vendor> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        vendor.shopName = input.shopName.trim();
        vendor.shopNameKm = input.shopNameKm.trim();
        vendor.tagline = input.tagline.trim();
        vendor.taglineKm = input.taglineKm.trim();
        vendor.description = input.description.trim();
        vendor.descriptionKm = input.descriptionKm.trim();
        vendor.province = input.province;
        vendor.address = input.address.trim();
        vendor.phone = input.phone.trim();
        vendor.email = input.email.trim();
        vendor.bannerImage = input.bannerImage;
        return { ...vendor };
      })
    );
  },

  async updateSettings(
    userId: string,
    input: {
      payoutBankName: string;
      payoutAccountName: string;
      payoutAccountNumber: string;
      lowStockThreshold: number;
      vacationMode: boolean;
      notifyNewOrders: boolean;
      notifyLowStock: boolean;
      notifyReviews: boolean;
    }
  ): Promise<Vendor> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        vendor.payoutBankName = input.payoutBankName.trim();
        vendor.payoutAccountName = input.payoutAccountName.trim();
        vendor.payoutAccountNumber = input.payoutAccountNumber.trim();
        vendor.lowStockThreshold = Math.max(1, Math.round(input.lowStockThreshold));
        vendor.vacationMode = input.vacationMode;
        vendor.notifyNewOrders = input.notifyNewOrders;
        vendor.notifyLowStock = input.notifyLowStock;
        vendor.notifyReviews = input.notifyReviews;
        return { ...vendor };
      })
    );
  },

  async listProducts(userId: string): Promise<ProductWithRelations[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      return db.products
        .filter((p) => p.vendorId === vendor.id)
        .map((p) => hydrateProduct(db, p.id))
        .filter((p): p is ProductWithRelations => p !== null)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }, 20);
  },

  async upsertProduct(userId: string, input: UpsertProductInput): Promise<Product> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const nowIso = new Date().toISOString();

        if (input.id) {
          // Strict vendor isolation: cannot modify another vendor's product
          const product = db.products.find((p) => p.id === input.id && p.vendorId === vendor.id);
          if (!product) throw new Error('PRODUCT_NOT_FOUND_OR_FORBIDDEN');

          product.brandId = input.brandId;
          product.categoryId = input.categoryId;
          product.name = input.name.trim();
          product.nameKm = input.nameKm.trim() || input.name.trim();
          product.subtitle = input.subtitle.trim();
          product.subtitleKm = input.subtitleKm.trim() || input.subtitle.trim();
          product.description = input.description.trim();
          product.descriptionKm = input.descriptionKm.trim() || input.description.trim();
          product.concentration = input.concentration;
          product.gender = input.gender;
          product.topNotes = input.topNotes;
          product.heartNotes = input.heartNotes;
          product.baseNotes = input.baseNotes;
          product.images = input.images.length > 0 ? input.images : ['/images/perfumes/lv-ombre-nomade-front.jpg'];
          product.isPublished = input.isPublished;
          product.updatedAt = nowIso;

          // Sync variants (30ml, 50ml, 100ml)
          for (const vInput of input.variants) {
            const existing = db.variants.find(
              (v) => v.productId === product.id && (v.id === vInput.id || v.sizeMl === vInput.sizeMl)
            );
            if (existing) {
              existing.sku = vInput.sku.trim();
              existing.priceUsd = Number(vInput.priceUsd);
              existing.compareAtPriceUsd = vInput.compareAtPriceUsd || undefined;
              existing.stock = Math.max(0, Math.round(vInput.stock));
              existing.isActive = vInput.isActive;
            } else {
              db.variants.push({
                id: generateId('var'),
                productId: product.id,
                sizeMl: vInput.sizeMl,
                sku: vInput.sku.trim(),
                priceUsd: Number(vInput.priceUsd),
                compareAtPriceUsd: vInput.compareAtPriceUsd || undefined,
                stock: Math.max(0, Math.round(vInput.stock)),
                isActive: vInput.isActive,
              });
            }
          }
          return { ...product };
        }

        const baseSlug = slugify(input.name);
        const uniqueSlug = db.products.some((p) => p.slug === baseSlug)
          ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
          : baseSlug;

        const productId = generateId('prod');
        const newProduct: Product = {
          id: productId,
          vendorId: vendor.id,
          brandId: input.brandId,
          categoryId: input.categoryId,
          slug: uniqueSlug,
          name: input.name.trim(),
          nameKm: input.nameKm.trim() || input.name.trim(),
          subtitle: input.subtitle.trim(),
          subtitleKm: input.subtitleKm.trim() || input.subtitle.trim(),
          description: input.description.trim(),
          descriptionKm: input.descriptionKm.trim() || input.description.trim(),
          concentration: input.concentration,
          gender: input.gender,
          topNotes: input.topNotes,
          heartNotes: input.heartNotes,
          baseNotes: input.baseNotes,
          images: input.images.length > 0 ? input.images : ['/images/perfumes/lv-ombre-nomade-front.jpg'],
          moderationStatus: db.settings.autoApproveProducts ? 'APPROVED' : 'PENDING_REVIEW',
          isFeatured: false,
          isPublished: input.isPublished,
          ratingAverage: 0,
          reviewCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.products.unshift(newProduct);

        for (const vInput of input.variants) {
          db.variants.push({
            id: generateId('var'),
            productId,
            sizeMl: vInput.sizeMl,
            sku: vInput.sku.trim() || `${slugify(input.name).slice(0, 6).toUpperCase()}-${vInput.sizeMl}`,
            priceUsd: Number(vInput.priceUsd),
            compareAtPriceUsd: vInput.compareAtPriceUsd || undefined,
            stock: Math.max(0, Math.round(vInput.stock)),
            isActive: vInput.isActive,
          });
        }
        return { ...newProduct };
      })
    );
  },

  async deleteProduct(userId: string, productId: string): Promise<void> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const product = db.products.find((p) => p.id === productId && p.vendorId === vendor.id);
        if (!product) throw new Error('PRODUCT_NOT_FOUND_OR_FORBIDDEN');
        db.products = db.products.filter((p) => p.id !== productId);
        db.variants = db.variants.filter((v) => v.productId !== productId);
      })
    );
  },

  async listInventory(userId: string): Promise<{
    rows: Array<{ variant: ProductVariant; product: Product; lowStock: boolean }>;
    logs: InventoryLog[];
    lowStockThreshold: number;
  }> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      const products = db.products.filter((p) => p.vendorId === vendor.id);
      const productMap = new Map(products.map((p) => [p.id, p]));
      const rows = db.variants
        .filter((v) => productMap.has(v.productId))
        .map((variant) => ({
          variant,
          product: productMap.get(variant.productId)!,
          lowStock: variant.stock <= vendor.lowStockThreshold,
        }))
        .sort((a, b) => a.variant.stock - b.variant.stock);

      const logs = db.inventoryLogs
        .filter((l) => l.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return { rows, logs, lowStockThreshold: vendor.lowStockThreshold };
    }, 20);
  },

  async adjustStock(
    userId: string,
    variantId: string,
    delta: number,
    reason: string
  ): Promise<ProductVariant> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const variant = db.variants.find((v) => v.id === variantId);
        if (!variant) throw new Error('VARIANT_NOT_FOUND');
        const product = db.products.find((p) => p.id === variant.productId && p.vendorId === vendor.id);
        if (!product) throw new Error('FORBIDDEN_CROSS_VENDOR_ACCESS');

        const previousStock = variant.stock;
        const nextStock = Math.max(0, previousStock + Math.round(delta));
        const actualDelta = nextStock - previousStock;
        variant.stock = nextStock;

        db.inventoryLogs.unshift({
          id: generateId('inv'),
          vendorId: vendor.id,
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          sizeMl: variant.sizeMl,
          delta: actualDelta,
          previousStock,
          newStock: nextStock,
          reason: reason.trim() || 'Manual stock adjustment',
          createdByUserId: userId,
          createdAt: new Date().toISOString(),
        });

        return { ...variant };
      })
    );
  },

  async listOrders(userId: string): Promise<Order[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      return db.orders
        .filter((o) => o.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 20);
  },

  async updateOrderStatus(userId: string, orderId: string, nextStatus: OrderStatus): Promise<Order> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const order = db.orders.find((o) => o.id === orderId && o.vendorId === vendor.id);
        if (!order) throw new Error('ORDER_NOT_FOUND_OR_FORBIDDEN');
        order.status = nextStatus;
        order.updatedAt = new Date().toISOString();
        if (nextStatus === 'DELIVERED' && order.paymentMethod === 'CASH_ON_DELIVERY') {
          order.paymentStatus = 'PAID';
          const payment = db.payments.find((p) => p.orderId === order.id);
          if (payment) {
            payment.status = 'PAID';
            payment.updatedAt = order.updatedAt;
          }
        }
        return { ...order };
      })
    );
  },

  async listPromotions(userId: string): Promise<Promotion[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      return db.promotions
        .filter((p) => p.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 20);
  },

  async upsertPromotion(userId: string, input: UpsertPromotionInput): Promise<Promotion> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const code = input.code.trim().toUpperCase();

        if (input.id) {
          const promo = db.promotions.find((p) => p.id === input.id && p.vendorId === vendor.id);
          if (!promo) throw new Error('PROMO_NOT_FOUND_OR_FORBIDDEN');
          promo.code = code;
          promo.title = input.title.trim();
          promo.titleKm = input.titleKm.trim() || input.title.trim();
          promo.type = input.type;
          promo.value = Number(input.value);
          promo.minOrderUsd = Number(input.minOrderUsd);
          promo.maxDiscountUsd = input.maxDiscountUsd || undefined;
          promo.usageLimit = input.usageLimit || undefined;
          promo.startsAt = input.startsAt;
          promo.endsAt = input.endsAt;
          promo.isActive = input.isActive;
          return { ...promo };
        }

        if (db.promotions.some((p) => p.code.toUpperCase() === code)) {
          throw new Error('PROMO_CODE_TAKEN');
        }

        const promo: Promotion = {
          id: generateId('promo'),
          vendorId: vendor.id,
          code,
          title: input.title.trim(),
          titleKm: input.titleKm.trim() || input.title.trim(),
          type: input.type,
          value: Number(input.value),
          minOrderUsd: Number(input.minOrderUsd),
          maxDiscountUsd: input.maxDiscountUsd || undefined,
          usageCount: 0,
          usageLimit: input.usageLimit || undefined,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          isActive: input.isActive,
          createdAt: new Date().toISOString(),
        };
        db.promotions.unshift(promo);
        return { ...promo };
      })
    );
  },

  async deletePromotion(userId: string, promoId: string): Promise<void> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const promo = db.promotions.find((p) => p.id === promoId && p.vendorId === vendor.id);
        if (!promo) throw new Error('PROMO_NOT_FOUND_OR_FORBIDDEN');
        db.promotions = db.promotions.filter((p) => p.id !== promoId);
      })
    );
  },

  async listReviews(userId: string): Promise<Review[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      return db.reviews
        .filter((r) => r.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 20);
  },

  async replyToReview(userId: string, reviewId: string, reply: string): Promise<Review> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const { vendor } = assertActiveSeller(db, userId);
        const review = db.reviews.find((r) => r.id === reviewId && r.vendorId === vendor.id);
        if (!review) throw new Error('REVIEW_NOT_FOUND_OR_FORBIDDEN');
        review.sellerReply = reply.trim();
        review.sellerRepliedAt = new Date().toISOString();
        return { ...review };
      })
    );
  },

  async getAnalytics(userId: string, timeframe: AnalyticsTimeframe = '90d', categoryId = 'ALL') {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      const cutoff = getCutoffTimestamp(timeframe);
      const productById = new Map(db.products.map((p) => [p.id, p]));

      const orders = db.orders.filter((o) => {
        if (o.vendorId !== vendor.id || o.status === 'CANCELLED') return false;
        if (new Date(o.createdAt).getTime() < cutoff) return false;
        if (categoryId !== 'ALL') {
          return o.items.some((item) => productById.get(item.productId)?.categoryId === categoryId);
        }
        return true;
      });

      // Group revenue by date
      const dateBuckets = new Map<string, { date: string; grossUsd: number; netUsd: number; orders: number }>();
      const productTotals = new Map<string, { name: string; revenueUsd: number; units: number }>();
      const sizeTotals = new Map<VariantSizeMl, { size: string; units: number; revenueUsd: number }>([
        [30, { size: '30ml', units: 0, revenueUsd: 0 }],
        [50, { size: '50ml', units: 0, revenueUsd: 0 }],
        [100, { size: '100ml', units: 0, revenueUsd: 0 }],
      ]);

      for (const order of orders) {
        const key = order.createdAt.slice(0, 10);
        const bucket = dateBuckets.get(key) ?? { date: key, grossUsd: 0, netUsd: 0, orders: 0 };
        bucket.grossUsd = Number((bucket.grossUsd + order.totalUsd).toFixed(2));
        bucket.netUsd = Number((bucket.netUsd + order.vendorNetUsd).toFixed(2));
        bucket.orders += 1;
        dateBuckets.set(key, bucket);

        for (const item of order.items) {
          if (categoryId !== 'ALL' && productById.get(item.productId)?.categoryId !== categoryId) {
            continue;
          }
          const pt = productTotals.get(item.productId) ?? {
            name: item.productName,
            revenueUsd: 0,
            units: 0,
          };
          pt.revenueUsd = Number((pt.revenueUsd + item.lineTotalUsd).toFixed(2));
          pt.units += item.quantity;
          productTotals.set(item.productId, pt);

          const st = sizeTotals.get(item.sizeMl);
          if (st) {
            st.units += item.quantity;
            st.revenueUsd = Number((st.revenueUsd + item.lineTotalUsd).toFixed(2));
          }
        }
      }

      const revenueSeries = Array.from(dateBuckets.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      const topProducts = Array.from(productTotals.values()).sort(
        (a, b) => b.revenueUsd - a.revenueUsd
      );
      const sizeDistribution = Array.from(sizeTotals.values());

      const totalGrossUsd = Number(orders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
      const totalCommissionUsd = Number(orders.reduce((s, o) => s + o.commissionUsd, 0).toFixed(2));
      const totalNetUsd = Number(orders.reduce((s, o) => s + o.vendorNetUsd, 0).toFixed(2));
      const avgOrderValueUsd =
        orders.length > 0 ? Number((totalGrossUsd / orders.length).toFixed(2)) : 0;

      return {
        summary: {
          totalGrossUsd,
          totalCommissionUsd,
          totalNetUsd,
          orderCount: orders.length,
          avgOrderValueUsd,
        },
        revenueSeries,
        topProducts,
        sizeDistribution,
      };
    }, 20);
  },

  async listSettlements(userId: string): Promise<{
    settlements: Settlement[];
    unsettledOrders: Order[];
    commissionRate: number;
  }> {
    return simulateLatency(() => {
      const db = getMockDb();
      const { vendor } = assertActiveSeller(db, userId);
      const settlements = db.settlements
        .filter((s) => s.vendorId === vendor.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const unsettledOrders = db.orders.filter(
        (o) => o.vendorId === vendor.id && o.status === 'DELIVERED' && !o.settled
      );
      const commissionRate = vendor.commissionRateOverride ?? db.settings.defaultCommissionRate;
      return { settlements, unsettledOrders, commissionRate };
    }, 20);
  },
};
