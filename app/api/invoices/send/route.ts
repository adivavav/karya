import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { getSessionUser } from "@/lib/serverAuth";
import { buildInvoiceEmailHtml, sendTransactionalEmail } from "@/lib/email";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const invoiceId = String(body.invoiceId || "").trim();
    const recipientEmail = String(body.recipientEmail || "").trim().toLowerCase();

    if (!invoiceId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return NextResponse.json(
        { error: "ID invoice dan email penerima yang valid wajib diisi." },
        { status: 400 }
      );
    }

    const inv = await dbGet<{
      id: string;
      number: string;
      client: string;
      projectTitle: string;
      amount: number;
      dueDate: string;
      status: string;
    }>(
      `SELECT id, number, client, project_title AS projectTitle, amount, due_date AS dueDate, status
       FROM invoices WHERE id = ? AND user_id = ?`,
      [invoiceId, user.id]
    );

    if (!inv) {
      return NextResponse.json(
        { error: "Invoice tidak ditemukan." },
        { status: 404 }
      );
    }

    const html = buildInvoiceEmailHtml({
      senderName: user.businessName || user.name,
      senderEmail: user.email,
      clientName: inv.client,
      invoiceNumber: inv.number,
      projectTitle: inv.projectTitle,
      amountFormatted: formatRupiah(inv.amount),
      dueDate: inv.dueDate,
      bankInfo: user.bankInfo,
    });

    const mailRes = await sendTransactionalEmail({
      to: recipientEmail,
      subject: `Invoice ${inv.number} - ${inv.projectTitle}`,
      html,
    });

    if (inv.status === "Draft") {
      await dbRun(
        "UPDATE invoices SET status = 'Terkirim' WHERE id = ? AND user_id = ?",
        [inv.id, user.id]
      );
    }

    return NextResponse.json({
      ok: true,
      sent: mailRes.sent,
      provider: mailRes.provider,
      message: mailRes.sent
        ? `Invoice ${inv.number} berhasil dikirim ke ${recipientEmail}.`
        : `Invoice ${inv.number} ditandai Terkirim. Tambahkan RESEND_API_KEY di .env untuk pengiriman email langsung ke ${recipientEmail}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim email invoice." },
      { status: 500 }
    );
  }
}
