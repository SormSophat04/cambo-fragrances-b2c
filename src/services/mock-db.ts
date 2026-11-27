import { createSeedDatabase, SEED_VERSION } from '@/data/seed';
import type { AuditActionType, AuditLog, MockDatabase, UserRole } from '@/types/domain';

const STORAGE_KEY = 'SCENTORA_MOCK_DB_V1';

let memoryFallbackDb: MockDatabase | null = null;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getMockDb(): MockDatabase {
  if (!isBrowser()) {
    if (!memoryFallbackDb) {
      memoryFallbackDb = createSeedDatabase();
    }
    return memoryFallbackDb;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as MockDatabase;
    if (!parsed || parsed.version !== SEED_VERSION || !Array.isArray(parsed.users)) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    const seeded = createSeedDatabase();
    return seeded;
  }
}

export function saveMockDb(db: MockDatabase): void {
  if (!isBrowser()) {
    memoryFallbackDb = db;
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully in prototype mode
  }
}

export function mutateMockDb<T>(mutator: (db: MockDatabase) => T): T {
  const db = getMockDb();
  const result = mutator(db);
  saveMockDb(db);
  return result;
}

export function resetMockDb(): MockDatabase {
  const seeded = createSeedDatabase();
  saveMockDb(seeded);
  return seeded;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function appendAuditLog(
  db: MockDatabase,
  entry: {
    actorId: string;
    actorName: string;
    actorRole: UserRole;
    action: AuditActionType;
    targetType: string;
    targetId: string;
    summary: string;
    details?: string;
  }
): AuditLog {
  const log: AuditLog = {
    id: generateId('aud'),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(log);
  return log;
}

/** Light async simulation so TanStack Query loading/mutation states behave authentically. */
export async function simulateLatency<T>(fn: () => T, delayMs = 35): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return fn();
}

export function computeEffectiveCommissionRate(
  db: MockDatabase,
  vendorId: string,
  categoryId?: string
): number {
  const vendor = db.vendors.find((v) => v.id === vendorId);
  if (vendor && typeof vendor.commissionRateOverride === 'number') {
    return vendor.commissionRateOverride;
  }
  if (categoryId && typeof db.settings.categoryCommissionOverrides[categoryId] === 'number') {
    return db.settings.categoryCommissionOverrides[categoryId];
  }
  return db.settings.defaultCommissionRate;
}
