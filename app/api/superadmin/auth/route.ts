import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  createSuperAdminSession,
  destroySuperAdminSession,
  getSuperAdminSession,
  isSuperAdminConfigured,
  verifySuperAdminCredentials,
} from "@/lib/superadmin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private, max-age=0",
};

export async function GET() {
  const session = await getSuperAdminSession();
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      configured: isSuperAdminConfigured(),
      email: session?.email || null,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`sa:login:${ip}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak percobaan login Superadmin. Coba lagi dalam beberapa menit.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSec),
          },
        }
      );
    }

    const body = await request.json();
    const email = String(body.email || "").trim();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi Superadmin wajib diisi." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const check = verifySuperAdminCredentials(email, password);
    if (!check.configured) {
      return NextResponse.json(
        {
          error:
            "Kredensial Superadmin belum dikonfigurasi di environment server (SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD_HASH, SUPERADMIN_SESSION_SECRET).",
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    if (!check.valid || !check.email) {
      return NextResponse.json(
        { error: "Email atau kata sandi Superadmin tidak valid." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await createSuperAdminSession(check.email);

    return NextResponse.json(
      { ok: true, email: check.email },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses autentikasi Superadmin." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE() {
  await destroySuperAdminSession();
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}
