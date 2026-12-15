import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import {
  hashPassword,
  hashToken,
  query,
  queryOne,
  rowToUser,
  verifyPassword,
  type PublicUser,
  type UserRow,
} from "./db";
import { cacheDel, cacheGet, cacheSet } from "./cache";

export const SESSION_COOKIE = "dox_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const SESSION_CACHE_TTL_SECONDS = 300;

export type AuthResult =
  | { ok: true; token: string; user: PublicUser }
  | { ok: false; error: string; status: number };

const sessionCacheKey = (tokenHash: string) => `dox:session:${tokenHash}`;

async function findUserByEmail(email: string) {
  return queryOne<UserRow>(
    "SELECT * FROM users WHERE lower(email) = lower($1)",
    [email.trim()],
  );
}

async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  await query(
    "INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES ($1, $2, $3, $4)",
    [hashToken(token), userId, now + SESSION_TTL_MS, now],
  );
  return token;
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<AuthResult> {
  if (!email || !password) {
    return { ok: false, error: "Email and password are required.", status: 400 };
  }
  const row = await findUserByEmail(email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return { ok: false, error: "Incorrect email or password.", status: 401 };
  }
  const token = await createSession(row.id);
  const user = rowToUser(row);
  return { ok: true, token, user };
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    return { ok: false, error: "Please enter your full name.", status: 400 };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address.", status: 400 };
  }
  if (password.length < 8) {
    return {
      ok: false,
      error: "Password must be at least 8 characters.",
      status: 400,
    };
  }
  if (await findUserByEmail(email)) {
    return {
      ok: false,
      error: "An account with this email already exists.",
      status: 409,
    };
  }

  const id = `usr_${randomBytes(8).toString("hex")}`;
  const colors = ["#F05D23", "#3F6B57", "#4A5BD8", "#B14D8E", "#8A6A3B"];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];
  const now = Date.now();

  try {
    await query(
      `INSERT INTO users (id, email, name, password_hash, role, avatar_color, created_at)
       VALUES ($1, $2, $3, $4, 'member', $5, $6)`,
      [id, email, name, hashPassword(password), avatarColor, now],
    );
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return {
        ok: false,
        error: "An account with this email already exists.",
        status: 409,
      };
    }
    throw error;
  }

  const row = await queryOne<UserRow>("SELECT * FROM users WHERE id = $1", [id]);
  const token = await createSession(id);
  return { ok: true, token, user: rowToUser(row!) };
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const cacheKey = sessionCacheKey(tokenHash);
  const cached = await cacheGet<PublicUser>(cacheKey);
  if (cached) return cached;

  const now = Date.now();
  const row = await queryOne<UserRow>(
    `SELECT u.* FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > $2`,
    [tokenHash, now],
  );
  if (!row) return null;
  const user = rowToUser(row);
  await cacheSet(cacheKey, user, SESSION_CACHE_TTL_SECONDS);
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const tokenHash = hashToken(token);
    await query("DELETE FROM sessions WHERE id = $1", [tokenHash]);
    await cacheDel(sessionCacheKey(tokenHash));
  }
  store.delete(SESSION_COOKIE);
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}

export function clearSessionCookie() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
