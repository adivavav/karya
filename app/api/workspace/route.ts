import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { getSessionUser } from "@/lib/serverAuth";

const FREE_MAX_PROJECTS = 3;
const FREE_MAX_INVOICES = 3;

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const [projects, rawTime, invoices, expenses, bookmarks, subscriptions, rawMilestones] =
      await Promise.all([
        dbAll(
          `SELECT id, title, client, budget, deadline, status, scope_note AS scopeNote, share_token AS shareToken, created_at AS createdAt
           FROM projects WHERE user_id = ? ORDER BY created_at DESC`,
          [user.id]
        ),
        dbAll<Record<string, unknown>>(
          `SELECT id, project_id AS projectId, note, duration_sec AS durationSec, billable, created_at AS createdAt
           FROM time_entries WHERE user_id = ? ORDER BY created_at DESC`,
          [user.id]
        ),
        dbAll(
          `SELECT id, project_id AS projectId, number, client, project_title AS projectTitle, amount, due_date AS dueDate, status, created_at AS createdAt
           FROM invoices WHERE user_id = ? ORDER BY created_at DESC`,
          [user.id]
        ),
        dbAll(
          `SELECT id, category, description, amount, date, created_at AS createdAt
           FROM expenses WHERE user_id = ? ORDER BY created_at DESC`,
          [user.id]
        ),
        dbAll(
          `SELECT id, article_url AS articleUrl, title, source, snippet, note, saved_at AS savedAt
           FROM bookmarks WHERE user_id = ? ORDER BY saved_at DESC`,
          [user.id]
        ),
        dbAll(
          `SELECT id, plan, amount, payment_method AS paymentMethod, status, created_at AS createdAt
           FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC`,
          [user.id]
        ),
        dbAll<Record<string, unknown>>(
          `SELECT id, project_id AS projectId, title, completed, created_at AS createdAt
           FROM milestones WHERE user_id = ? ORDER BY created_at ASC`,
          [user.id]
        ),
      ]);

    const timeEntries = rawTime.map((row) => ({
      ...row,
      billable: Boolean(row.billable),
    }));

    const milestones = rawMilestones.map((row) => ({
      ...row,
      completed: Boolean(row.completed),
    }));

    return NextResponse.json({
      user,
      projects,
      timeEntries,
      invoices,
      expenses,
      bookmarks,
      subscriptions,
      milestones,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat data workspace dari server." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body = await request.json();
    const type = String(body.type || "");
    const now = new Date().toISOString();

  if (type === "project") {
    if (user.plan === "free") {
      const countRow = await dbGet<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM projects WHERE user_id = ?",
        [user.id]
      );
      if ((countRow?.cnt || 0) >= FREE_MAX_PROJECTS) {
        return NextResponse.json(
          {
            error:
              "Batas 3 proyek pada Paket Gratis tercapai. Upgrade ke Premium untuk proyek tanpa batas.",
            code: "PLAN_LIMIT",
          },
          { status: 403 }
        );
      }
    }

    const title = String(body.title || "").trim();
    const client = String(body.client || "").trim();
    const budget = Math.max(0, Math.round(Number(body.budget) || 0));
    const deadline = String(body.deadline || "").trim() || "Belum dijadwalkan";
    const scopeNote =
      String(body.scopeNote || "").trim() || "Belum ada catatan ruang lingkup.";

    if (!title || !client) {
      return NextResponse.json(
        { error: "Nama proyek dan nama klien wajib diisi." },
        { status: 400 }
      );
    }

    // Deduplication guard against mobile double-tap / duplicate submit within 15 seconds
    const recentDup = await dbGet<{
      id: string;
      title: string;
      client: string;
      budget: number;
      deadline: string;
      status: string;
      scopeNote: string;
      shareToken: string;
      createdAt: string;
    }>(
      `SELECT id, title, client, budget, deadline, status, scope_note AS scopeNote, share_token AS shareToken, created_at AS createdAt
       FROM projects
       WHERE user_id = ? AND title = ? AND client = ? AND budget = ? AND deadline = ?
       ORDER BY created_at DESC LIMIT 1`,
      [user.id, title, client, budget, deadline]
    );

    if (
      recentDup &&
      Date.now() - new Date(recentDup.createdAt).getTime() < 15000
    ) {
      return NextResponse.json(
        { item: recentDup, deduplicated: true },
        { status: 200 }
      );
    }

    const id = `prj-${crypto.randomBytes(6).toString("hex")}`;
    const shareToken = crypto.randomBytes(12).toString("hex");

    await dbRun(
      `INSERT INTO projects (id, user_id, title, client, budget, deadline, status, scope_note, share_token, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Berjalan', ?, ?, ?)`,
      [id, user.id, title, client, budget, deadline, scopeNote, shareToken, now]
    );

    return NextResponse.json(
      {
        item: {
          id,
          title,
          client,
          budget,
          deadline,
          status: "Berjalan",
          scopeNote,
          shareToken,
          createdAt: now,
        },
      },
      { status: 201 }
    );
  }

  if (type === "time") {
    const projectId = String(body.projectId || "umum");
    const note = String(body.note || "").trim() || "Sesi kerja tanpa catatan";
    const durationSec = Math.max(1, Math.round(Number(body.durationSec) || 0));
    const billable = body.billable === false ? 0 : 1;
    const id = `tme-${crypto.randomBytes(6).toString("hex")}`;

    await dbRun(
      `INSERT INTO time_entries (id, user_id, project_id, note, duration_sec, billable, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, user.id, projectId, note, durationSec, billable, now]
    );

    return NextResponse.json(
      {
        item: {
          id,
          projectId,
          note,
          durationSec,
          billable: Boolean(billable),
          createdAt: now,
        },
      },
      { status: 201 }
    );
  }

  if (type === "invoice") {
    if (user.plan === "free") {
      const countRow = await dbGet<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM invoices WHERE user_id = ?",
        [user.id]
      );
      if ((countRow?.cnt || 0) >= FREE_MAX_INVOICES) {
        return NextResponse.json(
          {
            error:
              "Batas 3 invoice pada Paket Gratis tercapai. Upgrade ke Premium untuk invoice tanpa batas.",
            code: "PLAN_LIMIT",
          },
          { status: 403 }
        );
      }
    }

    const client = String(body.client || "").trim();
    const projectTitle = String(body.projectTitle || "").trim();
    const projectId = body.projectId ? String(body.projectId) : null;
    const amount = Math.round(Number(body.amount) || 0);
    const dueDate = String(body.dueDate || "").trim() || "7 hari kerja";

    if (!client || !projectTitle || amount <= 0) {
      return NextResponse.json(
        { error: "Isi nama klien, deskripsi tagihan, dan nominal lebih dari 0." },
        { status: 400 }
      );
    }

    const existingInvs = await dbAll<{ number: string }>(
      "SELECT number FROM invoices WHERE user_id = ?",
      [user.id]
    );
    const year = new Date().getFullYear();
    let maxSeq = 0;
    for (const row of existingInvs) {
      const m = String(row.number || "").match(/(\d+)$/);
      if (m) {
        const seq = Number(m[1]);
        if (seq > maxSeq) maxSeq = seq;
      }
    }
    const number = `INV-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
    const id = `inv-${crypto.randomBytes(6).toString("hex")}`;

    await dbRun(
      `INSERT INTO invoices (id, user_id, project_id, number, client, project_title, amount, due_date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)`,
      [id, user.id, projectId, number, client, projectTitle, amount, dueDate, now]
    );

    return NextResponse.json(
      {
        item: {
          id,
          projectId,
          number,
          client,
          projectTitle,
          amount,
          dueDate,
          status: "Draft",
          createdAt: now,
        },
      },
      { status: 201 }
    );
  }

  if (type === "expense") {
    const category = String(body.category || "Software").trim();
    const description = String(body.description || "").trim();
    const amount = Math.round(Number(body.amount) || 0);
    const date =
      String(body.date || "").trim() || new Date().toISOString().slice(0, 10);

    if (!description || amount <= 0) {
      return NextResponse.json(
        { error: "Deskripsi pengeluaran dan nominal lebih dari 0 wajib diisi." },
        { status: 400 }
      );
    }

    const id = `exp-${crypto.randomBytes(6).toString("hex")}`;
    await dbRun(
      `INSERT INTO expenses (id, user_id, category, description, amount, date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, user.id, category, description, amount, date, now]
    );

    return NextResponse.json(
      { item: { id, category, description, amount, date, createdAt: now } },
      { status: 201 }
    );
  }

  if (type === "bookmark") {
    const articleUrl = String(body.articleUrl || "").trim();
    const title = String(body.title || "").trim();
    const source = String(body.source || "").trim();
    const snippet = String(body.snippet || "").trim();
    const note = String(body.note || "").trim();

    if (!articleUrl || !title) {
      return NextResponse.json(
        { error: "Data artikel tidak lengkap." },
        { status: 400 }
      );
    }

    const id = `bmk-${crypto.randomBytes(6).toString("hex")}`;
    await dbRun(
      `INSERT INTO bookmarks (id, user_id, article_url, title, source, snippet, note, saved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, article_url) DO UPDATE SET note = excluded.note`,
      [id, user.id, articleUrl, title, source, snippet, note, now]
    );

    const saved = await dbGet(
      `SELECT id, article_url AS articleUrl, title, source, snippet, note, saved_at AS savedAt
       FROM bookmarks WHERE user_id = ? AND article_url = ?`,
      [user.id, articleUrl]
    );

    return NextResponse.json({ item: saved }, { status: 201 });
  }

  if (type === "milestone") {
    const projectId = String(body.projectId || "").trim();
    const title = String(body.title || "").trim();
    if (!projectId || !title) {
      return NextResponse.json(
        { error: "Proyek dan judul milestone wajib diisi." },
        { status: 400 }
      );
    }
    const ownsProject = await dbGet(
      "SELECT id FROM projects WHERE id = ? AND user_id = ?",
      [projectId, user.id]
    );
    if (!ownsProject) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }
    const id = `mls-${crypto.randomBytes(6).toString("hex")}`;
    await dbRun(
      `INSERT INTO milestones (id, user_id, project_id, title, completed, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [id, user.id, projectId, title, now]
    );

    return NextResponse.json(
      { item: { id, projectId, title, completed: false, createdAt: now } },
      { status: 201 }
    );
  }

    return NextResponse.json({ error: "Tipe data tidak dikenal." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan data ke workspace." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body = await request.json();
    const type = String(body.type || "");
    const id = String(body.id || "");

  if (type === "project") {
    const status = String(body.status || "");
    if (!["Lead", "Berjalan", "Review", "Selesai"].includes(status)) {
      return NextResponse.json({ error: "Status proyek tidak valid." }, { status: 400 });
    }
    await dbRun("UPDATE projects SET status = ? WHERE id = ? AND user_id = ?", [
      status,
      id,
      user.id,
    ]);
    return NextResponse.json({ ok: true });
  }

  if (type === "invoice") {
    const status = String(body.status || "");
    if (!["Draft", "Terkirim", "Lunas", "Jatuh Tempo"].includes(status)) {
      return NextResponse.json({ error: "Status invoice tidak valid." }, { status: 400 });
    }
    await dbRun("UPDATE invoices SET status = ? WHERE id = ? AND user_id = ?", [
      status,
      id,
      user.id,
    ]);
    return NextResponse.json({ ok: true });
  }

  if (type === "bookmark") {
    const note = String(body.note || "").trim();
    await dbRun("UPDATE bookmarks SET note = ? WHERE id = ? AND user_id = ?", [
      note,
      id,
      user.id,
    ]);
    return NextResponse.json({ ok: true });
  }

  if (type === "milestone") {
    const completed = body.completed ? 1 : 0;
    await dbRun(
      "UPDATE milestones SET completed = ? WHERE id = ? AND user_id = ?",
      [completed, id, user.id]
    );
    return NextResponse.json({ ok: true });
  }

  if (type === "profile") {
    const name = String(body.name || user.name).trim() || user.name;
    const businessName = String(body.businessName || "").trim();
    const bankInfo = String(body.bankInfo || "").trim();
    const businessAddress = String(body.businessAddress || "").trim();
    const taxRate = Math.min(50, Math.max(0, Math.round(Number(body.taxRate) || 0)));

    await dbRun(
      `UPDATE users
       SET name = ?, business_name = ?, bank_info = ?, business_address = ?, tax_rate = ?
       WHERE id = ?`,
      [name, businessName, bankInfo, businessAddress, taxRate, user.id]
    );

    return NextResponse.json({
      user: {
        ...user,
        name,
        businessName,
        bankInfo,
        businessAddress,
        taxRate,
      },
    });
  }

    return NextResponse.json({ error: "Permintaan update tidak valid." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui data workspace." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "";
    const id = searchParams.get("id") || "";

    if (type === "project") {
      await dbRun("DELETE FROM projects WHERE id = ? AND user_id = ?", [id, user.id]);
      return NextResponse.json({ ok: true });
    }
    if (type === "expense") {
      await dbRun("DELETE FROM expenses WHERE id = ? AND user_id = ?", [id, user.id]);
      return NextResponse.json({ ok: true });
    }
    if (type === "bookmark") {
      await dbRun("DELETE FROM bookmarks WHERE id = ? AND user_id = ?", [id, user.id]);
      return NextResponse.json({ ok: true });
    }
    if (type === "invoice") {
      await dbRun("DELETE FROM invoices WHERE id = ? AND user_id = ?", [id, user.id]);
      return NextResponse.json({ ok: true });
    }
    if (type === "milestone") {
      await dbRun("DELETE FROM milestones WHERE id = ? AND user_id = ?", [id, user.id]);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Tipe penghapusan tidak valid." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus data workspace." },
      { status: 500 }
    );
  }
}
