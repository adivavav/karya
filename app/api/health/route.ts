import { NextResponse } from "next/server";
import { dbGet, getDatabaseDriver } from "@/lib/db";

export async function GET() {
  try {
    const ping = await dbGet<{ ok: number }>("SELECT 1 AS ok");
    return NextResponse.json({
      status: "ok",
      database: getDatabaseDriver(),
      dbConnected: ping?.ok === 1,
      integrations: {
        midtransConfigured: Boolean(process.env.MIDTRANS_SERVER_KEY?.trim()),
        midtransProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
        resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
        cookieSecure:
          process.env.COOKIE_SECURE === "true" || process.env.VERCEL === "1",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        database: getDatabaseDriver(),
        error:
          process.env.NODE_ENV !== "production" && err instanceof Error
            ? err.message
            : "Database check failed",
      },
      { status: 500 }
    );
  }
}
