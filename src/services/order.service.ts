import {
  computeEffectiveCommissionRate,
  generateId,
  getMockDb,
  mutateMockDb,
  simulateLatency,
} from '@/services/mock-db';
import type {
  CartItem,
  Currency,
  Order,
  OrderItem,
  Payment,
  PaymentMethod,
  ShippingAddress,
} from '@/types/domain';

export interface CheckoutInput {
  items: CartItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  currencyDisplayed: Currency;
  promoCode?: string;
}

export const orderService = {
  async placeOrders(customerId: string, input: CheckoutInput): Promise<Order[]> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const customer = db.users.find((u) => u.id === customerId);
        if (!customer) throw new Error('AUTH_REQUIRED');
        if (input.items.length === 0) throw new Error('EMPTY_CART');

        // Group items by vendor so each vendor receives its own isolated order
        const grouped = new Map<string, CartItem[]>();
        for (const item of input.items) {
          const list = grouped.get(item.vendorId) ?? [];
          list.push(item);
          grouped.set(item.vendorId, list);
        }

        const promo = input.promoCode
          ? db.promotions.find(
              (p) => p.code.toUpperCase() === input.promoCode!.trim().toUpperCase() && p.isActive
            )
          : undefined;

        const createdOrders: Order[] = [];
        const nowIso = new Date().toISOString();

        for (const [vendorId, vendorItems] of grouped.entries()) {
          const vendor = db.vendors.find((v) => v.id === vendorId && v.status === 'ACTIVE');
          if (!vendor) throw new Error('VENDOR_UNAVAILABLE');

          const orderItems: OrderItem[] = [];
          let primaryCategoryId: string | undefined;

          for (const ci of vendorItems) {
            const product = db.products.find((p) => p.id === ci.productId);
            const variant = db.variants.find((v) => v.id === ci.variantId);
            if (!product || !variant) throw new Error('ITEM_UNAVAILABLE');
            if (variant.stock < ci.quantity) {
              throw new Error(`INSUFFICIENT_STOCK:${product.name} (${variant.sizeMl}ml)`);
            }
            const brand = db.brands.find((b) => b.id === product.brandId);
            primaryCategoryId = primaryCategoryId ?? product.categoryId;

            // Deduct inventory and record audit log
            const previousStock = variant.stock;
            variant.stock -= ci.quantity;
            db.inventoryLogs.unshift({
              id: generateId('inv'),
              vendorId: vendor.id,
              productId: product.id,
              variantId: variant.id,
              productName: product.name,
              sizeMl: variant.sizeMl,
              delta: -ci.quantity,
              previousStock,
              newStock: variant.stock,
              reason: `Customer checkout reservation`,
              createdByUserId: customer.id,
              createdAt: nowIso,
            });

            orderItems.push({
              id: generateId('oi'),
              productId: product.id,
              variantId: variant.id,
              productName: product.name,
              brandName: brand?.name ?? 'Scentora',
              sizeMl: variant.sizeMl,
              sku: variant.sku,
              image: product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg',
              unitPriceUsd: variant.priceUsd,
              quantity: ci.quantity,
              lineTotalUsd: Number((variant.priceUsd * ci.quantity).toFixed(2)),
            });
          }

          const subtotalUsd = Number(
            orderItems.reduce((sum, i) => sum + i.lineTotalUsd, 0).toFixed(2)
          );

          let discountUsd = 0;
          let appliedPromoCode: string | undefined;
          if (promo && promo.vendorId === vendor.id && subtotalUsd >= promo.minOrderUsd) {
            discountUsd =
              promo.type === 'PERCENTAGE'
                ? (subtotalUsd * promo.value) / 100
                : Math.min(subtotalUsd, promo.value);
            if (promo.maxDiscountUsd) {
              discountUsd = Math.min(discountUsd, promo.maxDiscountUsd);
            }
            discountUsd = Number(discountUsd.toFixed(2));
            appliedPromoCode = promo.code;
            promo.usageCount += 1;
          }

          const netMerchandise = Math.max(0, subtotalUsd - discountUsd);
          const shippingUsd =
            netMerchandise >= db.settings.freeShippingThresholdUsd
              ? 0
              : db.settings.defaultShippingUsd;
          const totalUsd = Number((netMerchandise + shippingUsd).toFixed(2));
          const commissionRate = computeEffectiveCommissionRate(db, vendor.id, primaryCategoryId);
          const commissionUsd = Number(((netMerchandise * commissionRate) / 100).toFixed(2));
          const vendorNetUsd = Number((netMerchandise - commissionUsd).toFixed(2));

          const sequence = String(db.orders.length + 1).padStart(3, '0');
          const orderNumber = `SCN-2611-${sequence}`;
          const isInstantPay = input.paymentMethod !== 'CASH_ON_DELIVERY';

          const order: Order = {
            id: generateId('ord'),
            orderNumber,
            customerId: customer.id,
            customerName: customer.fullName,
            customerEmail: customer.email,
            vendorId: vendor.id,
            vendorName: vendor.shopName,
            items: orderItems,
            subtotalUsd,
            discountUsd,
            promoCode: appliedPromoCode,
            shippingUsd,
            totalUsd,
            commissionRate,
            commissionUsd,
            vendorNetUsd,
            status: isInstantPay ? 'CONFIRMED' : 'PENDING',
            paymentStatus: isInstantPay ? 'PAID' : 'PENDING',
            paymentMethod: input.paymentMethod,
            shippingAddress: input.shippingAddress,
            settled: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          const paymentPrefix =
            input.paymentMethod === 'ABA_KHQR'
              ? 'KHQR'
              : input.paymentMethod === 'WING_PAY'
                ? 'WING'
                : input.paymentMethod === 'CARD_SIM'
                  ? 'CARD'
                  : 'COD';

          const payment: Payment = {
            id: generateId('pay'),
            transactionRef: `${paymentPrefix}-${Date.now().toString().slice(-6)}`,
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerId: customer.id,
            customerName: customer.fullName,
            vendorId: vendor.id,
            vendorName: vendor.shopName,
            method: input.paymentMethod,
            amountUsd: totalUsd,
            currencyDisplayed: input.currencyDisplayed,
            status: isInstantPay ? 'PAID' : 'PENDING',
            note: isInstantPay
              ? 'Prototype instant payment simulation'
              : 'Collect cash upon courier delivery',
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          db.orders.unshift(order);
          db.payments.unshift(payment);
          createdOrders.push(order);
        }

        // Save customer default address if they don't have one
        customer.defaultAddress = input.shippingAddress;
        return createdOrders;
      }), 60
    );
  },

  async listCustomerOrders(customerId: string): Promise<Order[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      return db.orders
        .filter((o) => o.customerId === customerId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, 20);
  },

  async cancelCustomerOrder(customerId: string, orderId: string): Promise<Order> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const order = db.orders.find((o) => o.id === orderId && o.customerId === customerId);
        if (!order) throw new Error('ORDER_NOT_FOUND');
        if (order.status !== 'PENDING' && order.status !== 'CONFIRMED') {
          throw new Error('CANNOT_CANCEL_ORDER');
        }
        order.status = 'CANCELLED';
        order.updatedAt = new Date().toISOString();
        if (order.paymentStatus === 'PAID') {
          order.paymentStatus = 'REFUNDED';
          const payment = db.payments.find((p) => p.orderId === order.id);
          if (payment) {
            payment.status = 'REFUNDED';
            payment.note = 'Auto-refunded on customer cancellation (simulated)';
            payment.updatedAt = order.updatedAt;
          }
        }
        // Restock variants
        for (const item of order.items) {
          const variant = db.variants.find((v) => v.id === item.variantId);
          if (variant) {
            const prev = variant.stock;
            variant.stock += item.quantity;
            db.inventoryLogs.unshift({
              id: generateId('inv'),
              vendorId: order.vendorId,
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              sizeMl: item.sizeMl,
              delta: item.quantity,
              previousStock: prev,
              newStock: variant.stock,
              reason: `Restocked from cancelled order ${order.orderNumber}`,
              createdByUserId: customerId,
              createdAt: order.updatedAt,
            });
          }
        }
        return { ...order };
      })
    );
  },
};
