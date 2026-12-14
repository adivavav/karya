import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { hashPassword } from "@/lib/serverAuth";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan reset. Coba lagi nanti." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const body = await request.json();
    const token = String(body.token || "").trim();
    const newPassword = String(body.password || "");

    if (!token || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Token reset wajib valid dan kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const resetRow = await dbGet<{
      token: string;
      user_id: string;
      expires_at: string;
    }>("SELECT token, user_id, expires_at FROM password_resets WHERE token = ?", [
      token,
    ]);

    if (!resetRow || new Date(resetRow.expires_at).getTime() < Date.now()) {
      if (resetRow) {
        await dbRun("DELETE FROM password_resets WHERE token = ?", [token]);
      }
      return NextResponse.json(
        { error: "Tautan reset kata sandi tidak valid atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(newPassword);
    await dbRun("UPDATE users SET password_hash = ? WHERE id = ?", [
      passwordHash,
      resetRow.user_id,
    ]);
    await dbRun("DELETE FROM password_resets WHERE token = ?", [token]);
    await dbRun("DELETE FROM sessions WHERE user_id = ?", [resetRow.user_id]);

    return NextResponse.json({
      ok: true,
      message: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui kata sandi." },
      { status: 500 }
    );
  }
}
