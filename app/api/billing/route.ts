import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PREMIUM_PROMO_ACTIVE } from "@/lib/auth";
import { dbRun } from "@/lib/db";
import { getSessionUser, type PlanTier } from "@/lib/serverAuth";
import { createMidtransCheckout } from "@/lib/midtrans";

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const plan: PlanTier = body.plan === "premium" ? "premium" : "free";
    const paymentMethod = String(body.paymentMethod || "Midtrans Snap").trim();
    const amount = plan === "premium" ? 99000 : 0;
    const now = new Date().toISOString();
    const subId = `SUB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    if (plan === "free") {
      await dbRun("UPDATE users SET plan = 'free' WHERE id = ?", [user.id]);
      await dbRun(
        `INSERT INTO subscriptions (id, user_id, plan, amount, payment_method, status, created_at)
         VALUES (?, ?, 'free', 0, 'Gratis', 'Aktif', ?)`,
        [subId, user.id, now]
      );

      return NextResponse.json({
        mode: "free",
        user: { ...user, plan: "free" },
        subscription: {
          id: subId,
          plan: "free",
          amount: 0,
          paymentMethod: "Gratis",
          status: "Aktif",
          createdAt: now,
        },
      });
    }

    // Launch Promo: activate Premium for Rp 0 (normal price Rp 99.000/bln)
    if (PREMIUM_PROMO_ACTIVE) {
      const promoId = `PROMO-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      await dbRun("UPDATE users SET plan = 'premium' WHERE id = ?", [user.id]);
      await dbRun(
        `INSERT INTO subscriptions (id, user_id, plan, amount, payment_method, status, created_at)
         VALUES (?, ?, 'premium', 0, 'Promo Peluncuran (Rp 0)', 'Aktif (Promo)', ?)`,
        [promoId, user.id, now]
      );

      return NextResponse.json({
        mode: "promo",
        user: { ...user, plan: "premium" },
        subscription: {
          id: promoId,
          plan: "premium",
          amount: 0,
          paymentMethod: "Promo Peluncuran (Rp 0)",
          status: "Aktif (Promo)",
          createdAt: now,
        },
      });
    }

    const origin = process.env.APP_URL?.trim() || new URL(request.url).origin;
    const finishUrl = `${origin}/workspace?order_id=${subId}`;

    const checkout = await createMidtransCheckout({
      orderId: subId,
      amount,
      customerName: user.name,
      customerEmail: user.email,
      finishUrl,
    });

    if (!checkout.configured) {
      return NextResponse.json(
        { code: "MIDTRANS_NOT_CONFIGURED", error: checkout.error },
        { status: 503 }
      );
    }

    if (checkout.error || !checkout.redirectUrl) {
      return NextResponse.json(
        { error: checkout.error || "Gagal membuat transaksi Midtrans." },
        { status: 502 }
      );
    }

    await dbRun(
      `INSERT INTO subscriptions (id, user_id, plan, amount, payment_method, status, created_at)
       VALUES (?, ?, 'premium', ?, ?, 'Menunggu Pembayaran', ?)`,
      [subId, user.id, amount, paymentMethod, now]
    );

    return NextResponse.json({
      mode: "midtrans",
      redirectUrl: checkout.redirectUrl,
      snapToken: checkout.snapToken,
      subscription: {
        id: subId,
        plan: "premium",
        amount,
        paymentMethod,
        status: "Menunggu Pembayaran",
        createdAt: now,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses tagihan pembayaran paket." },
      { status: 500 }
    );
  }
}
