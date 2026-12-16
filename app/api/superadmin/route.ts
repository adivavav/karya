import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isSuperAdminEmail, requireSuperAdmin } from "@/lib/superadmin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private, max-age=0",
};

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`superadmin:get:${ip}`, 60, 5 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba lagi sebentar lagi." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSec),
          },
        }
      );
    }

    const auth = await requireSuperAdmin();
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status, headers: NO_STORE_HEADERS }
      );
    }

    const nowIso = new Date().toISOString();

    // Only select non-sensitive monitoring columns (never password_hash, tokens, or bank_info)
    const [
      users,
      projectAgg,
      invoiceAgg,
      timeAgg,
      sessionAgg,
      expenseTotals,
      recentSubscriptions,
    ] = await Promise.all([
      dbAll<{
        id: string;
        name: string;
        email: string;
        niche: string;
        plan: string;
        createdAt: string;
      }>(
        `SELECT id, name, email, niche, plan, created_at AS createdAt
         FROM users
         ORDER BY created_at DESC`
      ),
      dbAll<{ userId: string; cnt: number }>(
        `SELECT user_id AS userId, COUNT(*) AS cnt
         FROM projects
         GROUP BY user_id`
      ),
      dbAll<{ userId: string; cnt: number; paidTotal: number }>(
        `SELECT user_id AS userId,
                COUNT(*) AS cnt,
                COALESCE(SUM(CASE WHEN status = 'Lunas' THEN amount ELSE 0 END), 0) AS paidTotal
         FROM invoices
         GROUP BY user_id`
      ),
      dbAll<{ userId: string; cnt: number; billableSec: number }>(
        `SELECT user_id AS userId,
                COUNT(*) AS cnt,
                COALESCE(SUM(CASE WHEN billable = 1 THEN duration_sec ELSE 0 END), 0) AS billableSec
         FROM time_entries
         GROUP BY user_id`
      ),
      dbAll<{ userId: string; cnt: number }>(
        `SELECT user_id AS userId, COUNT(*) AS cnt
         FROM sessions
         WHERE expires_at > ?
         GROUP BY user_id`,
        [nowIso]
      ),
      dbGet<{ cnt: number; totalAmount: number }>(
        `SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS totalAmount FROM expenses`
      ),
      dbAll<{
        id: string;
        userEmail: string;
        userName: string;
        plan: string;
        amount: number;
        paymentMethod: string;
        status: string;
        createdAt: string;
      }>(
        `SELECT s.id, u.email AS userEmail, u.name AS userName, s.plan, s.amount,
                s.payment_method AS paymentMethod, s.status, s.created_at AS createdAt
         FROM subscriptions s
         JOIN users u ON u.id = s.user_id
         ORDER BY s.created_at DESC
         LIMIT 20`
      ),
    ]);

    const projectMap = new Map(projectAgg.map((r) => [r.userId, Number(r.cnt) || 0]));
    const invoiceMap = new Map(
      invoiceAgg.map((r) => [
        r.userId,
        { cnt: Number(r.cnt) || 0, paidTotal: Number(r.paidTotal) || 0 },
      ])
    );
    const timeMap = new Map(
      timeAgg.map((r) => [
        r.userId,
        { cnt: Number(r.cnt) || 0, billableSec: Number(r.billableSec) || 0 },
      ])
    );
    const sessionMap = new Map(sessionAgg.map((r) => [r.userId, Number(r.cnt) || 0]));

    let totalProjects = 0;
    let totalInvoices = 0;
    let paidRevenueTotal = 0;
    let totalTimeEntries = 0;
    let totalBillableSec = 0;
    let activeWorkersCount = 0;
    let premiumUsers = 0;

    const workers = users.map((u) => {
      const projectCount = projectMap.get(u.id) || 0;
      const inv = invoiceMap.get(u.id) || { cnt: 0, paidTotal: 0 };
      const tm = timeMap.get(u.id) || { cnt: 0, billableSec: 0 };
      const activeSessions = sessionMap.get(u.id) || 0;

      totalProjects += projectCount;
      totalInvoices += inv.cnt;
      paidRevenueTotal += inv.paidTotal;
      totalTimeEntries += tm.cnt;
      totalBillableSec += tm.billableSec;
      if (activeSessions > 0) activeWorkersCount += 1;
      if (u.plan === "premium") premiumUsers += 1;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        niche: u.niche,
        plan: u.plan === "premium" ? "premium" : "free",
        createdAt: u.createdAt,
        isSuperAdmin: isSuperAdminEmail(u.email),
        activeSessions,
        projectCount,
        invoiceCount: inv.cnt,
        paidInvoiceTotal: inv.paidTotal,
        timeEntryCount: tm.cnt,
        billableSec: tm.billableSec,
      };
    });

    return NextResponse.json(
      {
        admin: {
          name: auth.user.name,
          email: auth.user.email,
        },
        summary: {
          totalUsers: workers.length,
          activeWorkersCount,
          premiumUsers,
          freeUsers: workers.length - premiumUsers,
          totalProjects,
          totalInvoices,
          paidRevenueTotal,
          totalExpensesCount: Number(expenseTotals?.cnt) || 0,
          totalExpensesAmount: Number(expenseTotals?.totalAmount) || 0,
          totalTimeEntries,
          totalBillableSec,
        },
        workers,
        recentSubscriptions,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat data pemantauan superadmin." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json();
    const action = String(body.action || "");
    const userId = String(body.userId || "").trim();

    if (!userId) {
      return NextResponse.json(
        { error: "ID pengguna wajib diisi." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const target = await dbGet<{ id: string; email: string; plan: string }>(
      "SELECT id, email, plan FROM users WHERE id = ?",
      [userId]
    );
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (action === "set_plan") {
      const nextPlan = body.plan === "premium" ? "premium" : "free";
      await dbRun("UPDATE users SET plan = ? WHERE id = ?", [nextPlan, userId]);
      const subId = `ADM-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      await dbRun(
        `INSERT INTO subscriptions (id, user_id, plan, amount, payment_method, status, created_at)
         VALUES (?, ?, ?, 0, 'Superadmin Override', 'Aktif', ?)`,
        [subId, userId, nextPlan, new Date().toISOString()]
      );
      return NextResponse.json(
        { ok: true, plan: nextPlan },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (action === "revoke_sessions") {
      if (target.id === auth.user.id) {
        return NextResponse.json(
          { error: "Tidak dapat mencabut sesi akun Superadmin yang sedang aktif." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      await dbRun("DELETE FROM sessions WHERE user_id = ?", [userId]);
      return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      { error: "Aksi tidak valid." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses aksi superadmin." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status, headers: NO_STORE_HEADERS }
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = (searchParams.get("userId") || "").trim();
    const confirmEmail = (searchParams.get("confirmEmail") || "")
      .trim()
      .toLowerCase();

    if (!userId || !confirmEmail) {
      return NextResponse.json(
        { error: "ID pengguna dan konfirmasi email wajib diisi untuk menghapus akun." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const target = await dbGet<{ id: string; email: string }>(
      "SELECT id, email FROM users WHERE id = ?",
      [userId]
    );
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (target.id === auth.user.id || isSuperAdminEmail(target.email)) {
      return NextResponse.json(
        { error: "Akun Superadmin tidak dapat dihapus melalui panel ini." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (target.email.toLowerCase() !== confirmEmail) {
      return NextResponse.json(
        { error: "Konfirmasi email tidak cocok. Penghapusan dibatalkan." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    // Delete dependent records explicitly to guarantee clean removal across D1 and SQLite
    await Promise.all([
      dbRun("DELETE FROM sessions WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM password_resets WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM milestones WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM time_entries WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM invoices WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM expenses WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM bookmarks WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM subscriptions WHERE user_id = ?", [userId]),
      dbRun("DELETE FROM projects WHERE user_id = ?", [userId]),
    ]);
    await dbRun("DELETE FROM users WHERE id = ?", [userId]);

    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus akun pengguna." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
