import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PREMIUM_PROMO_ACTIVE } from "@/lib/auth";
import { dbGet, dbRun } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createSession, hashPassword, type PlanTier } from "@/lib/serverAuth";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pendaftaran dari perangkat ini. Coba lagi nanti." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const niche = String(body.niche || "tech").trim();
    const requestedPlan: PlanTier = body.plan === "premium" ? "premium" : "free";
    const promoActivated = requestedPlan === "premium" && PREMIUM_PROMO_ACTIVE;
    const initialPlan: PlanTier = promoActivated ? "premium" : "free";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap atau nama studio minimal 2 karakter." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi minimal 6 karakter." },
        { status: 400 }
      );
    }

    const exists = await dbGet<{ id: string }>(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (exists) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk dengan akun Anda." },
        { status: 409 }
      );
    }

    const id = `usr-${crypto.randomBytes(8).toString("hex")}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    await dbRun(
      `INSERT INTO users (id, name, email, password_hash, niche, plan, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, name, email, passwordHash, niche, initialPlan, now]
    );

    const subId = promoActivated
      ? `PROMO-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
      : `SUB-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    await dbRun(
      `INSERT INTO subscriptions (id, user_id, plan, amount, payment_method, status, created_at)
       VALUES (?, ?, ?, 0, ?, ?, ?)`,
      [
        subId,
        id,
        initialPlan,
        promoActivated ? "Promo Peluncuran (Rp 0)" : "Gratis",
        promoActivated ? "Aktif (Promo)" : "Aktif",
        now,
      ]
    );

    await createSession(id);

    return NextResponse.json(
      {
        checkoutRequired: requestedPlan === "premium" && !promoActivated,
        promoActivated,
        user: {
          id,
          name,
          email,
          niche,
          plan: initialPlan,
          businessName: "",
          bankInfo: "",
          businessAddress: "",
          taxRate: 10,
          createdAt: now,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran akun. Coba lagi." },
      { status: 500 }
    );
  }
}
