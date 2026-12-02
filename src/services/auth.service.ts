import { generateId, getMockDb, mutateMockDb, simulateLatency } from '@/services/mock-db';
import type { Currency, Locale, ShippingAddress, User } from '@/types/domain';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface UpdateProfileInput {
  fullName: string;
  phone: string;
  preferredLocale: Locale;
  preferredCurrency: Currency;
  avatarUrl?: string | null;
  defaultAddress?: ShippingAddress;
}

export interface DemoAccountInfo {
  id: string;
  email: string;
  password: string;
  fullName: string;
  role: User['role'];
  sellerStatus: User['sellerStatus'];
  vendorStatus?: 'ACTIVE' | 'SUSPENDED';
  shopName?: string;
  badgeLabel: string;
}

function makeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const authService = {
  async login(input: LoginInput): Promise<User> {
    return simulateLatency(() => {
      const db = getMockDb();
      const email = input.email.trim().toLowerCase();
      const user = db.users.find(
        (u) => u.email.toLowerCase() === email && u.password === input.password
      );
      if (!user) {
        throw new Error('INVALID_CREDENTIALS');
      }
      if (!user.isActive) {
        throw new Error('ACCOUNT_DISABLED');
      }
      return user;
    });
  },

  async register(input: RegisterInput): Promise<User> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const email = input.email.trim().toLowerCase();
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          throw new Error('EMAIL_ALREADY_EXISTS');
        }
        // Customers can NEVER assign themselves ADMIN role or pre-approved seller status
        const newUser: User = {
          id: generateId('user'),
          email,
          password: input.password,
          fullName: input.fullName.trim(),
          phone: input.phone.trim(),
          role: 'CUSTOMER',
          isProvisionedAdmin: false,
          isActive: true,
          avatarInitials: makeInitials(input.fullName),
          preferredLocale: 'en',
          preferredCurrency: 'USD',
          sellerStatus: 'NOT_APPLIED',
          wishlistProductIds: [],
          createdAt: new Date().toISOString(),
        };
        db.users.push(newUser);
        return newUser;
      })
    );
  },

  async getUserById(userId: string): Promise<User | null> {
    return simulateLatency(() => {
      const db = getMockDb();
      return db.users.find((u) => u.id === userId) ?? null;
    }, 10);
  },

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw new Error('USER_NOT_FOUND');
        user.fullName = input.fullName.trim();
        user.phone = input.phone.trim();
        user.avatarInitials = makeInitials(input.fullName);
        user.preferredLocale = input.preferredLocale;
        user.preferredCurrency = input.preferredCurrency;
        if (input.avatarUrl !== undefined) {
          user.avatarUrl = input.avatarUrl || undefined;
        }
        if (input.defaultAddress) {
          user.defaultAddress = input.defaultAddress;
        }
        return { ...user };
      })
    );
  },

  async updateAvatar(userId: string, avatarUrl: string | null): Promise<User> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw new Error('USER_NOT_FOUND');
        user.avatarUrl = avatarUrl || undefined;
        return { ...user };
      }), 15
    );
  },

  async updateDefaultAddress(userId: string, address: ShippingAddress): Promise<User> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw new Error('USER_NOT_FOUND');
        user.defaultAddress = {
          fullName: address.fullName.trim(),
          phone: address.phone.trim(),
          province: address.province.trim(),
          district: address.district.trim(),
          streetAddress: address.streetAddress.trim(),
          notes: address.notes?.trim() || undefined,
        };
        return { ...user };
      }), 15
    );
  },

  async toggleWishlist(userId: string, productId: string): Promise<string[]> {
    return simulateLatency(() =>
      mutateMockDb((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw new Error('USER_NOT_FOUND');
        const exists = user.wishlistProductIds.includes(productId);
        user.wishlistProductIds = exists
          ? user.wishlistProductIds.filter((id) => id !== productId)
          : [...user.wishlistProductIds, productId];
        return [...user.wishlistProductIds];
      }), 15
    );
  },

  async listDemoAccounts(): Promise<DemoAccountInfo[]> {
    return simulateLatency(() => {
      const db = getMockDb();
      return db.users.map((u) => {
        const vendor = u.vendorId ? db.vendors.find((v) => v.id === u.vendorId) : undefined;
        let badgeLabel = 'Customer';
        if (u.role === 'ADMIN') badgeLabel = 'Provisioned Admin';
        else if (vendor?.status === 'SUSPENDED') badgeLabel = 'Suspended Seller';
        else if (u.sellerStatus === 'APPROVED') badgeLabel = 'Approved Seller';
        else if (u.sellerStatus === 'PENDING') badgeLabel = 'Pending Seller App';
        else if (u.sellerStatus === 'REJECTED') badgeLabel = 'Rejected Seller App';
        return {
          id: u.id,
          email: u.email,
          password: u.password,
          fullName: u.fullName,
          role: u.role,
          sellerStatus: u.sellerStatus,
          vendorStatus: vendor?.status,
          shopName: vendor?.shopName,
          badgeLabel,
        };
      });
    }, 10);
  },
};
