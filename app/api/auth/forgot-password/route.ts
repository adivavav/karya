import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { buildPasswordResetHtml, sendTransactionalEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const limit = checkRateLimit(`forgot:${ip}:${email}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan reset kata sandi. Coba lagi nanti." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const user = await dbGet<{ id: string; name: string; email: string }>(
      "SELECT id, name, email FROM users WHERE email = ?",
      [email]
    );

    if (!user) {
      return NextResponse.json({
        ok: true,
        message:
          "Jika email terdaftar, tautan reset kata sandi telah diproses.",
      });
    }

    const token = crypto.randomBytes(24).toString("hex");
    const now = new Date();
    const expires = new Date(now.getTime() + 60 * 60 * 1000);

    await dbRun(
      "INSERT INTO password_resets (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      [token, user.id, expires.toISOString(), now.toISOString()]
    );

    const origin =
      process.env.APP_URL?.trim() || new URL(request.url).origin;
    const resetUrl = `${origin}/auth?mode=reset&token=${token}`;

    const mailRes = await sendTransactionalEmail({
      to: user.email,
      subject: "Atur Ulang Kata Sandi KARYA",
      html: buildPasswordResetHtml({ userName: user.name, resetUrl }),
    });

    const isDev = process.env.NODE_ENV !== "production";

    return NextResponse.json({
      ok: true,
      emailSent: mailRes.sent,
      provider: mailRes.provider,
      previewResetUrl:
        isDev && mailRes.provider === "local-preview" ? resetUrl : undefined,
      message: mailRes.sent
        ? "Tautan reset kata sandi telah dikirim ke email Anda."
        : isDev
        ? "Token reset dibuat (mode lokal). Gunakan tautan reset di bawah atau konfigurasikan RESEND_API_KEY."
        : "Permintaan reset kata sandi telah dicatat. Pastikan RESEND_API_KEY terkonfigurasi agar tautan terkirim ke email Anda.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses permintaan reset kata sandi." },
      { status: 500 }
    );
  }
}
