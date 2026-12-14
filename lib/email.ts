export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export interface SendEmailResult {
  sent: boolean;
  provider: "resend" | "local-preview";
  messageId?: string;
  error?: string;
}

/**
 * Sends transactional email via Resend API when RESEND_API_KEY is configured.
 * Falls back cleanly to a non-crashing local preview response when no key is set yet.
 */
export async function sendTransactionalEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "KARYA <onboarding@resend.dev>";

  if (!apiKey) {
    return {
      sent: false,
      provider: "local-preview",
      error: "RESEND_API_KEY belum dikonfigurasi di environment server.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });

    const data = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) {
      return {
        sent: false,
        provider: "resend",
        error: data.message || "Gagal mengirim email melalui Resend.",
      };
    }

    return {
      sent: true,
      provider: "resend",
      messageId: data.id,
    };
  } catch {
    return {
      sent: false,
      provider: "resend",
      error: "Koneksi ke layanan email Resend gagal.",
    };
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildInvoiceEmailHtml(params: {
  senderName: string;
  senderEmail: string;
  clientName: string;
  invoiceNumber: string;
  projectTitle: string;
  amountFormatted: string;
  dueDate: string;
  bankInfo?: string;
}) {
  const senderName = escapeHtml(params.senderName);
  const senderEmail = escapeHtml(params.senderEmail);
  const clientName = escapeHtml(params.clientName);
  const invoiceNumber = escapeHtml(params.invoiceNumber);
  const projectTitle = escapeHtml(params.projectTitle);
  const amountFormatted = escapeHtml(params.amountFormatted);
  const dueDate = escapeHtml(params.dueDate);
  const bankInfo = params.bankInfo ? escapeHtml(params.bankInfo) : "";

  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #111111; padding: 24px; border: 1px solid #e5e3dd; border-radius: 12px;">
      <p style="font-size: 12px; letter-spacing: 0.14em; color: #2E4BFF; text-transform: uppercase; margin: 0;">INVOICE TAGIHAN</p>
      <h1 style="font-size: 24px; margin: 8px 0 16px;">${invoiceNumber}</h1>
      <p style="font-size: 14px; line-height: 1.6;">Halo <strong>${clientName}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.6;">Berikut rincian tagihan untuk pengerjaan <strong>${projectTitle}</strong>:</p>
      <div style="background: #EDECE8; padding: 16px; border-radius: 10px; margin: 16px 0;">
        <p style="margin: 0; font-size: 12px; color: #4A4A46;">TOTAL TAGIHAN</p>
        <p style="margin: 4px 0 8px; font-size: 22px; font-weight: 700;">${amountFormatted}</p>
        <p style="margin: 0; font-size: 13px;">Jatuh tempo: <strong>${dueDate}</strong></p>
        ${
          bankInfo
            ? `<p style="margin: 8px 0 0; font-size: 13px;">Pembayaran via: <strong>${bankInfo}</strong></p>`
            : ""
        }
      </div>
      <p style="font-size: 13px; color: #4A4A46;">Terima kasih atas kerja samanya.<br/>${senderName} (${senderEmail})</p>
    </div>
  `;
}

export function buildPasswordResetHtml(params: {
  userName: string;
  resetUrl: string;
}) {
  const userName = escapeHtml(params.userName);
  const safeUrl = escapeHtml(params.resetUrl);
  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 540px; margin: 0 auto; color: #111111; padding: 24px; border: 1px solid #e5e3dd; border-radius: 12px;">
      <p style="font-size: 12px; letter-spacing: 0.14em; color: #2E4BFF; text-transform: uppercase; margin: 0;">KARYA WORKSPACE</p>
      <h1 style="font-size: 22px; margin: 8px 0 14px;">Atur Ulang Kata Sandi</h1>
      <p style="font-size: 14px; line-height: 1.6;">Halo ${userName}, klik tombol di bawah untuk membuat kata sandi baru (tautan berlaku selama 1 jam):</p>
      <p style="margin: 20px 0;">
        <a href="${safeUrl}" style="display: inline-block; background: #111111; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">Reset Kata Sandi</a>
      </p>
      <p style="font-size: 12px; color: #4A4A46;">Jika Anda tidak meminta pengaturan ulang kata sandi, abaikan email ini.</p>
    </div>
  `;
}
