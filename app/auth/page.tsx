"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import { PREMIUM_PROMO_ACTIVE, type PlanTier } from "@/lib/auth";

const NICHES = [
  { id: "tech", label: "Tech & Dev" },
  { id: "design", label: "UI/UX Design" },
  { id: "marketing", label: "Marketing & Growth" },
  { id: "content", label: "Content & AI" },
] as const;

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const isDark = theme === "dark";
  const isEn = lang === "en";

  const modeParam = searchParams.get("mode");
  const initialMode: "login" | "register" | "forgot" | "reset" =
    modeParam === "register"
      ? "register"
      : modeParam === "forgot"
      ? "forgot"
      : modeParam === "reset"
      ? "reset"
      : "login";
  const resetTokenParam = searchParams.get("token") || "";
  const initialPlan: PlanTier =
    searchParams.get("plan") === "premium" ? "premium" : "free";
  const initialEmail = searchParams.get("email") || "";
  const initialNiche = searchParams.get("niche") || "tech";
  const noticeParam = searchParams.get("reason");

  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">(
    initialMode
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [niche, setNiche] = useState(initialNiche);
  const [plan, setPlan] = useState<PlanTier>(initialPlan);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [previewResetUrl, setPreviewResetUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.user) {
          router.replace("/workspace");
        }
      })
      .catch(() => {
        // Stay on auth page
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setPreviewResetUrl("");

    if (mode === "forgot") {
      const cleanEmail = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError("Masukkan alamat email yang valid.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal memproses permintaan.");
        } else {
          setInfoMessage(data.message || "Tautan reset telah diproses.");
          if (data.previewResetUrl) setPreviewResetUrl(data.previewResetUrl);
        }
      } catch {
        setError("Terjadi gangguan koneksi ke server.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "reset") {
      if (password.length < 6) {
        setError("Kata sandi baru minimal 6 karakter.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: resetTokenParam, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal memperbarui kata sandi.");
        } else {
          setInfoMessage(data.message);
          setPassword("");
          setMode("login");
        }
      } catch {
        setError("Terjadi gangguan koneksi ke server.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Masukkan alamat email yang valid (contoh: nama@domain.com).");
      return;
    }

    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }

    if (mode === "register" && name.trim().length < 2) {
      setError("Masukkan nama lengkap atau nama studio Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name, email: cleanEmail, password, niche, plan }
          : { email: cleanEmail, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Gagal memproses autentikasi.");
        setSubmitting(false);
        return;
      }

      if (data.checkoutRequired) {
        router.replace("/workspace?checkout=premium");
      } else {
        router.replace("/workspace");
      }
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi ke server. Silakan coba lagi.");
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`min-h-dvh transition-colors duration-200 ${
        isDark ? "bg-[#0B1222] text-[#F4F6FB]" : "bg-[#EDECE8] text-[#111111]"
      }`}
    >
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
        <Link href="/" className="inline-flex min-h-[44px] items-center">
          <BrandLogo inverted={isDark} />
        </Link>
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={isEn ? "Language" : "Bahasa"}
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
          <Link
            href="/"
            className={`hidden min-h-[44px] items-center text-sm font-medium sm:inline-flex ${
              isDark
                ? "text-[#B6C4E0] hover:text-white"
                : "text-[#4A4A46] hover:text-[#111111]"
            }`}
          >
            {isEn ? "Back to Home" : "Kembali ke Beranda"}
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 pt-4 pb-16 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Left editorial summary */}
        <div className="lg:col-span-5 lg:pt-4">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#2E4BFF]">
            {isEn ? "KARYA WORKSPACE ACCOUNT" : "AKUN WORKSPACE KARYA"}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-[0.96] tracking-[-0.02em] sm:text-5xl">
            {mode === "register"
              ? isEn
                ? "Create your personal workspace."
                : "Buat ruang kerja khusus akunmu."
              : mode === "forgot"
              ? isEn
                ? "Reset your password."
                : "Atur ulang kata sandi."
              : isEn
              ? "Sign in to your workspace."
              : "Masuk ke workspace pribadimu."}
          </h1>
          <p
            className={`mt-4 text-sm leading-relaxed ${
              isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
            }`}
          >
            {isEn
              ? "Every registered account gets an isolated workspace for client projects, time tracking, PDF invoices, expenses, client portals, and RSS industry trends."
              : "Setiap akun tersimpan di database server secara terpisah untuk mengelola proyek klien, log waktu kerja, invoice PDF, pengeluaran, portal klien, dan update tren industri menggunakan RSS."}
          </p>

          <div
            className={`mt-6 space-y-3 rounded-2xl border p-5 ${
              isDark
                ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
                : "border-[#111111]/12 bg-white text-[#111111]"
            }`}
          >
            <p
              className={`font-mono text-xs uppercase tracking-[0.12em] ${
                isDark ? "text-[#B6C4E0]" : "text-[#4A4A46]"
              }`}
            >
              {isEn ? "Plan Summary" : "Ringkasan Paket"}
            </p>
            <div className="space-y-2 text-sm">
              <p>
                <strong className="font-semibold">
                  {isEn ? "Free (Rp 0/mo):" : "Gratis (Rp 0/bln):"}
                </strong>{" "}
                {isEn
                  ? "Up to 3 projects, 3 invoices, expense tracking, article bookmarks, and standard RSS updates."
                  : "Hingga 3 proyek, 3 invoice, pencatatan pengeluaran, bookmark artikel, dan update tren menggunakan RSS standar."}
              </p>
              <p>
                <strong className="font-semibold">
                  {PREMIUM_PROMO_ACTIVE
                    ? isEn
                      ? "Premium (Promo Rp 0 — normal Rp 99,000/mo):"
                      : "Premium (Promo Rp 0 · normal Rp 99.000/bln):"
                    : isEn
                    ? "Premium (Rp 99,000/mo):"
                    : "Premium (Rp 99.000/bln):"}
                </strong>{" "}
                {isEn
                  ? "Unlimited projects & invoices, Proposal/SOW PDF, Client Progress Portal, Effective Hourly Rate, and Premium + Custom RSS."
                  : "Proyek & invoice tanpa batas, Generator Proposal/SOW PDF, Portal Progres Klien, analitik Effective Hourly Rate, dan update tren RSS Premium serta RSS kustom."}
              </p>
            </div>
          </div>
        </div>

        {/* Right auth card */}
        <div
          className={`rounded-3xl border p-5 shadow-sm sm:p-8 lg:col-span-7 ${
            isDark
              ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
              : "border-[#111111]/12 bg-white text-[#111111]"
          }`}
        >
          {noticeParam === "auth_required" && (
            <div
              role="status"
              className={`mb-5 rounded-xl border px-4 py-3 text-xs ${
                isDark
                  ? "border-[#6F9BFF]/40 bg-[#2E4BFF]/20 text-[#DCE6FF]"
                  : "border-[#2E4BFF]/30 bg-[#2E4BFF]/8 text-[#1D3AA8]"
              }`}
            >
              {isEn
                ? "Workspace is only accessible to registered accounts. Please sign in or create an account first."
                : "Workspace hanya dapat diakses oleh akun terdaftar. Silakan masuk atau daftar akun terlebih dahulu."}
            </div>
          )}

          {/* Mode Tabs */}
          <div
            className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${
              isDark ? "bg-[#0B1222]" : "bg-[#EDECE8]"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                mode === "login"
                  ? isDark
                    ? "bg-[#1E2E52] text-white shadow-xs"
                    : "bg-white text-[#111111] shadow-xs"
                  : isDark
                  ? "text-[#B6C4E0] hover:text-white"
                  : "text-[#4A4A46] hover:text-[#111111]"
              }`}
            >
              {isEn ? "Sign In" : "Masuk"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                mode === "register"
                  ? isDark
                    ? "bg-[#1E2E52] text-white shadow-xs"
                    : "bg-white text-[#111111] shadow-xs"
                  : isDark
                  ? "text-[#B6C4E0] hover:text-white"
                  : "text-[#4A4A46] hover:text-[#111111]"
              }`}
            >
              {isEn ? "Create Account" : "Daftar Akun"}
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className={`block text-xs font-medium ${
                    isDark ? "text-[#F4F6FB]" : "text-[#111111]"
                  }`}
                >
                  {isEn ? "Full Name / Studio" : "Nama Lengkap / Studio"}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isEn ? "Your name" : "Nama Anda"}
                  className={`mt-1.5 min-h-[46px] w-full rounded-xl border px-3.5 text-sm ${
                    isDark
                      ? "border-white/20 bg-[#0B1222] text-white placeholder:text-[#8DA0C6]"
                      : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111] placeholder:text-[#666660]"
                  }`}
                />
              </div>
            )}

            {mode !== "reset" && (
              <div>
                <label
                  htmlFor="auth-email"
                  className={`block text-xs font-medium ${
                    isDark ? "text-[#F4F6FB]" : "text-[#111111]"
                  }`}
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@domain.com"
                  className={`mt-1.5 min-h-[46px] w-full rounded-xl border px-3.5 text-sm ${
                    isDark
                      ? "border-white/20 bg-[#0B1222] text-white placeholder:text-[#8DA0C6]"
                      : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111] placeholder:text-[#666660]"
                  }`}
                />
              </div>
            )}

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className={`block text-xs font-medium ${
                      isDark ? "text-[#F4F6FB]" : "text-[#111111]"
                    }`}
                  >
                    {mode === "reset"
                      ? isEn
                        ? "New Password"
                        : "Kata Sandi Baru"
                      : isEn
                      ? "Password"
                      : "Kata Sandi"}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError("");
                        setInfoMessage("");
                      }}
                      className="text-xs font-medium text-[#6B8AFF] hover:underline"
                    >
                      {isEn ? "Forgot password?" : "Lupa kata sandi?"}
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isEn ? "Minimum 6 characters" : "Minimal 6 karakter"}
                  className={`mt-1.5 min-h-[46px] w-full rounded-xl border px-3.5 text-sm ${
                    isDark
                      ? "border-white/20 bg-[#0B1222] text-white placeholder:text-[#8DA0C6]"
                      : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111] placeholder:text-[#666660]"
                  }`}
                />
              </div>
            )}

            {mode === "register" && (
              <>
                <div>
                  <label
                    htmlFor="auth-niche"
                    className={`block text-xs font-medium ${
                      isDark ? "text-[#DCE6FF]" : "text-[#111111]"
                    }`}
                  >
                    {isEn
                      ? "Freelancer Focus (for RSS feed)"
                      : "Bidang Freelancer (untuk feed RSS)"}
                  </label>
                  <select
                    id="auth-niche"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className={`mt-1.5 min-h-[46px] w-full rounded-xl border px-3.5 text-sm ${
                      isDark
                        ? "border-white/20 bg-[#0B1222] text-white"
                        : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111]"
                    }`}
                  >
                    {NICHES.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span
                    className={`block text-xs font-medium ${
                      isDark ? "text-[#DCE6FF]" : "text-[#111111]"
                    }`}
                  >
                    {isEn ? "Choose Account Plan" : "Pilih Paket Akun"}
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPlan("free")}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        plan === "free"
                          ? isDark
                            ? "border-white bg-white text-[#111111]"
                            : "border-[#111111] bg-[#111111] text-white"
                          : isDark
                          ? "border-white/20 bg-[#0B1222] text-[#F4F6FB]"
                          : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">
                          {isEn ? "Free" : "Gratis"}
                        </span>
                        <span className="font-mono text-xs">Rp 0/bln</span>
                      </div>
                      <p
                        className={`mt-1 text-xs ${
                          plan === "free"
                            ? isDark
                              ? "text-[#4A4A46]"
                              : "text-white/80"
                            : isDark
                            ? "text-[#B6C4E0]"
                            : "text-[#4A4A46]"
                        }`}
                      >
                        {isEn
                          ? "3 projects, 3 invoices, expenses, standard RSS"
                          : "3 proyek, 3 invoice, pengeluaran, RSS standar"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPlan("premium")}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        plan === "premium"
                          ? "border-[#2E4BFF] bg-[#2E4BFF] text-white"
                          : isDark
                          ? "border-white/20 bg-[#0B1222] text-[#F4F6FB]"
                          : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">Premium</span>
                        {PREMIUM_PROMO_ACTIVE ? (
                          <span className="flex items-center gap-1.5 font-mono text-xs">
                            <span className="line-through opacity-70">99rb</span>
                            <span className="rounded bg-[#10B981] px-1.5 py-0.5 text-[10px] font-bold text-[#062B20]">
                              PROMO Rp 0
                            </span>
                          </span>
                        ) : (
                          <span className="font-mono text-xs">Rp 99rb/bln</span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-xs ${
                          plan === "premium"
                            ? "text-white/90"
                            : isDark
                            ? "text-[#B6C4E0]"
                            : "text-[#4A4A46]"
                        }`}
                      >
                        {isEn
                          ? "Unlimited, Proposal PDF, Client Portal, Premium RSS"
                          : "Tanpa batas, Proposal PDF, Portal Klien, RSS Premium"}
                      </p>
                    </button>
                  </div>
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}

            {infoMessage && (
              <div
                role="status"
                className="space-y-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3 text-xs text-[#065F46]"
              >
                <p>{infoMessage}</p>
                {previewResetUrl && (
                  <Link
                    href={previewResetUrl.replace(/^https?:\/\/[^/]+/, "")}
                    onClick={() => {
                      const urlObj = new URL(previewResetUrl);
                      const tok = urlObj.searchParams.get("token") || "";
                      router.push(`/auth?mode=reset&token=${tok}`);
                      setMode("reset");
                    }}
                    className="inline-block font-mono font-semibold text-[#2E4BFF] underline"
                  >
                    Buka Tautan Reset Kata Sandi
                  </Link>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`mt-2 min-h-[48px] w-full rounded-xl px-5 text-sm font-medium transition-colors disabled:opacity-60 ${
                isDark
                  ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                  : "bg-[#111111] text-white hover:bg-[#262626]"
              }`}
            >
              {submitting
                ? isEn
                  ? "Processing..."
                  : "Memproses..."
                : mode === "forgot"
                ? isEn
                  ? "Send Password Reset Link"
                  : "Kirim Tautan Reset Kata Sandi"
                : mode === "reset"
                ? isEn
                  ? "Save New Password"
                  : "Simpan Kata Sandi Baru"
                : mode === "register"
                ? plan === "premium"
                  ? PREMIUM_PROMO_ACTIVE
                    ? isEn
                      ? "Register & Claim Free Premium (Promo)"
                      : "Daftar & Klaim Premium Gratis (Promo)"
                    : isEn
                    ? "Register & Continue to Payment (Rp 99,000)"
                    : "Daftar & Lanjut ke Pembayaran (Rp 99.000)"
                  : isEn
                  ? "Register & Open Workspace (Free)"
                  : "Daftar & Buka Workspace (Gratis)"
                : isEn
                ? "Sign In to Workspace"
                : "Masuk ke Workspace"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#EDECE8] font-mono text-xs uppercase tracking-[0.14em] text-[#111111]">
          Memuat halaman akun...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
