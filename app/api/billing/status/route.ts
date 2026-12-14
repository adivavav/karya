import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { getSessionUser } from "@/lib/serverAuth";
import { getMidtransTransactionStatus } from "@/lib/midtrans";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const orderId = (searchParams.get("orderId") || "").trim();
  if (!orderId) {
    return NextResponse.json({ error: "orderId wajib diisi." }, { status: 400 });
  }

  const sub = await dbGet<{
    id: string;
    user_id: string;
    plan: string;
    amount: number;
    paymentMethod: string;
    status: string;
    createdAt: string;
  }>(
    `SELECT id, user_id, plan, amount, payment_method AS paymentMethod, status, created_at AS createdAt
     FROM subscriptions WHERE id = ? AND user_id = ?`,
    [orderId, user.id]
  );

  if (!sub) {
    return NextResponse.json(
      { error: "Transaksi tidak ditemukan." },
      { status: 404 }
    );
  }

  if (sub.status === "Lunas") {
    return NextResponse.json({
      paid: true,
      user: { ...user, plan: "premium" },
      subscription: sub,
    });
  }

  const statusRes = await getMidtransTransactionStatus(orderId);
  if (!statusRes.configured || statusRes.error) {
    return NextResponse.json(
      { error: statusRes.error || "Gagal memeriksa status Midtrans." },
      { status: statusRes.configured ? 502 : 503 }
    );
  }

  const txStatus = statusRes.transactionStatus || "pending";
  if (txStatus === "settlement" || txStatus === "capture") {
    await dbRun(
      "UPDATE subscriptions SET status = 'Lunas', payment_method = ? WHERE id = ?",
      [statusRes.paymentType || sub.paymentMethod, sub.id]
    );
    await dbRun("UPDATE users SET plan = 'premium' WHERE id = ?", [user.id]);

    return NextResponse.json({
      paid: true,
      transactionStatus: txStatus,
      user: { ...user, plan: "premium" },
      subscription: { ...sub, status: "Lunas" },
    });
  }

  if (txStatus === "cancel" || txStatus === "deny" || txStatus === "expire") {
    await dbRun("UPDATE subscriptions SET status = 'Gagal' WHERE id = ?", [sub.id]);
    return NextResponse.json({
      paid: false,
      transactionStatus: txStatus,
      message: "Pembayaran dibatalkan atau kedaluwarsa. Akun tetap di paket Gratis.",
    });
  }

  return NextResponse.json({
    paid: false,
    transactionStatus: txStatus,
    message: "Pembayaran masih berstatus menunggu di Midtrans.",
  });
}
