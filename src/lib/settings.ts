import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { queryOne } from "./db";
import { cacheDel, cacheGet, cacheSet } from "./cache";
import {
  AI_PROVIDER_IDS,
  defaultModelFor,
  isAiProviderId,
  type AiProviderId,
} from "./ai/providers";

export type UserAiSettings = {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  updatedAt: number;
};

type UserAiSettingsRow = {
  user_id: string;
  ai_provider: string;
  ai_api_key: string;
  ai_model: string;
  updated_at: number | string;
};

const SETTINGS_TTL_SECONDS = 300;
const settingsCacheKey = (userId: string) => `dox:ai-settings:${userId}`;
const defaultProvider = (): AiProviderId => AI_PROVIDER_IDS[0];

function encryptionKey() {
  const secret =
    process.env.SETTINGS_ENCRYPTION_KEY?.trim() ||
    process.env.DATABASE_URL ||
    "dox-development-secret";
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptSecret(stored: string): string {
  if (!stored) return "";
  if (!stored.startsWith("v1.")) return stored;
  try {
    const [, ivRaw, tagRaw, dataRaw] = stored.split(".");
    if (!ivRaw || !tagRaw || !dataRaw) return "";
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivRaw, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataRaw, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskApiKey(key: string): string {
  if (!key) return "";
  if (key.length <= 6) return "••••••";
  return `${"•".repeat(6)}${key.slice(-4)}`;
}

type CachedAiSettings = UserAiSettings | { unconfigured: true };

function isUnconfigured(
  value: CachedAiSettings,
): value is { unconfigured: true } {
  return "unconfigured" in value;
}

export async function getUserAiSettings(
  userId: string,
): Promise<UserAiSettings | null> {
  const cacheKey = settingsCacheKey(userId);
  const cached = await cacheGet<CachedAiSettings>(cacheKey);
  if (cached) {
    if (isUnconfigured(cached)) return null;
    if (isAiProviderId(cached.provider)) return cached;
  }

  const row = await queryOne<UserAiSettingsRow>(
    "SELECT * FROM user_settings WHERE user_id = $1",
    [userId],
  );
  if (!row || !isAiProviderId(row.ai_provider)) {
    // Cache the empty state briefly so every AI status/page request does not
    // pay a remote Redis round-trip for an account without a provider.
    await cacheSet(cacheKey, { unconfigured: true }, 60);
    return null;
  }

  const settings: UserAiSettings = {
    provider: row.ai_provider,
    apiKey: row.ai_api_key ? decryptSecret(row.ai_api_key) : "",
    model: row.ai_model ?? "",
    updatedAt: Number(row.updated_at),
  };
  await cacheSet(cacheKey, settings, SETTINGS_TTL_SECONDS);
  return settings;
}

export async function saveUserAiSettings(
  userId: string,
  input: {
    provider: AiProviderId;
    apiKey: string;
    model: string;
  },
): Promise<UserAiSettings> {
  const now = Date.now();
  const provider = input.provider;
  const model = input.model.trim().slice(0, 120) || defaultModelFor(provider);
  const apiKey = input.apiKey.trim();
  const encryptedKey = encryptSecret(apiKey);

  await queryOne<UserAiSettingsRow>(
    `INSERT INTO user_settings (user_id, ai_provider, ai_api_key, ai_model, updated_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET
       ai_provider = EXCLUDED.ai_provider,
       ai_api_key = EXCLUDED.ai_api_key,
       ai_model = EXCLUDED.ai_model,
       updated_at = EXCLUDED.updated_at
     RETURNING *`,
    [userId, provider, encryptedKey, model, now],
  );

  await cacheDel(settingsCacheKey(userId));
  return { provider, apiKey, model, updatedAt: now };
}

export type PublicAiSettings = {
  provider: AiProviderId;
  model: string;
  hasKey: boolean;
  keyPreview: string;
  defaultModel: string;
  updatedAt: number | null;
};

export function toPublicAiSettings(
  settings: UserAiSettings | null,
): PublicAiSettings {
  const provider =
    settings && isAiProviderId(settings.provider)
      ? settings.provider
      : defaultProvider();
  const apiKey = settings?.apiKey ?? "";
  return {
    provider,
    model: settings?.model ?? "",
    hasKey: Boolean(apiKey),
    keyPreview: maskApiKey(apiKey),
    defaultModel: defaultModelFor(provider),
    updatedAt: settings?.updatedAt ?? null,
  };
}

export async function getPublicAiSettings(
  userId: string,
): Promise<PublicAiSettings> {
  return toPublicAiSettings(await getUserAiSettings(userId));
}
