import { getSessionUser, type PublicUser } from "@/lib/serverAuth";

const DEFAULT_SUPERADMIN_EMAILS = [
  "syhtdiva2113@gmail.com",
  "syahtridiva@students.amikom.ac.id",
];

export function getSuperAdminEmails(): string[] {
  const raw = process.env.SUPERADMIN_EMAILS?.trim();
  if (!raw) return DEFAULT_SUPERADMIN_EMAILS;
  const parsed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_SUPERADMIN_EMAILS;
}

export function isSuperAdminEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  if (!clean) return false;
  return getSuperAdminEmails().includes(clean);
}

export async function requireSuperAdmin(): Promise<
  | { ok: true; user: PublicUser }
  | { ok: false; status: 401 | 403; error: string }
> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, status: 401, error: "Autentikasi diperlukan." };
  }
  if (!isSuperAdminEmail(user.email)) {
    return {
      ok: false,
      status: 403,
      error: "Akses ditolak. Halaman ini khusus Superadmin.",
    };
  }
  return { ok: true, user };
}
