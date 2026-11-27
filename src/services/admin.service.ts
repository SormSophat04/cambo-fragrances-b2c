import { slugify } from '@/lib/format';
import { hydrateProduct } from '@/services/catalog.service';
import {
  appendAuditLog,
  generateId,
  getMockDb,
  mutateMockDb,
  resetMockDb,
  simulateLatency,
} from '@/services/mock-db';
import type { AnalyticsTimeframe } from '@/services/seller.service';
import type {
  AuditLog,
  Brand,
  Category,
  MockDatabase,
  Order,
  OrderStatus,
  Payment,
  PaymentStatus,
  PlatformSettings,
  ProductModerationStatus,
  ProductWithRelations,
  Review,
  ReviewModerationStatus,
  SellerApplication,
  Settlement,
  User,
  Vendor,
} from '@/types/domain';

function assertProvisionedAdmin(db: MockDatabase, actorUserId: string): User {
  const admin = db.users.find((u) => u.id === actorUserId);
  if (!admin || admin.role !== 'ADMIN' || !admin.isProvisionedAdmin) {
    throw new Error('ADMIN_ACCESS_REQUIRED');
  }
  return admin;
}

function getCutoffTimestamp(timeframe: AnalyticsTimeframe): number {
  const now = Date.now();
  if (timeframe === '7d') return now - 7 * 86400 * 1000;
  if (timeframe === '30d') return now - 30 * 86400 * 1000;
  if (timeframe === '90d') return now - 90 * 86400 * 1000;
  return 0;
}

export const adminService = {
  async getMarketplaceOverview(adminId: string) {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);

      const validOrders = db.orders.filter((o) => o.status !== 'CANCELLED');
      const gmvUsd = Number(validOrders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
      const commissionUsd = Number(validOrders.reduce((s, o) => s + o.commissionUsd, 0).toFixed(2));
      const activeVendors = db.vendors.filter((v) => v.status === 'ACTIVE').length;
      const suspendedVendors = db.vendors.filter((v) => v.status === 'SUSPENDED').length;
      const pendingApplications = db.sellerApplications.filter((a) => a.status === 'PENDING').length;
      const pendingProducts = db.products.filter((p) => p.moderationStatus === 'PENDING_REVIEW').length;
      const flaggedReviews = db.reviews.filter((r) => r.status === 'FLAGGED').length;
      const totalCustomers = db.users.filter((u) => u.role === 'CUSTOMER').length;

      return {
        metrics: {
          gmvUsd,
          commissionUsd,
          totalOrders: db.orders.length,
          activeVendors,
          suspendedVendors,
          pendingApplications,
          pendingProducts,
          flaggedReviews,
          totalCustomers,
        },
        recentAuditLogs: db.auditLogs.slice(0, 6),
        recentOrders: db.orders.slice(0, 6),
      };
    }, 20);
  },

  async listSellerApplications(adminId: string): Promise<SellerApplication[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return [...db.sellerApplications].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    }, 20);
  },

  async approveSellerApplication(adminId: string, applicationId: string): Promise<SellerApplication> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const app = db.sellerApplications.find((a) => a.id === applicationId);
        if (!app) throw new Error('APPLICATION_NOT_FOUND');
        if (app.status !== 'PENDING') throw new Error('APPLICATION_NOT_PENDING');

        const applicant = db.users.find((u) => u.id === app.userId);
        if (!applicant) throw new Error('APPLICANT_NOT_FOUND');

        const nowIso = new Date().toISOString();
        app.status = 'APPROVED';
        app.rejectionReason = undefined;
        app.reviewedByAdminId = admin.id;
        app.reviewedByAdminName = admin.fullName;
        app.reviewedAt = nowIso;
        app.updatedAt = nowIso;

        applicant.sellerStatus = 'APPROVED';

        let vendor = db.vendors.find((v) => v.ownerUserId === applicant.id);
        if (!vendor) {
          const baseSlug = app.shopSlug || slugify(app.shopName);
          const uniqueSlug = db.vendors.some((v) => v.slug === baseSlug)
            ? `${baseSlug}-${Date.now().toString(36).slice(-3)}`
            : baseSlug;

          vendor = {
            id: generateId('vendor'),
            ownerUserId: applicant.id,
            slug: uniqueSlug,
            shopName: app.shopName,
            shopNameKm: app.shopName,
            tagline: 'Verified Scentora Fragrance Boutique',
            taglineKm: 'ហាងទឹកអប់ដៃគូផ្លូវការ Scentora',
            description: app.description,
            descriptionKm: app.description,
            province: app.province,
            address: app.address,
            phone: app.phone,
            email: applicant.email,
            bannerImage: '/images/banners/hero.jpg',
            status: 'ACTIVE',
            payoutBankName: 'ABA Bank Cambodia',
            payoutAccountName: app.shopName.toUpperCase(),
            payoutAccountNumber: 'Pending bank setup',
            lowStockThreshold: 5,
            vacationMode: false,
            notifyNewOrders: true,
            notifyLowStock: true,
            notifyReviews: true,
            ratingAverage: 5.0,
            ratingCount: 0,
            verified: true,
            createdAt: nowIso,
          };
          db.vendors.unshift(vendor);
        } else {
          vendor.status = 'ACTIVE';
          vendor.suspensionReason = undefined;
          vendor.verified = true;
        }
        applicant.vendorId = vendor.id;

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'SELLER_APP_APPROVED',
          targetType: 'SellerApplication',
          targetId: app.id,
          summary: `Approved seller application for ${app.shopName}`,
          details: `Provisioned vendor ${vendor.id} for ${applicant.email}`,
        });

        return { ...app };
      })
    );
  },

  async rejectSellerApplication(
    adminId: string,
    applicationId: string,
    reason: string
  ): Promise<SellerApplication> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        if (!reason.trim()) throw new Error('REJECTION_REASON_REQUIRED');
        const app = db.sellerApplications.find((a) => a.id === applicationId);
        if (!app) throw new Error('APPLICATION_NOT_FOUND');
        if (app.status !== 'PENDING') throw new Error('APPLICATION_NOT_PENDING');

        const applicant = db.users.find((u) => u.id === app.userId);
        const nowIso = new Date().toISOString();

        app.status = 'REJECTED';
        app.rejectionReason = reason.trim();
        app.reviewedByAdminId = admin.id;
        app.reviewedByAdminName = admin.fullName;
        app.reviewedAt = nowIso;
        app.updatedAt = nowIso;

        if (applicant) {
          applicant.sellerStatus = 'REJECTED';
        }

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'SELLER_APP_REJECTED',
          targetType: 'SellerApplication',
          targetId: app.id,
          summary: `Rejected seller application for ${app.shopName}`,
          details: reason.trim(),
        });

        return { ...app };
      })
    );
  },

  async listVendors(adminId: string) {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return db.vendors.map((vendor) => {
        const owner = db.users.find((u) => u.id === vendor.ownerUserId);
        const productCount = db.products.filter((p) => p.vendorId === vendor.id).length;
        const orders = db.orders.filter((o) => o.vendorId === vendor.id && o.status !== 'CANCELLED');
        const gmvUsd = Number(orders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
        return {
          vendor,
          ownerName: owner?.fullName ?? 'Unknown',
          ownerEmail: owner?.email ?? '',
          productCount,
          orderCount: orders.length,
          gmvUsd,
        };
      });
    }, 20);
  },

  async suspendVendor(adminId: string, vendorId: string, reason: string): Promise<Vendor> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        if (!reason.trim()) throw new Error('SUSPENSION_REASON_REQUIRED');
        const vendor = db.vendors.find((v) => v.id === vendorId);
        if (!vendor) throw new Error('VENDOR_NOT_FOUND');

        vendor.status = 'SUSPENDED';
        vendor.suspensionReason = reason.trim();

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'VENDOR_SUSPENDED',
          targetType: 'Vendor',
          targetId: vendor.id,
          summary: `Suspended boutique ${vendor.shopName}`,
          details: reason.trim(),
        });
        return { ...vendor };
      })
    );
  },

  async reinstateVendor(adminId: string, vendorId: string): Promise<Vendor> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const vendor = db.vendors.find((v) => v.id === vendorId);
        if (!vendor) throw new Error('VENDOR_NOT_FOUND');

        vendor.status = 'ACTIVE';
        vendor.suspensionReason = undefined;
        vendor.verified = true;

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'VENDOR_REINSTATED',
          targetType: 'Vendor',
          targetId: vendor.id,
          summary: `Reinstated boutique ${vendor.shopName}`,
        });
        return { ...vendor };
      })
    );
  },

  async listCustomers(adminId: string) {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return db.users
        .filter((u) => u.role === 'CUSTOMER')
        .map((user) => {
          const orders = db.orders.filter((o) => o.customerId === user.id && o.status !== 'CANCELLED');
          const totalSpentUsd = Number(orders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
          const vendor = user.vendorId ? db.vendors.find((v) => v.id === user.vendorId) : undefined;
          return {
            user,
            orderCount: orders.length,
            totalSpentUsd,
            vendorStatus: vendor?.status,
            shopName: vendor?.shopName,
          };
        });
    }, 20);
  },

  async toggleCustomerActive(adminId: string, customerId: string, isActive: boolean): Promise<User> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const user = db.users.find((u) => u.id === customerId && u.role === 'CUSTOMER');
        if (!user) throw new Error('CUSTOMER_NOT_FOUND');
        user.isActive = isActive;

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'CUSTOMER_STATUS_UPDATED',
          targetType: 'User',
          targetId: user.id,
          summary: `${isActive ? 'Activated' : 'Disabled'} customer account ${user.email}`,
        });
        return { ...user };
      })
    );
  },

  async listProductsForModeration(adminId: string): Promise<ProductWithRelations[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return db.products
        .map((p) => hydrateProduct(db, p.id))
        .filter((p): p is ProductWithRelations => p !== null)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 20);
  },

  async moderateProduct(
    adminId: string,
    productId: string,
    input: { status: ProductModerationStatus; note?: string; isFeatured?: boolean }
  ) {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const product = db.products.find((p) => p.id === productId);
        if (!product) throw new Error('PRODUCT_NOT_FOUND');

        product.moderationStatus = input.status;
        product.moderationNote = input.note?.trim() || undefined;
        if (typeof input.isFeatured === 'boolean') {
          product.isFeatured = input.isFeatured;
        }
        product.updatedAt = new Date().toISOString();

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: input.status === 'APPROVED' ? 'PRODUCT_APPROVED' : 'PRODUCT_REJECTED',
          targetType: 'Product',
          targetId: product.id,
          summary: `Set product "${product.name}" moderation status to ${input.status}`,
          details: input.note,
        });
        return { ...product };
      })
    );
  },

  async listBrandsAndCategories(adminId: string): Promise<{ brands: Brand[]; categories: Category[] }> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return { brands: [...db.brands], categories: [...db.categories] };
    }, 15);
  },

  async upsertBrand(
    adminId: string,
    input: {
      id?: string;
      name: string;
      country: string;
      description: string;
      descriptionKm: string;
      isActive: boolean;
      featured: boolean;
    }
  ): Promise<Brand> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        let brand: Brand;
        if (input.id) {
          const found = db.brands.find((b) => b.id === input.id);
          if (!found) throw new Error('BRAND_NOT_FOUND');
          found.name = input.name.trim();
          found.slug = slugify(input.name);
          found.country = input.country.trim();
          found.description = input.description.trim();
          found.descriptionKm = input.descriptionKm.trim() || input.description.trim();
          found.isActive = input.isActive;
          found.featured = input.featured;
          brand = found;
        } else {
          brand = {
            id: generateId('brand'),
            slug: slugify(input.name),
            name: input.name.trim(),
            country: input.country.trim(),
            description: input.description.trim(),
            descriptionKm: input.descriptionKm.trim() || input.description.trim(),
            isActive: input.isActive,
            featured: input.featured,
          };
          db.brands.push(brand);
        }

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'BRAND_CATEGORY_UPDATED',
          targetType: 'Brand',
          targetId: brand.id,
          summary: `${input.id ? 'Updated' : 'Created'} brand "${brand.name}"`,
        });
        return { ...brand };
      })
    );
  },

  async deleteBrand(adminId: string, brandId: string): Promise<void> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const inUse = db.products.some((p) => p.brandId === brandId);
        if (inUse) throw new Error('BRAND_IN_USE');
        const brand = db.brands.find((b) => b.id === brandId);
        db.brands = db.brands.filter((b) => b.id !== brandId);
        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'BRAND_CATEGORY_UPDATED',
          targetType: 'Brand',
          targetId: brandId,
          summary: `Deleted brand "${brand?.name ?? brandId}"`,
        });
      })
    );
  },

  async upsertCategory(
    adminId: string,
    input: {
      id?: string;
      name: string;
      nameKm: string;
      description: string;
      descriptionKm: string;
      isActive: boolean;
    }
  ): Promise<Category> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        let category: Category;
        if (input.id) {
          const found = db.categories.find((c) => c.id === input.id);
          if (!found) throw new Error('CATEGORY_NOT_FOUND');
          found.name = input.name.trim();
          found.nameKm = input.nameKm.trim() || input.name.trim();
          found.slug = slugify(input.name);
          found.description = input.description.trim();
          found.descriptionKm = input.descriptionKm.trim() || input.description.trim();
          found.isActive = input.isActive;
          category = found;
        } else {
          category = {
            id: generateId('cat'),
            slug: slugify(input.name),
            name: input.name.trim(),
            nameKm: input.nameKm.trim() || input.name.trim(),
            description: input.description.trim(),
            descriptionKm: input.descriptionKm.trim() || input.description.trim(),
            isActive: input.isActive,
          };
          db.categories.push(category);
        }

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'BRAND_CATEGORY_UPDATED',
          targetType: 'Category',
          targetId: category.id,
          summary: `${input.id ? 'Updated' : 'Created'} olfactory category "${category.name}"`,
        });
        return { ...category };
      })
    );
  },

  async deleteCategory(adminId: string, categoryId: string): Promise<void> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        if (db.products.some((p) => p.categoryId === categoryId)) {
          throw new Error('CATEGORY_IN_USE');
        }
        const cat = db.categories.find((c) => c.id === categoryId);
        db.categories = db.categories.filter((c) => c.id !== categoryId);
        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'BRAND_CATEGORY_UPDATED',
          targetType: 'Category',
          targetId: categoryId,
          summary: `Deleted olfactory category "${cat?.name ?? categoryId}"`,
        });
      })
    );
  },

  async listAllOrders(adminId: string): Promise<Order[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return [...db.orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }, 20);
  },

  async updateOrderStatus(adminId: string, orderId: string, status: OrderStatus): Promise<Order> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new Error('ORDER_NOT_FOUND');
        order.status = status;
        order.updatedAt = new Date().toISOString();
        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'ORDER_UPDATED',
          targetType: 'Order',
          targetId: order.id,
          summary: `Updated order ${order.orderNumber} status to ${status}`,
        });
        return { ...order };
      })
    );
  },

  async listAllPayments(adminId: string): Promise<Payment[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return [...db.payments].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }, 20);
  },

  async updatePaymentStatus(
    adminId: string,
    paymentId: string,
    status: PaymentStatus,
    note?: string
  ): Promise<Payment> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const payment = db.payments.find((p) => p.id === paymentId);
        if (!payment) throw new Error('PAYMENT_NOT_FOUND');
        payment.status = status;
        if (note !== undefined) payment.note = note.trim() || undefined;
        payment.updatedAt = new Date().toISOString();

        const order = db.orders.find((o) => o.id === payment.orderId);
        if (order) {
          order.paymentStatus = status;
          order.updatedAt = payment.updatedAt;
        }

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'PAYMENT_UPDATED',
          targetType: 'Payment',
          targetId: payment.id,
          summary: `Set payment ${payment.transactionRef} to ${status}`,
          details: note,
        });
        return { ...payment };
      })
    );
  },

  async updateCommissionConfig(
    adminId: string,
    input: {
      defaultCommissionRate: number;
      vendorOverrides: Record<string, number | undefined>;
      categoryOverrides: Record<string, number>;
    }
  ): Promise<PlatformSettings> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        db.settings.defaultCommissionRate = Number(input.defaultCommissionRate);
        db.settings.categoryCommissionOverrides = { ...input.categoryOverrides };
        for (const vendor of db.vendors) {
          if (vendor.id in input.vendorOverrides) {
            vendor.commissionRateOverride = input.vendorOverrides[vendor.id];
          }
        }
        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'COMMISSION_UPDATED',
          targetType: 'PlatformSettings',
          targetId: 'commissions',
          summary: `Updated global commission rate to ${input.defaultCommissionRate}% and vendor/category tiers`,
        });
        return { ...db.settings };
      })
    );
  },

  async listSettlements(adminId: string) {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      const settlements = [...db.settlements].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const pendingByVendor = db.vendors.map((vendor) => {
        const orders = db.orders.filter(
          (o) => o.vendorId === vendor.id && o.status === 'DELIVERED' && !o.settled
        );
        return {
          vendor,
          orderCount: orders.length,
          grossSalesUsd: Number(orders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2)),
          commissionUsd: Number(orders.reduce((s, o) => s + o.commissionUsd, 0).toFixed(2)),
          netPayoutUsd: Number(orders.reduce((s, o) => s + o.vendorNetUsd, 0).toFixed(2)),
        };
      });
      return { settlements, pendingByVendor };
    }, 20);
  },

  async generateSettlement(adminId: string, vendorId: string): Promise<Settlement> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const vendor = db.vendors.find((v) => v.id === vendorId);
        if (!vendor) throw new Error('VENDOR_NOT_FOUND');

        const eligibleOrders = db.orders.filter(
          (o) => o.vendorId === vendor.id && o.status === 'DELIVERED' && !o.settled
        );
        if (eligibleOrders.length === 0) throw new Error('NO_UNSETTLED_ORDERS');

        const grossSalesUsd = Number(
          eligibleOrders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2)
        );
        const commissionUsd = Number(
          eligibleOrders.reduce((s, o) => s + o.commissionUsd, 0).toFixed(2)
        );
        const netPayoutUsd = Number(
          eligibleOrders.reduce((s, o) => s + o.vendorNetUsd, 0).toFixed(2)
        );

        const settlementId = generateId('set');
        const batchCode = `STL-2611-${vendor.slug.slice(0, 2).toUpperCase()}${String(
          db.settlements.length + 1
        ).padStart(2, '0')}`;

        const settlement: Settlement = {
          id: settlementId,
          batchCode,
          vendorId: vendor.id,
          vendorName: vendor.shopName,
          periodLabel: 'Nov 2026',
          orderIds: eligibleOrders.map((o) => o.id),
          grossSalesUsd,
          commissionUsd,
          netPayoutUsd,
          status: 'PROCESSING',
          payoutMethod: `${vendor.payoutBankName} (${vendor.payoutAccountNumber})`,
          createdAt: new Date().toISOString(),
        };

        for (const order of eligibleOrders) {
          order.settled = true;
          order.settlementId = settlementId;
        }
        db.settlements.unshift(settlement);

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'SETTLEMENT_CREATED',
          targetType: 'Settlement',
          targetId: settlement.id,
          summary: `Generated settlement batch ${batchCode} for ${vendor.shopName} ($${netPayoutUsd.toFixed(2)})`,
        });
        return { ...settlement };
      })
    );
  },

  async markSettlementPaid(adminId: string, settlementId: string): Promise<Settlement> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const settlement = db.settlements.find((s) => s.id === settlementId);
        if (!settlement) throw new Error('SETTLEMENT_NOT_FOUND');

        settlement.status = 'PAID';
        settlement.paidAt = new Date().toISOString();

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'SETTLEMENT_PAID',
          targetType: 'Settlement',
          targetId: settlement.id,
          summary: `Marked settlement ${settlement.batchCode} ($${settlement.netPayoutUsd.toFixed(2)}) as PAID`,
        });
        return { ...settlement };
      })
    );
  },

  async listAllReviews(adminId: string): Promise<Review[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return [...db.reviews].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }, 20);
  },

  async moderateReview(
    adminId: string,
    reviewId: string,
    status: ReviewModerationStatus
  ): Promise<Review> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        const review = db.reviews.find((r) => r.id === reviewId);
        if (!review) throw new Error('REVIEW_NOT_FOUND');
        review.status = status;
        if (status === 'PUBLISHED') {
          review.flagReason = undefined;
        }

        // Recalculate product rating
        const product = db.products.find((p) => p.id === review.productId);
        if (product) {
          const published = db.reviews.filter(
            (r) => r.productId === product.id && r.status === 'PUBLISHED'
          );
          product.reviewCount = published.length;
          product.ratingAverage =
            published.length > 0
              ? Number(
                  (published.reduce((s, r) => s + r.rating, 0) / published.length).toFixed(1)
                )
              : 0;
        }

        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'REVIEW_MODERATED',
          targetType: 'Review',
          targetId: review.id,
          summary: `Set review on "${review.productName}" to ${status}`,
        });
        return { ...review };
      })
    );
  },

  async getMarketplaceAnalytics(
    adminId: string,
    timeframe: AnalyticsTimeframe = '90d',
    vendorId = 'ALL',
    categoryId = 'ALL'
  ) {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      const cutoff = getCutoffTimestamp(timeframe);
      const productById = new Map(db.products.map((p) => [p.id, p]));
      const categoryById = new Map(db.categories.map((c) => [c.id, c]));

      const orders = db.orders.filter((o) => {
        if (o.status === 'CANCELLED') return false;
        if (new Date(o.createdAt).getTime() < cutoff) return false;
        if (vendorId !== 'ALL' && o.vendorId !== vendorId) return false;
        if (
          categoryId !== 'ALL' &&
          !o.items.some((i) => productById.get(i.productId)?.categoryId === categoryId)
        ) {
          return false;
        }
        return true;
      });

      const dateMap = new Map<string, { date: string; gmvUsd: number; commissionUsd: number; orders: number }>();
      const vendorMap = new Map<string, { vendorName: string; gmvUsd: number; commissionUsd: number; orders: number }>();
      const categoryMap = new Map<string, { categoryName: string; revenueUsd: number; units: number }>();

      for (const o of orders) {
        const key = o.createdAt.slice(0, 10);
        const d = dateMap.get(key) ?? { date: key, gmvUsd: 0, commissionUsd: 0, orders: 0 };
        d.gmvUsd = Number((d.gmvUsd + o.totalUsd).toFixed(2));
        d.commissionUsd = Number((d.commissionUsd + o.commissionUsd).toFixed(2));
        d.orders += 1;
        dateMap.set(key, d);

        const v = vendorMap.get(o.vendorId) ?? {
          vendorName: o.vendorName,
          gmvUsd: 0,
          commissionUsd: 0,
          orders: 0,
        };
        v.gmvUsd = Number((v.gmvUsd + o.totalUsd).toFixed(2));
        v.commissionUsd = Number((v.commissionUsd + o.commissionUsd).toFixed(2));
        v.orders += 1;
        vendorMap.set(o.vendorId, v);

        for (const item of o.items) {
          const prod = productById.get(item.productId);
          const cat = prod ? categoryById.get(prod.categoryId) : undefined;
          const catName = cat?.name ?? 'Other';
          const c = categoryMap.get(catName) ?? { categoryName: catName, revenueUsd: 0, units: 0 };
          c.revenueUsd = Number((c.revenueUsd + item.lineTotalUsd).toFixed(2));
          c.units += item.quantity;
          categoryMap.set(catName, c);
        }
      }

      const gmvUsd = Number(orders.reduce((s, o) => s + o.totalUsd, 0).toFixed(2));
      const commissionUsd = Number(orders.reduce((s, o) => s + o.commissionUsd, 0).toFixed(2));
      const avgOrderValueUsd = orders.length > 0 ? Number((gmvUsd / orders.length).toFixed(2)) : 0;

      return {
        summary: { gmvUsd, commissionUsd, orderCount: orders.length, avgOrderValueUsd },
        timeline: Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
        byVendor: Array.from(vendorMap.values()).sort((a, b) => b.gmvUsd - a.gmvUsd),
        byCategory: Array.from(categoryMap.values()).sort((a, b) => b.revenueUsd - a.revenueUsd),
      };
    }, 20);
  },

  async listAuditLogs(adminId: string): Promise<AuditLog[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      return [...db.auditLogs].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }, 15);
  },

  async updatePlatformSettings(
    adminId: string,
    input: Partial<PlatformSettings>
  ): Promise<PlatformSettings> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const admin = assertProvisionedAdmin(db, adminId);
        db.settings = {
          ...db.settings,
          ...input,
        };
        appendAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: 'ADMIN',
          action: 'SETTINGS_UPDATED',
          targetType: 'PlatformSettings',
          targetId: 'global',
          summary: `Updated marketplace settings (KHR rate: ${db.settings.usdToKhrRate}, default commission: ${db.settings.defaultCommissionRate}%)`,
        });
        return { ...db.settings };
      })
    );
  },

  async resetPrototypeData(adminId: string): Promise<void> {
    return simulateLatency(() => {
      const db = getMockDb();
      assertProvisionedAdmin(db, adminId);
      resetMockDb();
    }, 40);
  },
};
