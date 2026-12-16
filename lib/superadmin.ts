import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SUPERADMIN_COOKIE = "karya_sa_sid";
const SUPERADMIN_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours short-lived session

interface SuperAdminTokenPayload {
  email: string;
  exp: number;
  nonce: string;
}

function getSuperAdminConfig() {
  const rawEmail =
    process.env.SUPERADMIN_EMAIL?.trim() ||
    process.env.SUPERADMIN_EMAILS?.trim() ||
    "";
  const emails = rawEmail
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const plainPassword = process.env.SUPERADMIN_PASSWORD?.trim() || "";
  const passwordHash = process.env.SUPERADMIN_PASSWORD_HASH?.trim() || "";
  if (emails.length === 0 || (!plainPassword && !passwordHash)) {
    return null;
  }

  // Derive a dedicated HMAC session secret automatically if SUPERADMIN_SESSION_SECRET is omitted.
  // Rotating SUPERADMIN_PASSWORD automatically invalidates all previous Superadmin sessions.
  const sessionSecret =
    process.env.SUPERADMIN_SESSION_SECRET?.trim() ||
    crypto
      .createHmac("sha256", "karya-superadmin-session-key-v1")
      .update(`${emails.join(",")}:${plainPassword || passwordHash}`)
      .digest("hex");

  return { emails, plainPassword, passwordHash, sessionSecret };
}

function timingSafeEqualsSha256(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function isSuperAdminConfigured(): boolean {
  return getSuperAdminConfig() !== null;
}

export function verifySuperAdminCredentials(
  emailInput: string,
  passwordInput: string
): { valid: boolean; configured: boolean; email?: string } {
  const cfg = getSuperAdminConfig();
  if (!cfg) {
    return { valid: false, configured: false };
  }

  const normalizedEmail = emailInput.trim().toLowerCase();
  let matchedEmail = "";
  for (const allowed of cfg.emails) {
    if (timingSafeEqualsSha256(normalizedEmail, allowed)) {
      matchedEmail = allowed;
    }
  }
  const emailMatch = matchedEmail.length > 0;

  let passwordMatch = false;
  if (cfg.plainPassword) {
    passwordMatch = timingSafeEqualsSha256(passwordInput, cfg.plainPassword);
  } else if (cfg.passwordHash) {
    const [salt, keyHex] = cfg.passwordHash.split(":");
    if (salt && keyHex) {
      try {
        const derived = crypto.scryptSync(passwordInput, salt, 64);
        const keyBuf = Buffer.from(keyHex, "hex");
        passwordMatch =
          derived.length === keyBuf.length &&
          crypto.timingSafeEqual(derived, keyBuf);
      } catch {
        passwordMatch = false;
      }
    }
  }

  if (!emailMatch || !passwordMatch) {
    return { valid: false, configured: true };
  }

  return { valid: true, configured: true, email: matchedEmail };
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export async function createSuperAdminSession(email: string): Promise<void> {
  const cfg = getSuperAdminConfig();
  if (!cfg) {
    throw new Error("Superadmin belum dikonfigurasi.");
  }

  const payload: SuperAdminTokenPayload = {
    email: email.toLowerCase(),
    exp: Date.now() + SUPERADMIN_TTL_MS,
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64, cfg.sessionSecret);
  const token = `${payloadB64}.${sig}`;

  const cookieStore = await cookies();
  cookieStore.set(SUPERADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.COOKIE_SECURE === "true" || process.env.VERCEL === "1",
    path: "/",
    expires: new Date(payload.exp),
  });
}

export async function destroySuperAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SUPERADMIN_COOKIE);
}

export async function getSuperAdminSession(): Promise<{ email: string } | null> {
  const cfg = getSuperAdminConfig();
  if (!cfg) return null;

  const cookieStore = await cookies();
  const raw = cookieStore.get(SUPERADMIN_COOKIE)?.value;
  if (!raw) return null;

  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) return null;

  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64, cfg.sessionSecret);
  const sigBufA = Buffer.from(sig, "utf8");
  const sigBufB = Buffer.from(expectedSig, "utf8");
  if (
    sigBufA.length !== sigBufB.length ||
    !crypto.timingSafeEqual(sigBufA, sigBufB)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as SuperAdminTokenPayload;

    if (!parsed.email || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    if (!cfg.emails.includes(parsed.email.toLowerCase())) return null;

    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function requireSuperAdmin(): Promise<
  | { ok: true; admin: { email: string } }
  | { ok: false; status: 401; error: string }
> {
  const session = await getSuperAdminSession();
  if (!session) {
    return {
      ok: false,
      status: 401,
      error: "Autentikasi Superadmin diperlukan.",
    };
  }
  return { ok: true, admin: session };
}
