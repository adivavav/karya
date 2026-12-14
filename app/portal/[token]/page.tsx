"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";

interface PortalData {
  project: {
    title: string;
    client: string;
    budget: number;
    deadline: string;
    status: "Lead" | "Berjalan" | "Review" | "Selesai";
    scopeNote: string;
    freelancerName: string;
    freelancerEmail: string;
    bankInfo?: string;
  };
  invoices: {
    number: string;
    projectTitle: string;
    amount: number;
    dueDate: string;
    status: string;
  }[];
  milestones?: {
    id: string;
    title: string;
    completed: boolean;
  }[];
}

const STEPS = ["Lead", "Berjalan", "Review", "Selesai"] as const;

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function ClientPortalContent() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const isDark = theme === "dark";
  const isEn = lang === "en";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<PortalData | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/portal/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Portal tidak ditemukan.");
        setData(json);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Gagal memuat portal klien."
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  const currentStepIdx = data
    ? Math.max(0, STEPS.indexOf(data.project.status))
    : 0;

  return (
    <div
      className={`min-h-dvh transition-colors duration-200 ${
        isDark ? "bg-[#0B1222] text-[#F4F6FB]" : "bg-[#EDECE8] text-[#111111]"
      }`}
    >
      <header className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
        <Link href="/" className="inline-flex min-h-[44px] items-center">
          <BrandLogo inverted={isDark} />
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex rounded-full border p-0.5 ${
              isDark
                ? "border-white/20 bg-white/10 text-white"
                : "border-[#111111]/15 bg-white text-[#111111]"
            }`}
          >
            <button
              type="button"
              onClick={() => setLang("id")}
              className={`min-h-[34px] rounded-full px-2.5 font-mono text-[11px] ${
                lang === "id"
                  ? isDark
                    ? "bg-white text-[#111111]"
                    : "bg-[#111111] text-white"
                  : "opacity-80"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`min-h-[34px] rounded-full px-2.5 font-mono text-[11px] ${
                lang === "en"
                  ? isDark
                    ? "bg-white text-[#111111]"
                    : "bg-[#111111] text-white"
                  : "opacity-80"
              }`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`min-h-[38px] rounded-full border px-3 font-mono text-[11px] uppercase ${
              isDark
                ? "border-white/20 bg-white/10 text-white"
                : "border-[#111111]/15 bg-white text-[#111111]"
            }`}
          >
            {isDark ? (isEn ? "Light" : "Terang") : isEn ? "Dark" : "Gelap"}
          </button>
          <span
            className={`rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] ${
              isDark
                ? "border-white/20 bg-[#121C33] text-[#C7D6FF]"
                : "border-[#111111]/15 bg-white text-[#4A4A46]"
            }`}
          >
            {isEn ? "Client Progress Portal" : "Portal Progres Klien"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        {loading ? (
          <div
            className={`rounded-3xl border p-10 text-center ${
              isDark
                ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                : "border-[#111111]/12 bg-white text-[#111111]"
            }`}
          >
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
              {isEn ? "LOADING PROJECT PROGRESS..." : "MEMUAT PROGRES PROYEK..."}
            </p>
          </div>
        ) : error || !data ? (
          <div
            className={`rounded-3xl border p-10 text-center ${
              isDark
                ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                : "border-[#111111]/12 bg-white text-[#111111]"
            }`}
          >
            <h1 className="font-serif text-3xl">
              {isEn ? "Portal Link Unavailable" : "Tautan Portal Tidak Tersedia"}
            </h1>
            <p
              className={`mt-2 text-sm ${
                isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
              }`}
            >
              {error ||
                (isEn
                  ? "This project may have been removed or the link is invalid."
                  : "Proyek ini mungkin sudah dihapus atau tautannya keliru.")}
            </p>
            <Link
              href="/"
              className={`mt-6 inline-flex min-h-[44px] items-center rounded-xl px-5 text-sm font-medium ${
                isDark
                  ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                  : "bg-[#111111] text-white hover:bg-[#262626]"
              }`}
            >
              {isEn ? "Back to KARYA" : "Kembali ke KARYA"}
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Project Overview Card */}
            <section
              className={`rounded-3xl border p-5 sm:p-8 ${
                isDark
                  ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                  : "border-[#111111]/12 bg-white text-[#111111]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#6F9BFF]">
                    {isEn ? "FOR CLIENT:" : "UNTUK KLIEN:"} {data.project.client}
                  </p>
                  <h1 className="mt-2 font-serif text-3xl leading-none sm:text-5xl">
                    {data.project.title}
                  </h1>
                  <p
                    className={`mt-2 break-words text-sm ${
                      isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {isEn ? "Handled by" : "Dikerjakan oleh"}{" "}
                    <strong className="font-semibold">
                      {data.project.freelancerName}
                    </strong>{" "}
                    ({data.project.freelancerEmail})
                  </p>
                </div>
                <div
                  className={`rounded-2xl px-4 py-3 text-right ${
                    isDark ? "bg-[#0B1222]" : "bg-[#EDECE8]"
                  }`}
                >
                  <p
                    className={`font-mono text-[10px] uppercase ${
                      isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {isEn ? "DEADLINE" : "TENGGAT WAKTU"}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {data.project.deadline}
                  </p>
                </div>
              </div>

              {/* Status Stepper */}
              <div className="mt-8">
                <p
                  className={`font-mono text-xs uppercase tracking-[0.12em] ${
                    isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                  }`}
                >
                  {isEn ? "Project Stages" : "Tahapan Pengerjaan"}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {STEPS.map((step, idx) => {
                    const reached = idx <= currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    return (
                      <div
                        key={step}
                        className={`rounded-2xl border p-3.5 ${
                          isCurrent
                            ? "border-[#2E4BFF] bg-[#2E4BFF] text-white"
                            : reached
                            ? isDark
                              ? "border-white/20 bg-white/12 text-white"
                              : "border-[#111111]/20 bg-[#111111] text-white"
                            : isDark
                            ? "border-white/10 bg-[#0B1222] text-[#B6C4E0]"
                            : "border-[#111111]/12 bg-[#F7F6F3] text-[#4A4A46]"
                        }`}
                      >
                        <div className="font-mono text-[10px] opacity-80">
                          {isEn ? `STAGE 0${idx + 1}` : `TAHAP 0${idx + 1}`}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{step}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Scope & Value */}
              <div
                className={`mt-8 grid grid-cols-1 gap-4 border-t pt-6 sm:grid-cols-3 ${
                  isDark ? "border-white/12" : "border-[#111111]/10"
                }`}
              >
                <div className="sm:col-span-2">
                  <p
                    className={`font-mono text-xs uppercase ${
                      isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {isEn ? "Scope & Revision Limits" : "Ruang Lingkup & Batas Revisi"}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    {data.project.scopeNote}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p
                    className={`font-mono text-xs uppercase ${
                      isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {isEn ? "Contract Value" : "Nilai Kontrak"}
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums">
                    {formatRupiah(data.project.budget)}
                  </p>
                </div>
              </div>
            </section>

            {/* Live Milestones & Deliverable Progress */}
            {data.milestones && data.milestones.length > 0 && (
              <section
                className={`rounded-3xl border p-5 sm:p-8 ${
                  isDark
                    ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                    : "border-[#111111]/12 bg-white text-[#111111]"
                }`}
              >
                {(() => {
                  const doneCount = data.milestones.filter((m) => m.completed).length;
                  const pct = Math.round((doneCount / data.milestones.length) * 100);
                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-2xl">
                          {isEn
                            ? "Deliverables & Milestones"
                            : "Progres Deliverable & Milestone"}
                        </h2>
                        <span className="font-mono text-xs font-semibold text-[#6F9BFF]">
                          {doneCount}/{data.milestones.length}{" "}
                          {isEn ? "DONE" : "SELESAI"} ({pct}%)
                        </span>
                      </div>
                      <div
                        className={`mt-3 h-2 w-full overflow-hidden rounded-full ${
                          isDark ? "bg-white/12" : "bg-[#EDECE8]"
                        }`}
                      >
                        <div
                          className="h-full rounded-full bg-[#2E4BFF] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <ul className="mt-4 space-y-2">
                        {data.milestones.map((m) => (
                          <li
                            key={m.id}
                            className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${
                              isDark ? "border-white/12" : "border-[#111111]/10"
                            }`}
                          >
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] ${
                                m.completed
                                  ? "bg-[#10B981] text-white"
                                  : isDark
                                  ? "border border-white/30 text-transparent"
                                  : "border border-[#111111]/25 text-transparent"
                              }`}
                              aria-hidden="true"
                            >
                              ✓
                            </span>
                            <span
                              className={
                                m.completed
                                  ? `${
                                      isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                                    } line-through`
                                  : "font-medium"
                              }
                            >
                              {m.title}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  );
                })()}
              </section>
            )}

            {/* Linked Invoices */}
            <section
              className={`rounded-3xl border p-5 sm:p-8 ${
                isDark
                  ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                  : "border-[#111111]/12 bg-white text-[#111111]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl">
                  {isEn ? "Billing & Invoices" : "Status Tagihan & Invoice"}
                </h2>
                {data.project.bankInfo && (
                  <span
                    className={`rounded-lg px-3 py-1 font-mono text-xs ${
                      isDark
                        ? "bg-[#0B1222] text-[#DCE6FF]"
                        : "bg-[#EDECE8] text-[#111111]"
                    }`}
                  >
                    {isEn ? "Payment:" : "Pembayaran:"} {data.project.bankInfo}
                  </span>
                )}
              </div>
              {data.invoices.length === 0 ? (
                <p
                  className={`mt-3 text-sm ${
                    isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                  }`}
                >
                  {isEn
                    ? "No invoices issued for this project yet."
                    : "Belum ada tagihan yang diterbitkan untuk proyek ini."}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.invoices.map((inv) => (
                    <div
                      key={inv.number}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                        isDark ? "border-white/14" : "border-[#111111]/12"
                      }`}
                    >
                      <div>
                        <p className="font-mono text-xs text-[#6F9BFF]">
                          {inv.number}
                        </p>
                        <p className="text-sm font-semibold">
                          {inv.projectTitle}
                        </p>
                        <p
                          className={`text-xs ${
                            isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                          }`}
                        >
                          {isEn ? "Due:" : "Jatuh tempo:"} {inv.dueDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {formatRupiah(inv.amount)}
                        </span>
                        <span
                          className={`rounded-md px-2.5 py-1 font-mono text-xs ${
                            inv.status === "Lunas"
                              ? isDark
                                ? "bg-[#10B981]/25 text-[#6EE7B7]"
                                : "bg-[#10B981]/15 text-[#047857]"
                              : isDark
                              ? "bg-[#2E4BFF]/30 text-[#C7D6FF]"
                              : "bg-[#2E4BFF]/12 text-[#2E4BFF]"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ClientPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#EDECE8] font-mono text-xs uppercase tracking-[0.14em] text-[#111111]">
          Memuat Portal Klien...
        </div>
      }
    >
      <ClientPortalContent />
    </Suspense>
  );
}
