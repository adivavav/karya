import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!token || token.length < 12) {
      return NextResponse.json(
        { error: "Tautan portal tidak valid." },
        { status: 404 }
      );
    }

    const project = await dbGet<{
      id: string;
      title: string;
      client: string;
      budget: number;
      deadline: string;
      status: string;
      scopeNote: string;
      createdAt: string;
      freelancerName: string;
      freelancerEmail: string;
      businessName: string;
      bankInfo: string;
    }>(
      `SELECT p.id, p.title, p.client, p.budget, p.deadline, p.status, p.scope_note AS scopeNote, p.created_at AS createdAt,
              u.name AS freelancerName, u.email AS freelancerEmail, u.business_name AS businessName, u.bank_info AS bankInfo
       FROM projects p
       JOIN users u ON u.id = p.user_id
       WHERE p.share_token = ?`,
      [token]
    );

    if (!project) {
      return NextResponse.json(
        { error: "Portal proyek tidak ditemukan atau telah dihapus." },
        { status: 404 }
      );
    }

    const [invoices, rawMilestones] = await Promise.all([
      dbAll(
        `SELECT number, project_title AS projectTitle, amount, due_date AS dueDate, status
         FROM invoices
         WHERE project_id = ? OR (client = ? AND user_id = (SELECT user_id FROM projects WHERE share_token = ?))
         ORDER BY created_at DESC`,
        [project.id, project.client, token]
      ),
      dbAll<Record<string, unknown>>(
        `SELECT id, title, completed
         FROM milestones
         WHERE project_id = ?
         ORDER BY created_at ASC`,
        [project.id]
      ),
    ]);

    const milestones = rawMilestones.map((m) => ({
      id: m.id,
      title: m.title,
      completed: Boolean(m.completed),
    }));

    return NextResponse.json({
      project: {
        title: project.title,
        client: project.client,
        budget: project.budget,
        deadline: project.deadline,
        status: project.status,
        scopeNote: project.scopeNote,
        freelancerName: project.businessName || project.freelancerName,
        freelancerEmail: project.freelancerEmail,
        bankInfo: project.bankInfo || "",
      },
      invoices,
      milestones,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat data portal klien." },
      { status: 500 }
    );
  }
}
