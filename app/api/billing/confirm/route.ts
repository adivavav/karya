import { NextResponse } from "next/server";

/**
 * Manual self-confirmation is permanently disabled.
 * Premium activation strictly requires verified Midtrans payment via /api/billing/webhook or /api/billing/status.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Konfirmasi manual dinonaktifkan. Paket Premium hanya aktif setelah pembayaran terverifikasi oleh Midtrans.",
    },
    { status: 410 }
  );
}
