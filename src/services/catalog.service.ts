import { generateId, getMockDb, mutateMockDb, simulateLatency } from '@/services/mock-db';
import type {
  Brand,
  Category,
  Concentration,
  GenderProfile,
  MockDatabase,
  ProductWithRelations,
  Promotion,
  Review,
  VariantSizeMl,
  Vendor,
} from '@/types/domain';

export interface CatalogFilters {
  search?: string;
  categoryId?: string;
  brandId?: string;
  vendorId?: string;
  gender?: GenderProfile | 'ALL';
  concentration?: Concentration | 'ALL';
  sizeMl?: VariantSizeMl | 'ALL';
  minPriceUsd?: number;
  maxPriceUsd?: number;
  sortBy?: 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest';
  featuredOnly?: boolean;
}

export function hydrateProduct(db: MockDatabase, productId: string): ProductWithRelations | null {
  const product = db.products.find((p) => p.id === productId);
  if (!product) return null;
  const brand = db.brands.find((b) => b.id === product.brandId);
  const category = db.categories.find((c) => c.id === product.categoryId);
  const vendor = db.vendors.find((v) => v.id === product.vendorId);
  if (!brand || !category || !vendor) return null;

  const variants = db.variants
    .filter((v) => v.productId === product.id && v.isActive)
    .sort((a, b) => a.sizeMl - b.sizeMl);

  const prices = variants.map((v) => v.priceUsd);
  const minPriceUsd = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPriceUsd = prices.length > 0 ? Math.max(...prices) : 0;
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

  return {
    ...product,
    brand,
    category,
    vendor,
    variants,
    minPriceUsd,
    maxPriceUsd,
    totalStock,
  };
}

export const catalogService = {
  async listStorefrontProducts(filters: CatalogFilters = {}): Promise<ProductWithRelations[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      let list = db.products
        .filter((p) => {
          if (p.moderationStatus !== 'APPROVED' || !p.isPublished) return false;
          const vendor = db.vendors.find((v) => v.id === p.vendorId);
          return vendor?.status === 'ACTIVE' && !vendor.vacationMode;
        })
        .map((p) => hydrateProduct(db, p.id))
        .filter((p): p is ProductWithRelations => p !== null && p.variants.length > 0);

      if (filters.featuredOnly) {
        list = list.filter((p) => p.isFeatured);
      }

      if (filters.search && filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        list = list.filter((p) => {
          const notes = [...p.topNotes, ...p.heartNotes, ...p.baseNotes].join(' ').toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.nameKm.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            p.brand.name.toLowerCase().includes(q) ||
            p.vendor.shopName.toLowerCase().includes(q) ||
            p.category.name.toLowerCase().includes(q) ||
            notes.includes(q)
          );
        });
      }

      if (filters.categoryId && filters.categoryId !== 'ALL') {
        list = list.filter((p) => p.categoryId === filters.categoryId);
      }
      if (filters.brandId && filters.brandId !== 'ALL') {
        list = list.filter((p) => p.brandId === filters.brandId);
      }
      if (filters.vendorId && filters.vendorId !== 'ALL') {
        list = list.filter((p) => p.vendorId === filters.vendorId);
      }
      if (filters.gender && filters.gender !== 'ALL') {
        list = list.filter((p) => p.gender === filters.gender);
      }
      if (filters.concentration && filters.concentration !== 'ALL') {
        list = list.filter((p) => p.concentration === filters.concentration);
      }
      if (filters.sizeMl && filters.sizeMl !== 'ALL') {
        list = list.filter((p) => p.variants.some((v) => v.sizeMl === filters.sizeMl));
      }
      if (typeof filters.minPriceUsd === 'number' && filters.minPriceUsd > 0) {
        list = list.filter((p) => p.maxPriceUsd >= filters.minPriceUsd!);
      }
      if (typeof filters.maxPriceUsd === 'number' && filters.maxPriceUsd > 0) {
        list = list.filter((p) => p.minPriceUsd <= filters.maxPriceUsd!);
      }

      switch (filters.sortBy) {
        case 'price_asc':
          list.sort((a, b) => a.minPriceUsd - b.minPriceUsd);
          break;
        case 'price_desc':
          list.sort((a, b) => b.minPriceUsd - a.minPriceUsd);
          break;
        case 'rating':
          list.sort((a, b) => b.ratingAverage - a.ratingAverage);
          break;
        case 'newest':
          list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case 'featured':
        default:
          list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.ratingAverage - a.ratingAverage);
          break;
      }

      return list;
    }, 20);
  },

  async getProductBySlug(slug: string): Promise<ProductWithRelations | null> {
    return simulateLatency(() => {
      const db = getMockDb();
      const product = db.products.find((p) => p.slug === slug);
      if (!product) return null;
      const vendor = db.vendors.find((v) => v.id === product.vendorId);
      if (product.moderationStatus !== 'APPROVED' || !product.isPublished || vendor?.status !== 'ACTIVE') {
        return null;
      }
      return hydrateProduct(db, product.id);
    }, 20);
  },

  async getProductsByIds(ids: string[]): Promise<ProductWithRelations[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      return ids
        .map((id) => hydrateProduct(db, id))
        .filter((p): p is ProductWithRelations => p !== null);
    }, 15);
  },

  async listBrands(): Promise<Brand[]> {
    return simulateLatency(() => getMockDb().brands.filter((b) => b.isActive), 10);
  },

  async listCategories(): Promise<Category[]> {
    return simulateLatency(() => getMockDb().categories.filter((c) => c.isActive), 10);
  },

  async listActiveVendors(): Promise<Vendor[]> {
    return simulateLatency(() => getMockDb().vendors.filter((v) => v.status === 'ACTIVE'), 15);
  },

  async getVendorBySlug(slug: string): Promise<{ vendor: Vendor; products: ProductWithRelations[] } | null> {
    return simulateLatency(() => {
      const db = getMockDb();
      const vendor = db.vendors.find((v) => v.slug === slug && v.status === 'ACTIVE');
      if (!vendor) return null;
      const products = db.products
        .filter((p) => p.vendorId === vendor.id && p.moderationStatus === 'APPROVED' && p.isPublished)
        .map((p) => hydrateProduct(db, p.id))
        .filter((p): p is ProductWithRelations => p !== null);
      return { vendor, products };
    }, 20);
  },

  async listProductReviews(productId: string): Promise<Review[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      return db.reviews
        .filter((r) => r.productId === productId && r.status === 'PUBLISHED')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 15);
  },

  async submitReview(
    userId: string,
    productId: string,
    input: { rating: number; title: string; comment: string }
  ): Promise<Review> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        const product = db.products.find((p) => p.id === productId);
        if (!user || !product) throw new Error('NOT_FOUND');

        const verifiedPurchase = db.orders.some(
          (o) =>
            o.customerId === userId &&
            o.status === 'DELIVERED' &&
            o.items.some((item) => item.productId === productId)
        );

        const review: Review = {
          id: generateId('rev'),
          productId: product.id,
          productName: product.name,
          vendorId: product.vendorId,
          customerId: user.id,
          customerName: user.fullName,
          rating: Math.max(1, Math.min(5, Math.round(input.rating))),
          title: input.title.trim(),
          comment: input.comment.trim(),
          verifiedPurchase,
          status: 'PUBLISHED',
          createdAt: new Date().toISOString(),
        };
        db.reviews.unshift(review);

        const published = db.reviews.filter(
          (r) => r.productId === product.id && r.status === 'PUBLISHED'
        );
        product.reviewCount = published.length;
        product.ratingAverage = Number(
          (published.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, published.length)).toFixed(1)
        );

        return review;
      })
    );
  },

  async validatePromoCode(
    code: string,
    vendorSubtotals: Record<string, number>
  ): Promise<{ promotion: Promotion; discountUsd: number }> {
    return simulateLatency(() => {
      const db = getMockDb();
      const normalized = code.trim().toUpperCase();
      const promo = db.promotions.find((p) => p.code.toUpperCase() === normalized && p.isActive);
      if (!promo) {
        throw new Error('PROMO_NOT_FOUND');
      }
      const now = Date.now();
      if (now < new Date(promo.startsAt).getTime() || now > new Date(promo.endsAt).getTime()) {
        throw new Error('PROMO_EXPIRED');
      }
      if (promo.usageLimit && promo.usageCount >= promo.usageLimit) {
        throw new Error('PROMO_LIMIT_REACHED');
      }
      const eligibleSubtotal = vendorSubtotals[promo.vendorId] ?? 0;
      if (eligibleSubtotal <= 0) {
        throw new Error('PROMO_VENDOR_MISMATCH');
      }
      if (eligibleSubtotal < promo.minOrderUsd) {
        throw new Error(`PROMO_MIN_ORDER:${promo.minOrderUsd}`);
      }
      let discountUsd =
        promo.type === 'PERCENTAGE'
          ? (eligibleSubtotal * promo.value) / 100
          : Math.min(eligibleSubtotal, promo.value);
      if (promo.maxDiscountUsd) {
        discountUsd = Math.min(discountUsd, promo.maxDiscountUsd);
      }
      discountUsd = Number(discountUsd.toFixed(2));
      return { promotion: promo, discountUsd };
    }, 20);
  },

  async getPlatformSettings() {
    return simulateLatency(() => ({ ...getMockDb().settings }), 10);
  },
};
