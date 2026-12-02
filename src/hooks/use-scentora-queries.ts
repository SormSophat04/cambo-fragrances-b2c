'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { authService, type LoginInput, type RegisterInput, type UpdateProfileInput } from '@/services/auth.service';
import { catalogService, type CatalogFilters } from '@/services/catalog.service';
import { orderService, type CheckoutInput } from '@/services/order.service';
import {
  sellerService,
  type AnalyticsTimeframe,
  type SubmitSellerApplicationInput,
  type UpsertProductInput,
  type UpsertPromotionInput,
} from '@/services/seller.service';
import { useAppStore } from '@/stores/use-app-store';
import type {
  OrderStatus,
  PaymentStatus,
  PlatformSettings,
  ProductModerationStatus,
  ReviewModerationStatus,
  ShippingAddress,
} from '@/types/domain';

export const queryKeys = {
  currentUser: (userId: string | null) => ['currentUser', userId] as const,
  demoAccounts: ['demoAccounts'] as const,
  settings: ['platformSettings'] as const,
  catalog: (filters: CatalogFilters) => ['catalog', filters] as const,
  product: (slug: string) => ['product', slug] as const,
  productsByIds: (ids: string[]) => ['productsByIds', ids.join(',')] as const,
  brands: ['brands'] as const,
  categories: ['categories'] as const,
  vendors: ['activeVendors'] as const,
  vendorDetail: (slug: string) => ['vendorDetail', slug] as const,
  productReviews: (productId: string) => ['productReviews', productId] as const,
  customerOrders: (userId: string | null) => ['customerOrders', userId] as const,

  sellerAccess: (userId: string | null) => ['sellerAccess', userId] as const,
  sellerOverview: (userId: string | null) => ['sellerOverview', userId] as const,
  sellerProducts: (userId: string | null) => ['sellerProducts', userId] as const,
  sellerInventory: (userId: string | null) => ['sellerInventory', userId] as const,
  sellerOrders: (userId: string | null) => ['sellerOrders', userId] as const,
  sellerPromotions: (userId: string | null) => ['sellerPromotions', userId] as const,
  sellerReviews: (userId: string | null) => ['sellerReviews', userId] as const,
  sellerAnalytics: (userId: string | null, tf: AnalyticsTimeframe, cat: string) =>
    ['sellerAnalytics', userId, tf, cat] as const,
  sellerSettlements: (userId: string | null) => ['sellerSettlements', userId] as const,

  adminOverview: (adminId: string | null) => ['adminOverview', adminId] as const,
  adminApplications: (adminId: string | null) => ['adminApplications', adminId] as const,
  adminVendors: (adminId: string | null) => ['adminVendors', adminId] as const,
  adminCustomers: (adminId: string | null) => ['adminCustomers', adminId] as const,
  adminProducts: (adminId: string | null) => ['adminProducts', adminId] as const,
  adminCatalogMeta: (adminId: string | null) => ['adminCatalogMeta', adminId] as const,
  adminOrders: (adminId: string | null) => ['adminOrders', adminId] as const,
  adminPayments: (adminId: string | null) => ['adminPayments', adminId] as const,
  adminSettlements: (adminId: string | null) => ['adminSettlements', adminId] as const,
  adminReviews: (adminId: string | null) => ['adminReviews', adminId] as const,
  adminAnalytics: (adminId: string | null, tf: AnalyticsTimeframe, v: string, c: string) =>
    ['adminAnalytics', adminId, tf, v, c] as const,
  adminAuditLogs: (adminId: string | null) => ['adminAuditLogs', adminId] as const,
};

export function usePlatformSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => catalogService.getPlatformSettings(),
  });
}

export function useCurrentUser() {
  const currentUserId = useAppStore((s) => s.currentUserId);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  return useQuery({
    queryKey: queryKeys.currentUser(currentUserId),
    queryFn: () => (currentUserId ? authService.getUserById(currentUserId) : Promise.resolve(null)),
    enabled: hasHydrated,
  });
}

export function useDemoAccounts() {
  return useQuery({
    queryKey: queryKeys.demoAccounts,
    queryFn: () => authService.listDemoAccounts(),
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  const setCurrentUserId = useAppStore((s) => s.setCurrentUserId);
  return useMutation({
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: (user) => {
      setCurrentUserId(user.id);
      qc.invalidateQueries();
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  const setCurrentUserId = useAppStore((s) => s.setCurrentUserId);
  return useMutation({
    mutationFn: (input: RegisterInput) => authService.register(input),
    onSuccess: (user) => {
      setCurrentUserId(user.id);
      qc.invalidateQueries();
    },
  });
}

export function useUpdateProfileMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  const setLocale = useAppStore((s) => s.setLocale);
  const setCurrency = useAppStore((s) => s.setCurrency);
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return authService.updateProfile(userId, input);
    },
    onSuccess: (user) => {
      setLocale(user.preferredLocale);
      setCurrency(user.preferredCurrency);
      qc.invalidateQueries({ queryKey: queryKeys.currentUser(user.id) });
    },
  });
}

export function useUpdateDefaultAddressMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (address: ShippingAddress) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return authService.updateDefaultAddress(userId, address);
    },
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: queryKeys.currentUser(user.id) });
    },
  });
}

export function useUpdateAvatarMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (avatarUrl: string | null) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return authService.updateAvatar(userId, avatarUrl);
    },
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: queryKeys.currentUser(user.id) });
    },
  });
}

export function useToggleWishlistMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (productId: string) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return authService.toggleWishlist(userId, productId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.currentUser(userId) });
    },
  });
}

// Storefront queries
export function useStorefrontProducts(filters: CatalogFilters = {}) {
  return useQuery({
    queryKey: queryKeys.catalog(filters),
    queryFn: () => catalogService.listStorefrontProducts(filters),
  });
}

export function useProductDetail(slug: string) {
  return useQuery({
    queryKey: queryKeys.product(slug),
    queryFn: () => catalogService.getProductBySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useProductsByIds(ids: string[]) {
  const normalizedIds = Array.from(new Set(ids)).sort();
  return useQuery({
    queryKey: queryKeys.productsByIds(normalizedIds),
    queryFn: () => catalogService.getProductsByIds(normalizedIds),
    enabled: normalizedIds.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: queryKeys.brands,
    queryFn: () => catalogService.listBrands(),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => catalogService.listCategories(),
  });
}

export function useActiveVendors() {
  return useQuery({
    queryKey: queryKeys.vendors,
    queryFn: () => catalogService.listActiveVendors(),
  });
}

export function useVendorDetail(slug: string) {
  return useQuery({
    queryKey: queryKeys.vendorDetail(slug),
    queryFn: () => catalogService.getVendorBySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useProductReviews(productId: string) {
  return useQuery({
    queryKey: queryKeys.productReviews(productId),
    queryFn: () => catalogService.listProductReviews(productId),
    enabled: Boolean(productId),
  });
}

export function useSubmitReviewMutation(productId: string) {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { rating: number; title: string; comment: string }) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return catalogService.submitReview(userId, productId, input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.productReviews(productId) });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

// Orders
export function useCustomerOrders() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.customerOrders(userId),
    queryFn: () => (userId ? orderService.listCustomerOrders(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  });
}

export function useCheckoutMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  const clearCart = useAppStore((s) => s.clearCart);
  return useMutation({
    mutationFn: (input: CheckoutInput) => {
      if (!userId) throw new Error('AUTH_REQUIRED');
      return orderService.placeOrders(userId, input);
    },
    onSuccess: () => {
      clearCart();
      qc.invalidateQueries();
    },
  });
}

export function useCancelCustomerOrderMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (orderId: string) => {
      if (!userId) throw new Error('AUTH_REQUIRED');
      return orderService.cancelCustomerOrder(userId, orderId);
    },
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

// Seller Access & Dashboard hooks
export function useSellerAccessState() {
  const userId = useAppStore((s) => s.currentUserId);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  return useQuery({
    queryKey: queryKeys.sellerAccess(userId),
    queryFn: () => sellerService.getSellerAccessState(userId),
    enabled: hasHydrated,
  });
}

export function useSubmitSellerApplicationMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: SubmitSellerApplicationInput) => {
      if (!userId) throw new Error('UNAUTHENTICATED');
      return sellerService.submitSellerApplication(userId, input);
    },
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useSellerOverview() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerOverview(userId),
    queryFn: () => sellerService.getOverview(userId!),
    enabled: Boolean(userId),
  });
}

export function useSellerProducts() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerProducts(userId),
    queryFn: () => sellerService.listProducts(userId!),
    enabled: Boolean(userId),
  });
}

export function useUpsertSellerProductMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: UpsertProductInput) => sellerService.upsertProduct(userId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteSellerProductMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (productId: string) => sellerService.deleteProduct(userId!, productId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSellerInventory() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerInventory(userId),
    queryFn: () => sellerService.listInventory(userId!),
    enabled: Boolean(userId),
  });
}

export function useAdjustStockMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { variantId: string; delta: number; reason: string }) =>
      sellerService.adjustStock(userId!, input.variantId, input.delta, input.reason),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSellerOrders() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerOrders(userId),
    queryFn: () => sellerService.listOrders(userId!),
    enabled: Boolean(userId),
  });
}

export function useUpdateSellerOrderStatusMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { orderId: string; status: OrderStatus }) =>
      sellerService.updateOrderStatus(userId!, input.orderId, input.status),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSellerPromotions() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerPromotions(userId),
    queryFn: () => sellerService.listPromotions(userId!),
    enabled: Boolean(userId),
  });
}

export function useUpsertPromotionMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: UpsertPromotionInput) => sellerService.upsertPromotion(userId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeletePromotionMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (promoId: string) => sellerService.deletePromotion(userId!, promoId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSellerReviews() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerReviews(userId),
    queryFn: () => sellerService.listReviews(userId!),
    enabled: Boolean(userId),
  });
}

export function useReplyToReviewMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { reviewId: string; reply: string }) =>
      sellerService.replyToReview(userId!, input.reviewId, input.reply),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSellerAnalytics(timeframe: AnalyticsTimeframe, categoryId: string) {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerAnalytics(userId, timeframe, categoryId),
    queryFn: () => sellerService.getAnalytics(userId!, timeframe, categoryId),
    enabled: Boolean(userId),
  });
}

export function useSellerSettlements() {
  const userId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.sellerSettlements(userId),
    queryFn: () => sellerService.listSettlements(userId!),
    enabled: Boolean(userId),
  });
}

export function useUpdateSellerShopMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Parameters<typeof sellerService.updateShopProfile>[1]) =>
      sellerService.updateShopProfile(userId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUpdateSellerSettingsMutation() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Parameters<typeof sellerService.updateSettings>[1]) =>
      sellerService.updateSettings(userId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

// Admin hooks
export function useAdminOverview(enabled = true) {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminOverview(adminId),
    queryFn: () => adminService.getMarketplaceOverview(adminId!),
    enabled: Boolean(adminId) && enabled,
  });
}

export function useAdminApplications() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminApplications(adminId),
    queryFn: () => adminService.listSellerApplications(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useApproveApplicationMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (appId: string) => adminService.approveSellerApplication(adminId!, appId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useRejectApplicationMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { applicationId: string; reason: string }) =>
      adminService.rejectSellerApplication(adminId!, input.applicationId, input.reason),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminVendors() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminVendors(adminId),
    queryFn: () => adminService.listVendors(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useSuspendVendorMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { vendorId: string; reason: string }) =>
      adminService.suspendVendor(adminId!, input.vendorId, input.reason),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useReinstateVendorMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (vendorId: string) => adminService.reinstateVendor(adminId!, vendorId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminCustomers() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminCustomers(adminId),
    queryFn: () => adminService.listCustomers(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useToggleCustomerActiveMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { customerId: string; isActive: boolean }) =>
      adminService.toggleCustomerActive(adminId!, input.customerId, input.isActive),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminProducts() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminProducts(adminId),
    queryFn: () => adminService.listProductsForModeration(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useModerateProductMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: {
      productId: string;
      status: ProductModerationStatus;
      note?: string;
      isFeatured?: boolean;
    }) => adminService.moderateProduct(adminId!, input.productId, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminCatalogMeta() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminCatalogMeta(adminId),
    queryFn: () => adminService.listBrandsAndCategories(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useUpsertBrandMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Parameters<typeof adminService.upsertBrand>[1]) =>
      adminService.upsertBrand(adminId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteBrandMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (brandId: string) => adminService.deleteBrand(adminId!, brandId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUpsertCategoryMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Parameters<typeof adminService.upsertCategory>[1]) =>
      adminService.upsertCategory(adminId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useDeleteCategoryMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (categoryId: string) => adminService.deleteCategory(adminId!, categoryId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminOrders() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminOrders(adminId),
    queryFn: () => adminService.listAllOrders(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useAdminUpdateOrderStatusMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { orderId: string; status: OrderStatus }) =>
      adminService.updateOrderStatus(adminId!, input.orderId, input.status),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminPayments() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminPayments(adminId),
    queryFn: () => adminService.listAllPayments(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useUpdatePaymentStatusMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { paymentId: string; status: PaymentStatus; note?: string }) =>
      adminService.updatePaymentStatus(adminId!, input.paymentId, input.status, input.note),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUpdateCommissionConfigMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Parameters<typeof adminService.updateCommissionConfig>[1]) =>
      adminService.updateCommissionConfig(adminId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminSettlements() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminSettlements(adminId),
    queryFn: () => adminService.listSettlements(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useGenerateSettlementMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (vendorId: string) => adminService.generateSettlement(adminId!, vendorId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useMarkSettlementPaidMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (settlementId: string) => adminService.markSettlementPaid(adminId!, settlementId),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminReviews() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminReviews(adminId),
    queryFn: () => adminService.listAllReviews(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useModerateReviewMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: { reviewId: string; status: ReviewModerationStatus }) =>
      adminService.moderateReview(adminId!, input.reviewId, input.status),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useAdminAnalytics(
  timeframe: AnalyticsTimeframe,
  vendorId: string,
  categoryId: string
) {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminAnalytics(adminId, timeframe, vendorId, categoryId),
    queryFn: () => adminService.getMarketplaceAnalytics(adminId!, timeframe, vendorId, categoryId),
    enabled: Boolean(adminId),
  });
}

export function useAdminAuditLogs() {
  const adminId = useAppStore((s) => s.currentUserId);
  return useQuery({
    queryKey: queryKeys.adminAuditLogs(adminId),
    queryFn: () => adminService.listAuditLogs(adminId!),
    enabled: Boolean(adminId),
  });
}

export function useUpdatePlatformSettingsMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  return useMutation({
    mutationFn: (input: Partial<PlatformSettings>) =>
      adminService.updatePlatformSettings(adminId!, input),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useResetPrototypeDataMutation() {
  const qc = useQueryClient();
  const adminId = useAppStore((s) => s.currentUserId);
  const clearCart = useAppStore((s) => s.clearCart);
  return useMutation({
    mutationFn: () => adminService.resetPrototypeData(adminId!),
    onSuccess: () => {
      clearCart();
      qc.invalidateQueries();
    },
  });
}
