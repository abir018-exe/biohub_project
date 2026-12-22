import type { PrismaClient as PrismaClientType } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function isWorkerdRuntime(): boolean {
  return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
}

function getPrismaConstructor(useWasm: boolean): new (options?: any) => PrismaClientType {
  if (!useWasm || process.env.NODE_ENV === 'development') {
    // Local Node.js (`next dev`, `next start`) and Vercel Node.js Functions
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('@prisma/client').PrismaClient;
  }
  // Cloudflare Workers (`workerd` via OpenNext) uses Prisma's WASM engine + driverAdapters
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('@prisma/client/wasm').PrismaClient;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientType | undefined;
};

const requestScopedClients = new WeakMap<object, PrismaClientType>();

function createPrismaClient(connectionString: string, isHyperdrive: boolean): PrismaClientType {
  const useWasm = isWorkerdRuntime();
  const PrismaClientCtor = getPrismaConstructor(useWasm);

  if (!useWasm) {
    return new PrismaClientCtor({
      ...(connectionString ? { datasources: { db: { url: connectionString } } } : {}),
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
  }

  const useRelaxedSsl =
    !isHyperdrive &&
    (connectionString.includes('supabase.com') || connectionString.includes('sslmode=require'));

  const pool = new Pool({
    connectionString,
    max: 2,
    ...(useRelaxedSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClientCtor({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export function getDb(): PrismaClientType {
  try {
    const cf = getCloudflareContext();
    const env = cf.env as unknown as Record<string, any>;
    const hyperdrive = env?.HYPERDRIVE;

    if (cf.ctx && typeof cf.ctx === 'object') {
      const cached = requestScopedClients.get(cf.ctx);
      if (cached) return cached;

      const connStr = hyperdrive?.connectionString || env?.DATABASE_URL || process.env.DATABASE_URL || '';
      const client = createPrismaClient(connStr, Boolean(hyperdrive?.connectionString));
      requestScopedClients.set(cf.ctx, client);
      return client;
    }
  } catch {
    // Outside Cloudflare request context (e.g. `next dev`, `next build`, CLI scripts)
  }

  if (!globalForPrisma.prisma) {
    const connStr = process.env.DATABASE_URL || '';
    globalForPrisma.prisma = createPrismaClient(connStr, false);
  }
  return globalForPrisma.prisma;
}

// Proxy preserves `import { prisma } from '@/lib/db'` across all routes while resolving per-request in Workers
export const prisma: PrismaClientType = new Proxy({} as PrismaClientType, {
  get(_target, prop, receiver) {
    const client = getDb();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

export default prisma;
