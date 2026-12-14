import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { verifyMidtransSignature } from "@/lib/midtrans";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderId = String(body.order_id || "");
    const statusCode = String(body.status_code || "");
    const grossAmount = String(body.gross_amount || "");
    const signatureKey = String(body.signature_key || "");
    const transactionStatus = String(body.transaction_status || "");

    const valid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!valid) {
      return NextResponse.json(
        { error: "Signature Midtrans tidak valid." },
        { status: 403 }
      );
    }

    const sub = await dbGet<{ id: string; user_id: string; plan: string }>(
      "SELECT id, user_id, plan FROM subscriptions WHERE id = ?",
      [orderId]
    );

    if (!sub) {
      return NextResponse.json(
        { error: "Transaksi langganan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (transactionStatus === "settlement" || transactionStatus === "capture") {
      await dbRun("UPDATE subscriptions SET status = 'Lunas' WHERE id = ?", [
        sub.id,
      ]);
      await dbRun("UPDATE users SET plan = ? WHERE id = ?", [
        sub.plan,
        sub.user_id,
      ]);
    } else if (
      transactionStatus === "cancel" ||
      transactionStatus === "deny" ||
      transactionStatus === "expire"
    ) {
      await dbRun("UPDATE subscriptions SET status = 'Gagal' WHERE id = ?", [
        sub.id,
      ]);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses webhook pembayaran." },
      { status: 500 }
    );
  }
}
