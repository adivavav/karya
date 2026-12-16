import crypto from "node:crypto";
import { cookies } from "next/headers";
import { dbGet, dbRun } from "@/lib/db";
import { isSuperAdminEmail } from "@/lib/superadmin";

export type PlanTier = "free" | "premium";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  niche: string;
  plan: PlanTier;
  businessName: string;
  bankInfo: string;
  businessAddress: string;
  taxRate: number;
  createdAt: string;
  isSuperAdmin: boolean;
}

export const SESSION_COOKIE = "karya_sid";
const SESSION_DAYS = 14;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await dbRun(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    [token, userId, expires.toISOString(), now.toISOString()]
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true" || process.env.VERCEL === "1",
    path: "/",
    expires,
  });

  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await dbRun("DELETE FROM sessions WHERE token = ?", [token]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await dbGet<{
    id: string;
    name: string;
    email: string;
    niche: string;
    plan: string;
    business_name: string;
    bank_info: string;
    business_address: string;
    tax_rate: number;
    created_at: string;
    expires_at: string;
  }>(
    `SELECT u.id, u.name, u.email, u.niche, u.plan,
            u.business_name, u.bank_info, u.business_address, u.tax_rate,
            u.created_at, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    [token]
  );

  if (!row) return null;

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await dbRun("DELETE FROM sessions WHERE token = ?", [token]);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    niche: row.niche,
    plan: row.plan === "premium" ? "premium" : "free",
    businessName: row.business_name || "",
    bankInfo: row.bank_info || "",
    businessAddress: row.business_address || "",
    taxRate: typeof row.tax_rate === "number" ? row.tax_rate : 10,
    createdAt: row.created_at,
    isSuperAdmin: isSuperAdminEmail(row.email),
  };
}
