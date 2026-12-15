import Redis from "ioredis";

/**
 * Small fail-open Redis helper with a fast in-process L1 cache.
 *
 * Redis is optional: when REDIS_URL is unset (or the server is unreachable),
 * every helper quietly behaves like a cache miss so the app keeps working
 * against PostgreSQL alone.
 *
 * Remote Redis providers can have noticeable round-trip latency and small
 * memory limits (for example a 30 MB free tier), so:
 * - reads are served from a tiny bounded in-process cache first,
 * - oversized values are never written to Redis,
 * - Redis TTLs and local cache entries are both bounded.
 */

type MemoryEntry = {
  value: unknown;
  expiresAt: number;
  bytes: number;
};

type CacheGlobal = typeof globalThis & {
  __doxRedis?: Redis;
  __doxRedisUrl?: string;
  __doxMemory?: Map<string, MemoryEntry>;
  __doxMemoryBytes?: number;
};

const globalForCache = globalThis as CacheGlobal;

const MEMORY_TTL_CAP_SECONDS = 30;
const MEMORY_PROMOTE_TTL_SECONDS = 20;
const MEMORY_MAX_BYTES = 6 * 1024 * 1024;
const MEMORY_MAX_ENTRIES = 1000;
const REDIS_MAX_VALUE_BYTES = 24 * 1024;
const REDIS_TTL_CAP_SECONDS = 300;

function redisUrl() {
  return process.env.REDIS_URL?.trim() || null;
}

function memoryMap(): Map<string, MemoryEntry> {
  if (!globalForCache.__doxMemory) {
    globalForCache.__doxMemory = new Map();
    globalForCache.__doxMemoryBytes = 0;
  }
  return globalForCache.__doxMemory;
}

function removeMemory(key: string) {
  const map = memoryMap();
  const existing = map.get(key);
  if (!existing) return;
  map.delete(key);
  globalForCache.__doxMemoryBytes = Math.max(
    0,
    (globalForCache.__doxMemoryBytes ?? 0) - existing.bytes,
  );
}

function memoryGet<T>(key: string): T | null {
  const map = memoryMap();
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    removeMemory(key);
    return null;
  }
  // Refresh recency for simple LRU eviction.
  map.delete(key);
  map.set(key, entry);
  return entry.value as T;
}

function memorySet(key: string, value: unknown, bytes: number, ttlSeconds: number) {
  if (bytes > MEMORY_MAX_BYTES / 4) return;
  removeMemory(key);
  const map = memoryMap();
  const ttl = Math.max(1, Math.min(ttlSeconds, MEMORY_TTL_CAP_SECONDS));
  map.set(key, {
    value,
    expiresAt: Date.now() + ttl * 1000,
    bytes,
  });
  globalForCache.__doxMemoryBytes = (globalForCache.__doxMemoryBytes ?? 0) + bytes;

  while (
    map.size > MEMORY_MAX_ENTRIES ||
    (globalForCache.__doxMemoryBytes ?? 0) > MEMORY_MAX_BYTES
  ) {
    const oldest = map.keys().next().value as string | undefined;
    if (!oldest) break;
    removeMemory(oldest);
  }
}

function getClient(): Redis | null {
  const url = redisUrl();
  if (!url) return null;

  if (globalForCache.__doxRedis && globalForCache.__doxRedisUrl !== url) {
    globalForCache.__doxRedis.disconnect();
    delete globalForCache.__doxRedis;
  }

  if (!globalForCache.__doxRedis) {
    const client = new Redis(url, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      connectTimeout: 1500,
      commandTimeout: 2000,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });
    // Connection errors are expected when Redis is down; fail open on reads/writes.
    client.on("error", () => {});
    globalForCache.__doxRedis = client;
    globalForCache.__doxRedisUrl = url;
  }

  return globalForCache.__doxRedis;
}

async function readyClient(): Promise<Redis | null> {
  const client = getClient();
  if (!client) return null;
  try {
    if (client.status === "wait") await client.connect();
    if (client.status === "ready") return client;
    if (client.status === "end") {
      delete globalForCache.__doxRedis;
      globalForCache.__doxRedisUrl = undefined;
    }
    return null;
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const local = memoryGet<T>(key);
  if (local !== null) return local;

  const client = await readyClient();
  if (!client) return null;
  try {
    const raw = await client.get(key);
    if (raw == null) return null;
    const parsed = JSON.parse(raw) as T;
    memorySet(key, parsed, Buffer.byteLength(raw), MEMORY_PROMOTE_TTL_SECONDS);
    return parsed;
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds: number,
): Promise<void> {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) return;
  const bytes = Buffer.byteLength(serialized);
  memorySet(key, value, bytes, ttlSeconds);

  // Keep the remote free-tier cache lean: skip large documents/lists/embeds.
  if (bytes > REDIS_MAX_VALUE_BYTES) return;

  const client = await readyClient();
  if (!client) return;
  try {
    const ttl = Math.max(1, Math.min(ttlSeconds, REDIS_TTL_CAP_SECONDS));
    await client.set(key, serialized, "EX", ttl);
  } catch {
    // ignore cache failures
  }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  for (const key of keys) removeMemory(key);

  const client = await readyClient();
  if (!client) return;
  try {
    await client.del(...keys);
  } catch {
    // ignore cache failures
  }
}
