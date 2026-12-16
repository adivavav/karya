"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";

interface WorkerStat {
  id: string;
  name: string;
  email: string;
  niche: string;
  plan: "free" | "premium";
  createdAt: string;
  isSuperAdmin: boolean;
  activeSessions: number;
  projectCount: number;
  invoiceCount: number;
  paidInvoiceTotal: number;
  timeEntryCount: number;
  billableSec: number;
}

interface AdminSubscriptionRow {
  id: string;
  userEmail: string;
  userName: string;
  plan: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface SuperAdminPayload {
  admin: { name: string; email: string };
  summary: {
    totalUsers: number;
    activeWorkersCount: number;
    premiumUsers: number;
    freeUsers: number;
    totalProjects: number;
    totalInvoices: number;
    paidRevenueTotal: number;
    totalExpensesCount: number;
    totalExpensesAmount: number;
    totalTimeEntries: number;
    totalBillableSec: number;
  };
  workers: WorkerStat[];
  recentSubscriptions: AdminSubscriptionRow[];
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatHours(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}j ${m}m`;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function SuperAdminDashboard() {
  const router = useRouter();
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const isDark = theme === "dark";
  const isEn = lang === "en";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [data, setData] = useState<SuperAdminPayload | null>(null);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<"all" | "premium" | "free" | "online">("all");
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Strict confirmation modals for destructive actions
  const [revokeTarget, setRevokeTarget] = useState<WorkerStat | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkerStat | null>(null);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? "" : cur));
    }, 3000);
  }, []);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      setForbidden(false);
      try {
        const res = await fetch("/api/superadmin", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401) {
          router.replace("/auth?mode=login&reason=auth_required");
          return;
        }
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(json.error || "Gagal memuat panel superadmin.");
        }
        setData(json);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal terhubung ke server.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [router, reloadTick]);

  const handleSetPlan = async (worker: WorkerStat, nextPlan: "free" | "premium") => {
    setBusyId(worker.id);
    try {
      const res = await fetch("/api/superadmin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_plan",
          userId: worker.id,
          plan: nextPlan,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal mengubah paket pengguna.");
        return;
      }
      showToast(
        `Paket ${worker.email} diubah ke ${nextPlan === "premium" ? "Premium" : "Gratis"}.`
      );
      setReloadTick((n) => n + 1);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setBusyId(revokeTarget.id);
    try {
      const res = await fetch("/api/superadmin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revoke_sessions",
          userId: revokeTarget.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal mencabut sesi.");
        return;
      }
      showToast(`Seluruh sesi login ${revokeTarget.email} berhasil dicabut.`);
      setRevokeTarget(null);
      setReloadTick((n) => n + 1);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteWorker = async () => {
    if (!deleteTarget) return;
    if (deleteConfirmEmail.trim().toLowerCase() !== deleteTarget.email.toLowerCase()) {
      showToast("Email konfirmasi tidak cocok.");
      return;
    }
    setBusyId(deleteTarget.id);
    try {
      const params = new URLSearchParams({
        userId: deleteTarget.id,
        confirmEmail: deleteConfirmEmail.trim().toLowerCase(),
      });
      const res = await fetch(`/api/superadmin?${params.toString()}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal menghapus akun.");
        return;
      }
      showToast(`Akun ${deleteTarget.email} dan seluruh datanya telah dihapus.`);
      setDeleteTarget(null);
      setDeleteConfirmEmail("");
      setReloadTick((n) => n + 1);
    } finally {
      setBusyId(null);
    }
  };

  const surface = isDark
    ? "bg-[#0B1222] text-[#F4F6FB]"
    : "bg-[#EDECE8] text-[#111111]";
  const card = isDark
    ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
    : "border-[#111111]/12 bg-white text-[#111111]";
  const muted = isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]";
  const inputCls = isDark
    ? "border-white/20 bg-[#0B1222] text-white placeholder:text-[#8DA0C6]"
    : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111] placeholder:text-[#666660]";

  const filteredWorkers = (data?.workers || []).filter((w) => {
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.email.toLowerCase().includes(q) ||
      w.niche.toLowerCase().includes(q);
    const matchFilter =
      planFilter === "all"
        ? true
        : planFilter === "online"
        ? w.activeSessions > 0
        : w.plan === planFilter;
    return matchQuery && matchFilter;
  });

  return (
    <div className={`min-h-dvh transition-colors duration-200 ${surface}`}>
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 rounded-xl bg-[#111111] px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* Confirm Revoke Sessions Modal */}
      {revokeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${card}`}>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F59E0B]">
              VALIDASI KEAMANAN
            </p>
            <h2 className="mt-1 font-serif text-2xl">
              Cabut Sesi Login Pengguna?
            </h2>
            <p className={`mt-2 text-sm ${muted}`}>
              Pengguna <strong className="font-semibold">{revokeTarget.name}</strong> (
              <span className="font-mono text-xs">{revokeTarget.email}</span>) akan
              langsung keluar (force logout) dari semua perangkat aktifnya.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="min-h-[42px] rounded-xl border border-current/25 px-4 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === revokeTarget.id}
                onClick={handleConfirmRevoke}
                className="min-h-[42px] rounded-xl bg-[#D97706] px-4 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-60"
              >
                {busyId === revokeTarget.id ? "Memproses..." : "Ya, Cabut Sesi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Worker Modal (requires typing email) */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${card}`}>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#DC2626]">
              VALIDASI PENGHAPUSAN PERMANEN
            </p>
            <h2 className="mt-1 font-serif text-2xl">Hapus Akun Pengguna?</h2>
            <p className={`mt-2 text-sm ${muted}`}>
              Tindakan ini akan menghapus akun{" "}
              <strong className="font-semibold">{deleteTarget.name}</strong> beserta
              seluruh proyek, invoice, log waktu, dan pengeluarannya secara permanen.
            </p>
            <label
              htmlFor="confirm-del-email"
              className="mt-4 block text-xs font-medium"
            >
              Ketik ulang email{" "}
              <code className="font-mono font-semibold">{deleteTarget.email}</code>{" "}
              untuk konfirmasi:
            </label>
            <input
              id="confirm-del-email"
              type="email"
              value={deleteConfirmEmail}
              onChange={(e) => setDeleteConfirmEmail(e.target.value)}
              placeholder={deleteTarget.email}
              className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputCls}`}
            />
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmEmail("");
                }}
                className="min-h-[42px] rounded-xl border border-current/25 px-4 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  busyId === deleteTarget.id ||
                  deleteConfirmEmail.trim().toLowerCase() !==
                    deleteTarget.email.toLowerCase()
                }
                onClick={handleConfirmDeleteWorker}
                className="min-h-[42px] rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-40"
              >
                {busyId === deleteTarget.id
                  ? "Menghapus..."
                  : "Ya, Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark
            ? "border-white/12 bg-[#0B1222]/90"
            : "border-[#111111]/10 bg-[#EDECE8]/90"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/workspace" className="inline-flex min-h-[40px] items-center">
              <BrandLogo inverted={isDark} />
            </Link>
            <span className="rounded-md bg-[#2E4BFF] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
              SUPERADMIN
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex rounded-full border p-0.5 ${
                isDark
                  ? "border-white/20 bg-white/10"
                  : "border-[#111111]/15 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`min-h-[32px] rounded-full px-2.5 font-mono text-[11px] ${
                  lang === "id" ? "bg-[#2E4BFF] text-white" : "opacity-80"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`min-h-[32px] rounded-full px-2.5 font-mono text-[11px] ${
                  lang === "en" ? "bg-[#2E4BFF] text-white" : "opacity-80"
                }`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`min-h-[36px] rounded-full border px-3 font-mono text-[11px] uppercase ${
                isDark
                  ? "border-white/20 bg-white/10"
                  : "border-[#111111]/15 bg-white"
              }`}
            >
              {isDark ? (isEn ? "Light" : "Terang") : isEn ? "Dark" : "Gelap"}
            </button>
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              className="min-h-[36px] rounded-xl border border-current/25 px-3 text-xs font-medium hover:bg-current/5"
            >
              {isEn ? "Refresh" : "Muat Ulang"}
            </button>
            <Link
              href="/workspace"
              className={`inline-flex min-h-[36px] items-center rounded-xl px-3.5 text-xs font-medium ${
                isDark
                  ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                  : "bg-[#111111] text-white hover:bg-[#262626]"
              }`}
            >
              {isEn ? "Back to Workspace" : "Kembali ke Workspace"}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {loading ? (
          <div className={`rounded-2xl border p-10 text-center ${card}`}>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
              {isEn
                ? "VERIFYING SUPERADMIN ACCESS..."
                : "MEMVERIFIKASI AKSES SUPERADMIN..."}
            </p>
          </div>
        ) : forbidden ? (
          <div className={`rounded-2xl border p-10 text-center ${card}`}>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#DC2626]">
              HTTP 403 · AKSES DITOLAK
            </p>
            <h1 className="mt-2 font-serif text-3xl">
              {isEn
                ? "Superadmin Authorization Required"
                : "Halaman Khusus Superadmin"}
            </h1>
            <p className={`mt-2 text-sm ${muted}`}>
              {isEn
                ? "Your account does not have Superadmin privileges."
                : "Akun Anda tidak memiliki izin Superadmin untuk membuka halaman pemantauan ini."}
            </p>
            <Link
              href="/workspace"
              className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-[#2E4BFF] px-5 text-sm font-medium text-white"
            >
              {isEn ? "Return to My Workspace" : "Kembali ke Workspace Saya"}
            </Link>
          </div>
        ) : error || !data ? (
          <div className={`rounded-2xl border p-10 text-center ${card}`}>
            <p className="text-sm text-[#DC2626]">{error || "Data tidak tersedia."}</p>
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              className="mt-4 min-h-[42px] rounded-xl bg-[#2E4BFF] px-5 text-xs font-medium text-white"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
                  {isEn ? "PLATFORM MONITORING" : "PEMANTAUAN PLATFORM KARYA"}
                </p>
                <h1 className="mt-1 font-serif text-4xl leading-none">
                  {isEn ? "Superadmin Control Center" : "Panel Pemantauan Workers"}
                </h1>
                <p className={`mt-2 text-sm ${muted}`}>
                  {isEn
                    ? `Signed in as ${data.admin.email}. Passwords and private bank details are never exposed.`
                    : `Masuk sebagai ${data.admin.email}. Kata sandi dan rekening pribadi pengguna tidak pernah ditampilkan demi keamanan.`}
                </p>
              </div>
            </div>

            {/* Summary KPI Grid */}
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className={`min-w-0 rounded-2xl border p-5 ${card}`}>
                <p className={`font-mono text-[10px] uppercase ${muted}`}>
                  Total Workers / Akun
                </p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums">
                  {data.summary.totalUsers}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  {data.summary.activeWorkersCount} sesi aktif ·{" "}
                  {data.summary.premiumUsers} Premium
                </p>
              </div>
              <div className={`min-w-0 rounded-2xl border p-5 ${card}`}>
                <p className={`font-mono text-[10px] uppercase ${muted}`}>
                  Total Proyek & Invoice
                </p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums">
                  {data.summary.totalProjects} / {data.summary.totalInvoices}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  Proyek aktif & tagihan diterbitkan
                </p>
              </div>
              <div className={`min-w-0 rounded-2xl border p-5 ${card}`}>
                <p className={`font-mono text-[10px] uppercase ${muted}`}>
                  Total Invoice Lunas
                </p>
                <p className="mt-1.5 break-words font-mono text-xl font-semibold tabular-nums text-[#2E4BFF] sm:text-2xl">
                  {formatRupiah(data.summary.paidRevenueTotal)}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  Akumulasi seluruh workspace
                </p>
              </div>
              <div className={`min-w-0 rounded-2xl border p-5 ${card}`}>
                <p className={`font-mono text-[10px] uppercase ${muted}`}>
                  Total Waktu Billable
                </p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums">
                  {formatHours(data.summary.totalBillableSec)}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
                  {data.summary.totalTimeEntries} sesi tercatat
                </p>
              </div>
            </section>

            {/* Workers Monitoring List */}
            <section className={`rounded-2xl border p-5 sm:p-6 ${card}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-serif text-2xl">
                    Daftar Workers & Aktivitas ({filteredWorkers.length})
                  </h2>
                  <p className={`text-xs ${muted}`}>
                    Pantau status sesi, paket akun, produktivitas proyek, dan kelola akses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, email, bidang..."
                    className={`min-h-[40px] w-full rounded-xl border px-3 text-xs sm:w-56 ${inputCls}`}
                  />
                  <select
                    aria-label="Filter paket pekerja"
                    value={planFilter}
                    onChange={(e) =>
                      setPlanFilter(
                        e.target.value as "all" | "premium" | "free" | "online"
                      )
                    }
                    className={`min-h-[40px] rounded-xl border px-3 text-xs ${inputCls}`}
                  >
                    <option value="all">Semua Akun</option>
                    <option value="online">Sedang Aktif (Sesi Online)</option>
                    <option value="premium">Paket Premium</option>
                    <option value="free">Paket Gratis</option>
                  </select>
                </div>
              </div>

              {filteredWorkers.length === 0 ? (
                <p className={`mt-6 text-sm ${muted}`}>
                  Tidak ada akun yang cocok dengan filter pencarian.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {filteredWorkers.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-current/12 p-4 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{w.name}</span>
                          {w.isSuperAdmin && (
                            <span className="rounded bg-[#2E4BFF] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                              SUPERADMIN
                            </span>
                          )}
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                              w.plan === "premium"
                                ? "bg-[#10B981]/20 text-[#10B981]"
                                : "bg-current/10"
                            }`}
                          >
                            {w.plan}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                              w.activeSessions > 0
                                ? "bg-[#2E4BFF]/15 text-[#2E4BFF]"
                                : "opacity-65"
                            }`}
                          >
                            {w.activeSessions > 0
                              ? `Online (${w.activeSessions} sesi)`
                              : "Offline"}
                          </span>
                        </div>
                        <p className={`break-all font-mono text-xs ${muted}`}>
                          {w.email} · Bidang: {w.niche} · Daftar:{" "}
                          {formatDateShort(w.createdAt)}
                        </p>
                        <p className="font-mono text-xs">
                          Proyek: <strong>{w.projectCount}</strong> · Invoice:{" "}
                          <strong>{w.invoiceCount}</strong> (Lunas:{" "}
                          <strong>{formatRupiah(w.paidInvoiceTotal)}</strong>) ·
                          Billable: <strong>{formatHours(w.billableSec)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === w.id}
                          onClick={() =>
                            handleSetPlan(
                              w,
                              w.plan === "premium" ? "free" : "premium"
                            )
                          }
                          className="min-h-[38px] rounded-lg border border-current/25 px-3 text-xs font-medium hover:bg-current/5 disabled:opacity-50"
                        >
                          {w.plan === "premium" ? "Set ke Gratis" : "Set ke Premium"}
                        </button>
                        {!w.isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === w.id || w.activeSessions === 0}
                              onClick={() => setRevokeTarget(w)}
                              className="min-h-[38px] rounded-lg border border-[#D97706]/40 px-3 text-xs font-medium text-[#D97706] hover:bg-[#D97706]/10 disabled:opacity-40"
                            >
                              Cabut Sesi
                            </button>
                            <button
                              type="button"
                              disabled={busyId === w.id}
                              onClick={() => {
                                setDeleteTarget(w);
                                setDeleteConfirmEmail("");
                              }}
                              className="min-h-[38px] rounded-lg border border-[#DC2626]/40 px-3 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626] hover:text-white disabled:opacity-50"
                            >
                              Hapus Akun
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Subscriptions Audit Log */}
            <section className={`rounded-2xl border p-5 sm:p-6 ${card}`}>
              <h2 className="font-serif text-2xl">
                Riwayat Aktivasi & Langganan Terbaru
              </h2>
              {data.recentSubscriptions.length === 0 ? (
                <p className={`mt-3 text-sm ${muted}`}>
                  Belum ada transaksi langganan tercatat.
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.recentSubscriptions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-current/10 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold">{sub.id}</span> ·{" "}
                        <span>{sub.userName}</span> (
                        <span className="font-mono">{sub.userEmail}</span>)
                        <p className={`mt-0.5 ${muted}`}>
                          {sub.plan.toUpperCase()} · {sub.paymentMethod} ·{" "}
                          {formatDateShort(sub.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-semibold">
                          {formatRupiah(sub.amount)}
                        </span>
                        <span className="rounded bg-current/10 px-2 py-0.5 text-[10px]">
                          {sub.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
