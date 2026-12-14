import { NextRequest, NextResponse } from "next/server";
import { dbGet } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createSession, verifyPassword } from "@/lib/serverAuth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const limit = checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const row = await dbGet<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      niche: string;
      plan: string;
      business_name: string;
      bank_info: string;
      business_address: string;
      tax_rate: number;
      created_at: string;
    }>(
      `SELECT id, name, email, password_hash, niche, plan,
              business_name, bank_info, business_address, tax_rate, created_at
       FROM users WHERE email = ?`,
      [email]
    );

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak cocok." },
        { status: 401 }
      );
    }

    await createSession(row.id);

    return NextResponse.json({
      user: {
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
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal masuk ke akun. Coba lagi." },
      { status: 500 }
    );
  }
}
