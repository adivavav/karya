import crypto from "node:crypto";

export interface MidtransCheckoutResult {
  configured: boolean;
  redirectUrl?: string;
  snapToken?: string;
  error?: string;
}

export interface MidtransStatusResult {
  configured: boolean;
  transactionStatus?: string;
  paymentType?: string;
  error?: string;
}

function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() || "";
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return {
    serverKey,
    isProd,
    snapUrl: isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    apiBaseUrl: isProd
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2",
  };
}

export async function createMidtransCheckout(params: {
  orderId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  finishUrl: string;
}): Promise<MidtransCheckoutResult> {
  const { serverKey, snapUrl } = getMidtransConfig();
  if (!serverKey) {
    return {
      configured: false,
      error:
        "Midtrans belum dikonfigurasi. Tambahkan MIDTRANS_SERVER_KEY di file .env.local untuk memproses pembayaran nyata.",
    };
  }

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

  try {
    const res = await fetch(snapUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: params.orderId,
          gross_amount: params.amount,
        },
        item_details: [
          {
            id: "karya-premium-monthly",
            price: params.amount,
            quantity: 1,
            name: "KARYA Paket Premium (1 Bulan)",
          },
        ],
        customer_details: {
          first_name: params.customerName,
          email: params.customerEmail,
        },
        callbacks: {
          finish: params.finishUrl,
        },
      }),
    });

    const data = (await res.json()) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    };

    if (!res.ok || !data.redirect_url) {
      return {
        configured: true,
        error:
          data.error_messages?.join(", ") ||
          "Gagal membuat transaksi pembayaran Midtrans.",
      };
    }

    return {
      configured: true,
      snapToken: data.token,
      redirectUrl: data.redirect_url,
    };
  } catch {
    return {
      configured: true,
      error: "Koneksi ke server Midtrans gagal.",
    };
  }
}

export async function getMidtransTransactionStatus(
  orderId: string
): Promise<MidtransStatusResult> {
  const { serverKey, apiBaseUrl } = getMidtransConfig();
  if (!serverKey) {
    return {
      configured: false,
      error: "MIDTRANS_SERVER_KEY belum dikonfigurasi.",
    };
  }

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

  try {
    const res = await fetch(
      `${apiBaseUrl}/${encodeURIComponent(orderId)}/status`,
      {
        headers: {
          Accept: "application/json",
          Authorization: authHeader,
        },
      }
    );
    const data = (await res.json()) as {
      transaction_status?: string;
      payment_type?: string;
      status_message?: string;
    };

    if (!res.ok) {
      return {
        configured: true,
        error: data.status_message || "Gagal memeriksa status pembayaran Midtrans.",
      };
    }

    return {
      configured: true,
      transactionStatus: data.transaction_status,
      paymentType: data.payment_type,
    };
  } catch {
    return {
      configured: true,
      error: "Koneksi ke API status Midtrans gagal.",
    };
  }
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const { serverKey } = getMidtransConfig();
  if (!serverKey) return false;

  const expected = crypto
    .createHash("sha512")
    .update(
      `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`
    )
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signatureKey || "", "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
