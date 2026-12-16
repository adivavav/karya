"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { RssArticle } from "@/app/api/rss/route";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import {
  PLAN_LIMITS,
  PREMIUM_PROMO_ACTIVE,
  type PlanTier,
  type UserAccount,
} from "@/lib/auth";

type TabId =
  | "overview"
  | "projects"
  | "time"
  | "calendar"
  | "finance"
  | "insights"
  | "calculator"
  | "settings";

type ProjectStatus = "Lead" | "Berjalan" | "Review" | "Selesai";
type InvoiceStatus = "Draft" | "Terkirim" | "Lunas" | "Jatuh Tempo";

interface ProjectItem {
  id: string;
  title: string;
  client: string;
  budget: number;
  deadline: string;
  status: ProjectStatus;
  scopeNote: string;
  shareToken: string;
}

interface TimeEntry {
  id: string;
  projectId: string;
  note: string;
  durationSec: number;
  billable: boolean;
  createdAt: string;
}

interface InvoiceItem {
  id: string;
  projectId?: string | null;
  number: string;
  client: string;
  projectTitle: string;
  amount: number;
  dueDate: string;
  status: InvoiceStatus;
}

interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
}

interface BookmarkItem {
  id: string;
  articleUrl: string;
  title: string;
  source: string;
  snippet: string;
  note: string;
  savedAt: string;
}

interface SubscriptionItem {
  id: string;
  plan: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface MilestoneItem {
  id: string;
  projectId: string;
  title: string;
  completed: boolean;
}

const NICHES = [
  { id: "tech", label: "Tech & Dev" },
  { id: "design", label: "UI/UX Design" },
  { id: "marketing", label: "Marketing & Growth" },
  { id: "content", label: "Content & AI" },
] as const;

const EXPENSE_CATEGORIES = [
  "Software & SaaS",
  "Internet & Listrik",
  "Domain & Hosting",
  "Perangkat Kerja",
  "Lainnya",
] as const;

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function WorkspaceApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabId) || "overview";
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const darkMode = theme === "dark";
  const isEn = lang === "en";

  const navGroups: {
    group: string;
    items: { id: TabId; label: string; short: string }[];
  }[] = [
    {
      group: isEn ? "Daily" : "Harian",
      items: [
        { id: "overview", label: isEn ? "Overview" : "Ikhtisar", short: "IK" },
        {
          id: "projects",
          label: isEn ? "Projects & Clients" : "Proyek & Klien",
          short: "PR",
        },
        { id: "time", label: "Time Tracker", short: "TM" },
        {
          id: "calendar",
          label: isEn ? "Deadlines Calendar" : "Kalender Tenggat",
          short: "KL",
        },
      ],
    },
    {
      group: isEn ? "Finance & Trends" : "Keuangan & Tren",
      items: [
        {
          id: "finance",
          label: isEn ? "Finance & Invoices" : "Keuangan & Invoice",
          short: "IN",
        },
        {
          id: "insights",
          label: isEn ? "Industry Trends (RSS)" : "Tren Industri (RSS)",
          short: "RS",
        },
        {
          id: "calculator",
          label: isEn ? "Rate Calculator" : "Kalkulator Tarif",
          short: "TR",
        },
        {
          id: "settings",
          label: isEn ? "Profile Settings" : "Pengaturan Profil",
          short: "PF",
        },
      ],
    },
  ];

  // Authenticated account & server data
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [workspaceError, setWorkspaceError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const [activeTab, setActiveTab] = useState<TabId>(
    [
      "overview",
      "projects",
      "time",
      "calendar",
      "finance",
      "insights",
      "calculator",
      "settings",
    ].includes(initialTab)
      ? initialTab
      : "overview"
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Billing & Midtrans modal state
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingError, setBillingError] = useState("");

  // Core SQLite-backed collections
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  // Calendar view state
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Profile Settings form state
  const [profName, setProfName] = useState("");
  const [profBusinessName, setProfBusinessName] = useState("");
  const [profBankInfo, setProfBankInfo] = useState("");
  const [profAddress, setProfAddress] = useState("");
  const [profTaxRate, setProfTaxRate] = useState(10);
  const [profSaving, setProfSaving] = useState(false);

  // Printable & email modals
  const [printingInvoice, setPrintingInvoice] = useState<InvoiceItem | null>(null);
  const [printingProposal, setPrintingProposal] = useState<ProjectItem | null>(null);
  const [emailingInvoice, setEmailingInvoice] = useState<InvoiceItem | null>(null);
  const [clientEmailInput, setClientEmailInput] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  // Strict confirmation dialog state for every delete action
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "project" | "milestone" | "invoice" | "expense" | "bookmark";
    id: string;
    title: string;
    warning: string;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  // New project form + anti-double-submit guards (prevents mobile double tap duplication)
  const [prjTitle, setPrjTitle] = useState("");
  const [prjClient, setPrjClient] = useState("");
  const [prjBudget, setPrjBudget] = useState("");
  const [prjDeadline, setPrjDeadline] = useState("");
  const [prjScope, setPrjScope] = useState("");
  const [prjError, setPrjError] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const submittingProjectRef = useRef(false);

  // Live stopwatch
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [timerProjectId, setTimerProjectId] = useState("");
  const [timerNote, setTimerNote] = useState("");
  const [timerBillable, setTimerBillable] = useState(true);
  const submittingTimeRef = useRef(false);

  // New invoice form + auto-issue & sorting filters
  const [invProjectId, setInvProjectId] = useState("");
  const [invClient, setInvClient] = useState("");
  const [invProject, setInvProject] = useState("");
  const [invAmount, setInvAmount] = useState("");
  const [invDue, setInvDue] = useState("");
  const [invError, setInvError] = useState("");
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [autoIssuingInvoice, setAutoIssuingInvoice] = useState(false);
  const [autoInvoiceTarget, setAutoInvoiceTarget] = useState("all_unbilled");
  const [invoiceFilterProject, setInvoiceFilterProject] = useState("all");
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState("all");
  const submittingInvoiceRef = useRef(false);

  // New expense form
  const [expCategory, setExpCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState("");
  const [expError, setExpError] = useState("");

  // RSS Insights & Bookmarks state
  const [niche, setNiche] = useState<string>("tech");
  const [rssLangOverride, setRssLangOverride] = useState<"id" | "en" | null>(null);
  const rssLang: "id" | "en" = rssLangOverride ?? lang;
  const [insightsView, setInsightsView] = useState<"feed" | "saved">("feed");
  const [customRssInput, setCustomRssInput] = useState("");
  const [activeCustomRss, setActiveCustomRss] = useState("");
  const [rssArticles, setRssArticles] = useState<RssArticle[]>([]);
  const [rssLoading, setRssLoading] = useState(false);
  const [rssError, setRssError] = useState("");
  const [bookmarkNotes, setBookmarkNotes] = useState<Record<string, string>>({});

  // Rate Calculator state
  const [calcTargetMonthly, setCalcTargetMonthly] = useState(15000000);
  const [calcExpensesMonthly, setCalcExpensesMonthly] = useState(2000000);
  const [calcBillableHoursWeek, setCalcBillableHoursWeek] = useState(25);
  const [calcProjectHours, setCalcProjectHours] = useState(32);
  const [calcBufferPct, setCalcBufferPct] = useState(20);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? "" : cur));
    }, 2800);
  }, []);

  // 1. Load authenticated workspace from real database backend
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const loadWorkspace = async () => {
      setLoadingWorkspace(true);
      setWorkspaceError("");
      try {
        const res = await fetch("/api/workspace");
        if (!active) return;
        if (res.status === 401) {
          router.replace("/auth?mode=login&reason=auth_required");
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat workspace.");
        }

        setUser(data.user);
        setNiche(searchParams.get("niche") || data.user.niche || "tech");
        if (searchParams.get("checkout") === "premium" && data.user.plan !== "premium") {
          setUpgradeModalOpen(true);
        }

        // If returning from Midtrans Snap payment page (?order_id=SUB-...), verify status directly with Midtrans
        const returnedOrderId = searchParams.get("order_id");
        if (returnedOrderId) {
          fetch(`/api/billing/status?orderId=${encodeURIComponent(returnedOrderId)}`)
            .then((r) => r.json())
            .then((statusData) => {
              if (!active) return;
              if (statusData?.paid && statusData.user) {
                setUser(statusData.user);
                showToast("Pembayaran Midtrans terverifikasi lunas. Paket Premium aktif.");
              } else if (statusData?.message) {
                showToast(statusData.message);
              }
            })
            .catch(() => {
              // Ignore transient status poll error
            });
        }
        setProjects(data.projects || []);
        setTimeEntries(data.timeEntries || []);
        setInvoices(data.invoices || []);
        setExpenses(data.expenses || []);
        setBookmarks(data.bookmarks || []);
        setSubscriptions(data.subscriptions || []);
        setMilestones(data.milestones || []);

        setProfName(data.user.name || "");
        setProfBusinessName(data.user.businessName || "");
        setProfBankInfo(data.user.bankInfo || "");
        setProfAddress(data.user.businessAddress || "");
        setProfTaxRate(
          typeof data.user.taxRate === "number" ? data.user.taxRate : 10
        );

        const notesMap: Record<string, string> = {};
        for (const b of data.bookmarks || []) {
          notesMap[b.id] = b.note || "";
        }
        setBookmarkNotes(notesMap);
      } catch (err) {
        if (!active) return;
        setWorkspaceError(
          err instanceof Error ? err.message : "Gagal terhubung ke server."
        );
      } finally {
        if (active) {
          setLoadingWorkspace(false);
        }
      }
    };
    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [router, searchParams, showToast, reloadTick]);

  // Escape closes modals & mobile menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setPrintingInvoice(null);
        setPrintingProposal(null);
        setEmailingInvoice(null);
        setUpgradeModalOpen(false);
        setConfirmDelete(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Stopwatch tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const currentPlan: PlanTier = user?.plan || "free";
  const limits = PLAN_LIMITS[currentPlan];

  // Fetch RSS articles based on plan tier & language
  const loadRss = useCallback(
    async (
      targetNiche: string,
      tier: PlanTier,
      lang: "id" | "en",
      customUrl = "",
      forceRefresh = false
    ) => {
      setRssLoading(true);
      setRssError("");
      try {
        const params = new URLSearchParams();
        params.set("niche", targetNiche);
        params.set("tier", tier);
        params.set("lang", lang);
        if (customUrl && tier === "premium") {
          params.set("customUrl", customUrl);
        }
        if (forceRefresh) params.set("refresh", "1");

        const res = await fetch(`/api/rss?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat feed RSS.");
        }
        setRssArticles(data.articles || []);
      } catch (err) {
        setRssArticles([]);
        setRssError(
          err instanceof Error
            ? err.message
            : "Tidak dapat terhubung ke sumber RSS."
        );
      } finally {
        setRssLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadRss(niche, currentPlan, rssLang, activeCustomRss);
      }
    });
    return () => {
      active = false;
    };
  }, [user, niche, currentPlan, rssLang, activeCustomRss, loadRss]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/auth?mode=login");
    router.refresh();
  };

  const handleSwitchPlan = async (nextPlan: PlanTier) => {
    setBillingBusy(true);
    setBillingError("");
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: nextPlan, paymentMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBillingError(
          data.error || "Gagal memproses pembayaran melalui Midtrans."
        );
        return;
      }

      if (data.mode === "midtrans" && data.redirectUrl) {
        setSubscriptions((prev) => [data.subscription, ...prev]);
        window.location.href = data.redirectUrl;
        return;
      }

      if (data.mode === "promo") {
        setUser(data.user);
        setSubscriptions((prev) => [data.subscription, ...prev]);
        setUpgradeModalOpen(false);
        showToast("Promo Peluncuran aktif! Semua fitur Premium kini terbuka gratis.");
        return;
      }

      // Downgrade to free
      setUser(data.user);
      setSubscriptions((prev) => [data.subscription, ...prev]);
      setActiveCustomRss("");
      setUpgradeModalOpen(false);
      showToast("Paket akun diubah ke Gratis.");
    } finally {
      setBillingBusy(false);
    }
  };

  const projectLimitReached = projects.length >= limits.maxProjects;
  const invoiceLimitReached = invoices.length >= limits.maxInvoices;

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingProjectRef.current) return;
    setPrjError("");
    if (projectLimitReached) {
      setUpgradeModalOpen(true);
      return;
    }
    if (!prjTitle.trim() || !prjClient.trim()) {
      setPrjError("Nama proyek dan nama klien wajib diisi.");
      return;
    }
    submittingProjectRef.current = true;
    setSavingProject(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "project",
          title: prjTitle,
          client: prjClient,
          budget: Number(prjBudget) || 0,
          deadline: prjDeadline,
          scopeNote: prjScope,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "PLAN_LIMIT") setUpgradeModalOpen(true);
        setPrjError(data.error || "Gagal menyimpan proyek.");
        return;
      }
      setProjects((prev) =>
        prev.some((p) => p.id === data.item.id) ? prev : [data.item, ...prev]
      );
      setPrjTitle("");
      setPrjClient("");
      setPrjBudget("");
      setPrjDeadline("");
      setPrjScope("");
      showToast("Proyek berhasil disimpan.");
    } catch {
      setPrjError("Gagal terhubung ke server. Coba lagi.");
    } finally {
      submittingProjectRef.current = false;
      setSavingProject(false);
    }
  };

  const handleUpdateProjectStatus = async (id: string, status: ProjectStatus) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
    await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "project", id, status }),
    });
  };

  const requestDeleteProject = (project: ProjectItem) => {
    setConfirmDelete({
      type: "project",
      id: project.id,
      title: `Hapus proyek "${project.title}"?`,
      warning:
        "Proyek beserta seluruh milestone di dalamnya akan dihapus permanen dan tautan Portal Klien proyek ini tidak lagi dapat diakses.",
    });
  };

  const requestDeleteMilestone = (milestone: MilestoneItem) => {
    setConfirmDelete({
      type: "milestone",
      id: milestone.id,
      title: `Hapus milestone "${milestone.title}"?`,
      warning: "Milestone ini akan dihapus permanen dari daftar deliverable proyek.",
    });
  };

  const requestDeleteInvoice = (invoice: InvoiceItem) => {
    setConfirmDelete({
      type: "invoice",
      id: invoice.id,
      title: `Hapus invoice ${invoice.number}?`,
      warning: `Tagihan untuk ${invoice.client} (${formatRupiah(invoice.amount)}) akan dihapus permanen dari catatan keuangan Anda.`,
    });
  };

  const requestDeleteExpense = (expense: ExpenseItem) => {
    setConfirmDelete({
      type: "expense",
      id: expense.id,
      title: `Hapus pengeluaran "${expense.description}"?`,
      warning: `Catatan pengeluaran sebesar ${formatRupiah(expense.amount)} akan dihapus permanen.`,
    });
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDelete || deletingItem) return;
    setDeletingItem(true);
    const { type, id } = confirmDelete;
    try {
      const res = await fetch(
        `/api/workspace?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        showToast("Gagal menghapus data. Silakan coba lagi.");
        return;
      }
      if (type === "project") {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setMilestones((prev) => prev.filter((m) => m.projectId !== id));
        showToast("Proyek berhasil dihapus.");
      } else if (type === "milestone") {
        setMilestones((prev) => prev.filter((m) => m.id !== id));
        showToast("Milestone berhasil dihapus.");
      } else if (type === "invoice") {
        setInvoices((prev) => prev.filter((inv) => inv.id !== id));
        showToast("Invoice berhasil dihapus.");
      } else if (type === "expense") {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        showToast("Pengeluaran berhasil dihapus.");
      } else if (type === "bookmark") {
        setBookmarks((prev) => prev.filter((b) => b.id !== id));
        showToast("Artikel dihapus dari simpanan.");
      }
      setConfirmDelete(null);
    } finally {
      setDeletingItem(false);
    }
  };

  const handleCopyPortalLink = async (project: ProjectItem) => {
    if (!limits.clientPortal) {
      setUpgradeModalOpen(true);
      return;
    }
    const url = `${window.location.origin}/portal/${project.shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link Portal Klien tersalin ke clipboard.");
    } catch {
      showToast(`Portal siap: /portal/${project.shareToken}`);
    }
  };

  const handleOpenProposal = (project: ProjectItem) => {
    if (!limits.proposalPdf) {
      setUpgradeModalOpen(true);
      return;
    }
    setPrintingProposal(project);
  };

  const handleSaveTimer = async () => {
    if (timerSec < 5 || submittingTimeRef.current) return;
    submittingTimeRef.current = true;
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "time",
          projectId: timerProjectId || projects[0]?.id || "umum",
          note: timerNote,
          durationSec: timerSec,
          billable: timerBillable,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setTimeEntries((prev) => [data.item, ...prev]);
        setTimerRunning(false);
        setTimerSec(0);
        setTimerNote("");
        showToast("Log waktu tersimpan.");
      }
    } finally {
      submittingTimeRef.current = false;
    }
  };

  const handleSelectInvoiceProject = (projectId: string) => {
    setInvProjectId(projectId);
    setInvError("");
    const found = projects.find((p) => p.id === projectId);
    if (found) {
      setInvClient(found.client);
      setInvProject(found.title);
      if (found.budget > 0) setInvAmount(String(found.budget));
      if (found.deadline && /^\d{4}-\d{2}-\d{2}$/.test(found.deadline)) {
        setInvDue(found.deadline);
      }
    }
  };

  const handleAutoIssueFromProjects = async () => {
    if (autoIssuingInvoice || submittingInvoiceRef.current) return;
    setInvError("");
    if (invoiceLimitReached) {
      setUpgradeModalOpen(true);
      return;
    }

    const billedProjectIds = new Set(
      invoices.map((i) => i.projectId).filter(Boolean)
    );
    const targets =
      autoInvoiceTarget === "all_unbilled"
        ? projects.filter((p) => !billedProjectIds.has(p.id) && p.budget > 0)
        : projects.filter((p) => p.id === autoInvoiceTarget);

    if (targets.length === 0) {
      setInvError(
        autoInvoiceTarget === "all_unbilled"
          ? "Semua proyek bernilai > Rp 0 sudah memiliki invoice, atau belum ada proyek dengan nilai kontrak."
          : "Pilih proyek yang memiliki nilai kontrak lebih dari Rp 0."
      );
      return;
    }

    if (targets.some((p) => p.budget <= 0)) {
      setInvError(
        "Proyek yang dipilih memiliki nilai Rp 0. Isi nominal tagihan di formulir bawah untuk menerbitkan invoice."
      );
      return;
    }

    submittingInvoiceRef.current = true;
    setAutoIssuingInvoice(true);
    try {
      const created: InvoiceItem[] = [];
      for (const p of targets) {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "invoice",
            projectId: p.id,
            client: p.client,
            projectTitle: p.title,
            amount: p.budget,
            dueDate: p.deadline || "7 hari kerja",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.code === "PLAN_LIMIT") {
            setUpgradeModalOpen(true);
            break;
          }
          setInvError(data.error || "Sebagian invoice gagal diterbitkan.");
          break;
        }
        if (data.item) created.push(data.item);
      }
      if (created.length > 0) {
        setInvoices((prev) => [...created.reverse(), ...prev]);
        showToast(
          created.length === 1
            ? `Invoice ${created[0].number} otomatis diterbitkan dari proyek.`
            : `${created.length} invoice otomatis diterbitkan dari proyek Anda.`
        );
      }
    } finally {
      submittingInvoiceRef.current = false;
      setAutoIssuingInvoice(false);
    }
  };

  const handleAddInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingInvoiceRef.current) return;
    setInvError("");
    if (invoiceLimitReached) {
      setUpgradeModalOpen(true);
      return;
    }
    const numericAmount = Number(invAmount);
    if (!invClient.trim() || !invProject.trim() || numericAmount <= 0) {
      setInvError("Isi nama klien, deskripsi tagihan, dan nominal lebih dari 0.");
      return;
    }
    submittingInvoiceRef.current = true;
    setSavingInvoice(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "invoice",
          projectId: invProjectId || null,
          client: invClient,
          projectTitle: invProject,
          amount: numericAmount,
          dueDate: invDue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "PLAN_LIMIT") setUpgradeModalOpen(true);
        setInvError(data.error || "Gagal menerbitkan invoice.");
        return;
      }
      setInvoices((prev) => [data.item, ...prev]);
      setInvProjectId("");
      setInvClient("");
      setInvProject("");
      setInvAmount("");
      setInvDue("");
      showToast(`Invoice ${data.item.number} diterbitkan.`);
    } finally {
      submittingInvoiceRef.current = false;
      setSavingInvoice(false);
    }
  };

  const handleInvoiceStatus = async (id: string, status: InvoiceStatus) => {
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === id ? { ...inv, status } : inv))
    );
    await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "invoice", id, status }),
    });
  };

  const buildReminderText = (inv: InvoiceItem) => {
    const paymentNote = user?.bankInfo
      ? ` Pembayaran dapat ditransfer ke: ${user.bankInfo}.`
      : "";
    const sender = user?.businessName || user?.name || "KARYA";
    return `Halo ${inv.client}, izin mengingatkan tagihan ${inv.number} untuk "${inv.projectTitle}" sebesar ${formatRupiah(inv.amount)} dengan jatuh tempo ${inv.dueDate}.${paymentNote} Terima kasih atas kerja samanya. (${sender})`;
  };

  const handleAddMilestone = async (projectId: string) => {
    const title = (milestoneInputs[projectId] || "").trim();
    if (!title) return;
    const res = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "milestone", projectId, title }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setMilestones((prev) => [...prev, data.item]);
      setMilestoneInputs((prev) => ({ ...prev, [projectId]: "" }));
      showToast("Milestone ditambahkan.");
    }
  };

  const handleToggleMilestone = async (m: MilestoneItem) => {
    const nextCompleted = !m.completed;
    setMilestones((prev) =>
      prev.map((item) =>
        item.id === m.id ? { ...item, completed: nextCompleted } : item
      )
    );
    await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "milestone",
        id: m.id,
        completed: nextCompleted,
      }),
    });
  };

  const handleDeleteMilestone = (m: MilestoneItem) => {
    requestDeleteMilestone(m);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSaving(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "profile",
          name: profName,
          businessName: profBusinessName,
          bankInfo: profBankInfo,
          businessAddress: profAddress,
          taxRate: profTaxRate,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        showToast("Profil bisnis dan info rekening berhasil disimpan.");
      } else {
        showToast(data.error || "Gagal menyimpan profil.");
      }
    } finally {
      setProfSaving(false);
    }
  };

  const downloadCsv = (filename: string, rows: string[][]) => {
    const escapeCell = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const csvContent =
      "\uFEFF" + rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`File ${filename} berhasil diunduh.`);
  };

  const handleExportInvoicesCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const rows: string[][] = [
      ["Nomor Invoice", "Klien", "Deskripsi", "Nominal (IDR)", "Jatuh Tempo", "Status"],
      ...invoices.map((i) => [
        i.number,
        i.client,
        i.projectTitle,
        String(i.amount),
        i.dueDate,
        i.status,
      ]),
    ];
    downloadCsv(`karya-invoice-${today}.csv`, rows);
  };

  const handleExportExpensesCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const rows: string[][] = [
      ["Tanggal", "Kategori", "Deskripsi", "Nominal (IDR)"],
      ...expenses.map((e) => [e.date, e.category, e.description, String(e.amount)]),
    ];
    downloadCsv(`karya-pengeluaran-${today}.csv`, rows);
  };

  const handleExportCombinedCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const rows: string[][] = [
      ["Tipe", "Tanggal/Jatuh Tempo", "Kategori/Klien", "Keterangan", "Nominal (IDR)", "Status"],
      ...invoices.map((i) => [
        "Pemasukan (Invoice)",
        i.dueDate,
        i.client,
        `${i.number} - ${i.projectTitle}`,
        String(i.amount),
        i.status,
      ]),
      ...expenses.map((e) => [
        "Pengeluaran",
        e.date,
        e.category,
        e.description,
        String(-e.amount),
        "Tercatat",
      ]),
      ["Ringkasan", today, "Pemasukan Lunas", "Total invoice berstatus Lunas", String(paidIncome), ""],
      ["Ringkasan", today, "Total Pengeluaran", "Total biaya operasional", String(-totalExpenses), ""],
      ["Ringkasan", today, `Estimasi Pajak (${activeTaxRate}%)`, "Sisihan pajak dari pemasukan lunas", String(-taxBuffer), ""],
      ["Ringkasan", today, "Laba Bersih", "Pemasukan Lunas - Pengeluaran - Pajak", String(netProfit), ""],
    ];
    downloadCsv(`karya-laporan-keuangan-${today}.csv`, rows);
  };

  const handleCopyReminder = async (inv: InvoiceItem) => {
    const text = buildReminderText(inv);
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Pesan penagihan ${inv.number} tersalin.`);
    } catch {
      showToast("Gagal menyalin otomatis. Gunakan tombol WhatsApp.");
    }
  };

  const handleSendInvoiceEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailingInvoice) return;
    setSendingEmail(true);
    try {
      const res = await fetch("/api/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: emailingInvoice.id,
          recipientEmail: clientEmailInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengirim email invoice.");
        return;
      }
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === emailingInvoice.id && inv.status === "Draft"
            ? { ...inv, status: "Terkirim" }
            : inv
        )
      );
      setEmailingInvoice(null);
      setClientEmailInput("");
      showToast(data.message || "Email invoice diproses.");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpError("");
    const amount = Number(expAmount);
    if (!expDesc.trim() || amount <= 0) {
      setExpError("Isi deskripsi pengeluaran dan nominal lebih dari 0.");
      return;
    }
    const res = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "expense",
        category: expCategory,
        description: expDesc,
        amount,
        date: expDate,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setExpError(data.error || "Gagal menyimpan pengeluaran.");
      return;
    }
    setExpenses((prev) => [data.item, ...prev]);
    setExpDesc("");
    setExpAmount("");
    setExpDate("");
    showToast("Pengeluaran dicatat.");
  };

  const handleToggleBookmark = async (article: RssArticle) => {
    const existing = bookmarks.find((b) => b.articleUrl === article.link);
    if (existing) {
      setConfirmDelete({
        type: "bookmark",
        id: existing.id,
        title: `Hapus bookmark "${existing.title}"?`,
        warning:
          "Artikel beserta catatan pribadi yang Anda simpan pada bookmark ini akan dihapus permanen.",
      });
      return;
    }

    const res = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "bookmark",
        articleUrl: article.link,
        title: article.title,
        source: article.source,
        snippet: article.snippet,
        note: "",
      }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setBookmarks((prev) => [data.item, ...prev]);
      setBookmarkNotes((prev) => ({ ...prev, [data.item.id]: data.item.note || "" }));
      showToast("Artikel disimpan ke Bookmark.");
    }
  };

  const handleSaveBookmarkNote = async (bookmarkId: string) => {
    const note = bookmarkNotes[bookmarkId] || "";
    const res = await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "bookmark", id: bookmarkId, note }),
    });
    if (res.ok) {
      setBookmarks((prev) =>
        prev.map((b) => (b.id === bookmarkId ? { ...b, note } : b))
      );
      showToast("Catatan artikel tersimpan.");
    }
  };

  // Real computed financial metrics
  const paidIncome = invoices
    .filter((i) => i.status === "Lunas")
    .reduce((sum, i) => sum + i.amount, 0);
  const pendingInvoices = invoices.filter(
    (i) => i.status === "Terkirim" || i.status === "Jatuh Tempo"
  );
  const pendingIncome = pendingInvoices.reduce((sum, i) => sum + i.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const activeTaxRate = typeof user?.taxRate === "number" ? user.taxRate : 10;
  const taxBuffer = Math.round(paidIncome * (activeTaxRate / 100));
  const netProfit = paidIncome - totalExpenses - taxBuffer;

  const totalBillableSec = timeEntries
    .filter((t) => t.billable)
    .reduce((sum, t) => sum + t.durationSec, 0);

  const monthlyHours = Math.max(1, calcBillableHoursWeek * 4);
  const baseHourlyRate = Math.ceil(
    (calcTargetMonthly + calcExpensesMonthly) / monthlyHours
  );
  const suggestedHourlyRate = Math.ceil(
    baseHourlyRate * (1 + calcBufferPct / 100)
  );
  const suggestedProjectPrice = suggestedHourlyRate * calcProjectHours;

  if (loadingWorkspace) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#EDECE8] px-6 text-center text-[#111111]">
        <BrandLogo />
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.14em] text-[#4A4A46]">
          Memuat workspace dari server...
        </p>
      </div>
    );
  }

  if (workspaceError || !user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#EDECE8] px-6 text-center text-[#111111]">
        <BrandLogo />
        <p className="mt-4 text-sm text-[#DC2626]">
          {workspaceError || "Sesi akun tidak ditemukan."}
        </p>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="min-h-[44px] rounded-xl bg-[#111111] px-5 text-sm font-medium text-white"
          >
            Muat Ulang
          </button>
          <Link
            href="/auth?mode=login"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#111111]/25 px-5 text-sm font-medium"
          >
            Halaman Masuk
          </Link>
        </div>
      </div>
    );
  }

  const shellBg = darkMode ? "bg-[#0B1222] text-[#F4F6FB]" : "bg-[#EDECE8] text-[#111111]";
  const cardSurface = darkMode
    ? "border-white/14 bg-[#121C33] text-[#F4F6FB]"
    : "border-[#111111]/12 bg-white text-[#111111]";
  const mutedText = darkMode ? "text-[#B6C4E0]" : "text-[#4A4A46]";
  const inputSurface = darkMode
    ? "border-white/20 bg-[#0B1222] text-white placeholder:text-[#8DA0C6]"
    : "border-[#111111]/20 bg-[#F7F6F3] text-[#111111] placeholder:text-[#5C5C57]";

  return (
    <div className={`min-h-dvh transition-colors duration-200 ${shellBg}`}>
      {/* Subtle live toast notification */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed right-5 bottom-5 z-50 rounded-xl bg-[#111111] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Strict Delete Validation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${cardSurface}`}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#DC2626]">
              KONFIRMASI PENGHAPUSAN
            </p>
            <h2
              id="confirm-delete-title"
              className="mt-1 font-serif text-2xl leading-snug"
            >
              {confirmDelete.title}
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
              {confirmDelete.warning}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[42px] rounded-xl border border-current/25 px-4 text-xs font-medium hover:bg-current/5 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingItem}
                onClick={executeConfirmedDelete}
                className="min-h-[42px] rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {deletingItem ? "Menghapus..." : "Ya, Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Billing & Plan Upgrade Modal */}
      {upgradeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-modal-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 text-[#111111] shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
                  LANGGANAN & PAKET AKUN
                </p>
                <h2 id="plan-modal-title" className="mt-1 font-serif text-3xl">
                  Kelola paket workspace Anda
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUpgradeModalOpen(false)}
                className="min-h-[40px] rounded-lg border border-[#111111]/20 px-3 text-xs font-medium"
              >
                Tutup
              </button>
            </div>

            {billingError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/8 p-4 text-xs text-[#991B1B]"
              >
                <p className="font-semibold">{billingError}</p>
                <p className="mt-1 text-[#7F1D1D]">
                  Isi <code className="font-mono">MIDTRANS_SERVER_KEY</code> dari
                  Midtrans Sandbox/Production Dashboard di{" "}
                  <code className="font-mono">.env.local</code>, lalu restart
                  server agar tombol pembayaran langsung membuka halaman Midtrans
                  Snap.
                </p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border border-[#111111]/15 bg-[#F7F6F3] p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-2xl">Gratis</span>
                      <span className="font-mono text-xs text-[#4A4A46]">
                        Rp 0/bln
                      </span>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-[#3F3F3B]">
                      <li>Hingga 3 proyek aktif & 3 invoice PDF</li>
                      <li>Expense Tracker & template pesan tagih</li>
                      <li>Bookmark artikel & update tren RSS standar</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    disabled={currentPlan === "free" || billingBusy}
                    onClick={() => handleSwitchPlan("free")}
                    className="mt-5 min-h-[42px] w-full rounded-xl border border-[#111111]/25 text-xs font-medium disabled:opacity-50"
                  >
                    {currentPlan === "free" ? "Paket Aktif Saat Ini" : "Pindah ke Gratis"}
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#2E4BFF] bg-[#0B1A3A] p-5 text-white">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-serif text-2xl">Premium</span>
                      {PREMIUM_PROMO_ACTIVE ? (
                        <span className="rounded-md bg-[#10B981] px-2 py-0.5 font-mono text-[10px] font-bold text-[#062B20]">
                          PROMO PELUNCURAN
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-[#C7D6FF]">
                          Rp 99.000/bln
                        </span>
                      )}
                    </div>
                    {PREMIUM_PROMO_ACTIVE && (
                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-2xl font-bold text-white">
                          Rp 0
                        </span>
                        <span className="font-mono text-xs text-[#9BB8FF] line-through">
                          Rp 99.000/bln
                        </span>
                        <span className="text-[11px] text-[#86EFAC]">
                          (Gratis selama masa promo)
                        </span>
                      </div>
                    )}
                    <ul className="mt-4 space-y-2 text-xs text-[#DCE6FF]">
                      <li>Proyek & invoice tanpa batas</li>
                      <li>Generator Proposal & Scope of Work PDF</li>
                      <li>Portal Progres Klien (Read-Only Link)</li>
                      <li>Analitik Effective Hourly Rate (Rp/jam)</li>
                      <li>Update tren RSS Premium & URL RSS kustom</li>
                    </ul>

                    {currentPlan !== "premium" && !PREMIUM_PROMO_ACTIVE && (
                      <div className="mt-4">
                        <label
                          htmlFor="billing-method"
                          className="block font-mono text-[10px] uppercase text-[#C7D6FF]"
                        >
                          Metode Pembayaran (Midtrans Snap)
                        </label>
                        <select
                          id="billing-method"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="mt-1 min-h-[38px] w-full rounded-lg border border-white/20 bg-[#142754] px-2.5 text-xs text-white"
                        >
                          <option value="QRIS">QRIS</option>
                          <option value="Virtual Account">Virtual Account Bank</option>
                          <option value="Kartu Kredit">Kartu Kredit / Debit</option>
                        </select>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={currentPlan === "premium" || billingBusy}
                    onClick={() => handleSwitchPlan("premium")}
                    className="mt-5 min-h-[42px] w-full rounded-xl bg-white text-xs font-semibold text-[#111111] hover:bg-[#EDECE8] disabled:opacity-60"
                  >
                    {currentPlan === "premium"
                      ? "Paket Aktif Saat Ini"
                      : billingBusy
                      ? PREMIUM_PROMO_ACTIVE
                        ? "Mengaktifkan Promo..."
                        : "Menghubungkan Midtrans..."
                      : PREMIUM_PROMO_ACTIVE
                      ? "Aktifkan Premium Gratis (Promo Rp 0)"
                      : "Bayar via Midtrans (Rp 99.000)"}
                  </button>
                </div>
              </div>

            {subscriptions.length > 0 && (
              <div className="mt-6 border-t border-[#111111]/12 pt-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#4A4A46]">
                  Riwayat Transaksi Paket
                </p>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {subscriptions.slice(0, 4).map((sub) => (
                    <li
                      key={sub.id}
                      className="flex items-center justify-between rounded-lg bg-[#F7F6F3] px-3 py-2"
                    >
                      <span className="font-mono">
                        {sub.id} · {sub.plan.toUpperCase()} ({sub.paymentMethod})
                      </span>
                      <span className="font-mono font-semibold">
                        {formatRupiah(sub.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable Proposal & Scope of Work PDF Modal (Premium) */}
      {printingProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-8 text-[#111111] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#111111]/15 pb-5">
              <div>
                <BrandLogo />
                <p className="mt-2 font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
                  PROPOSAL & PERJANJIAN RUANG LINGKUP KERJA (SOW)
                </p>
              </div>
              <span className="font-mono text-xs text-[#4A4A46]">
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-[#F7F6F3] p-4">
                <p className="font-mono text-[10px] uppercase text-[#4A4A46]">
                  Pihak Pelaksana (Freelancer)
                </p>
                <p className="mt-1 font-semibold">
                  {user.businessName || user.name}
                </p>
                <p className="text-xs text-[#4A4A46]">{user.email}</p>
                {user.businessAddress && (
                  <p className="mt-0.5 text-xs text-[#4A4A46]">
                    {user.businessAddress}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-[#F7F6F3] p-4">
                <p className="font-mono text-[10px] uppercase text-[#4A4A46]">
                  Pihak Klien
                </p>
                <p className="mt-1 font-semibold">{printingProposal.client}</p>
                <p className="text-xs text-[#4A4A46]">
                  Tenggat: {printingProposal.deadline}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm">
              <div>
                <h3 className="font-mono text-xs uppercase text-[#4A4A46]">
                  1. Judul Proyek
                </h3>
                <p className="mt-1 text-base font-semibold">
                  {printingProposal.title}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase text-[#4A4A46]">
                  2. Ruang Lingkup Deliverable & Batas Revisi
                </h3>
                <p className="mt-1 leading-relaxed text-[#2A2A27]">
                  {printingProposal.scopeNote}
                </p>
                <p className="mt-1 text-xs text-[#4A4A46]">
                  Permintaan fitur atau perubahan di luar ruang lingkup di atas
                  akan dihitung sebagai penambahan biaya terpisah.
                </p>
              </div>

              <div className="rounded-xl bg-[#EDECE8] p-4">
                <h3 className="font-mono text-xs uppercase text-[#4A4A46]">
                  3. Nilai Kontrak & Skema Pembayaran
                </h3>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-sm">Total Nilai Proyek</span>
                  <span className="font-mono text-xl font-semibold">
                    {formatRupiah(printingProposal.budget)}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#111111]/10 pt-2 text-xs text-[#4A4A46]">
                  <span>
                    Termin 1 (DP 50%):{" "}
                    <strong className="text-[#111111]">
                      {formatRupiah(Math.round(printingProposal.budget * 0.5))}
                    </strong>
                  </span>
                  <span>
                    Termin 2 (Pelunasan 50%):{" "}
                    <strong className="text-[#111111]">
                      {formatRupiah(
                        printingProposal.budget -
                          Math.round(printingProposal.budget * 0.5)
                      )}
                    </strong>
                  </span>
                </div>
                {user.bankInfo && (
                  <p className="mt-2 border-t border-[#111111]/10 pt-2 text-xs text-[#111111]">
                    <span className="text-[#4A4A46]">Rekening Pembayaran: </span>
                    <strong>{user.bankInfo}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-8 text-center text-xs">
              <div>
                <p className="text-[#4A4A46]">Disetujui oleh Pelaksana,</p>
                <div className="mt-14 border-t border-[#111111]/30 pt-2 font-semibold">
                  {user.name}
                </div>
              </div>
              <div>
                <p className="text-[#4A4A46]">Disetujui oleh Klien,</p>
                <div className="mt-14 border-t border-[#111111]/30 pt-2 font-semibold">
                  {printingProposal.client}
                </div>
              </div>
            </div>

            <div className="no-print mt-8 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPrintingProposal(null)}
                className="min-h-[44px] rounded-lg border border-[#111111]/20 px-4 text-sm font-medium text-[#111111]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] rounded-lg bg-[#111111] px-5 text-sm font-medium text-white"
              >
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Invoice Email Modal */}
      {emailingInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSendInvoiceEmail}
            className="w-full max-w-md rounded-2xl bg-white p-6 text-[#111111] shadow-2xl"
          >
            <h2 className="font-serif text-2xl">
              Kirim Invoice {emailingInvoice.number}
            </h2>
            <p className="mt-1 text-xs text-[#4A4A46]">
              Kirim rincian tagihan ({formatRupiah(emailingInvoice.amount)})
              langsung ke email klien {emailingInvoice.client}.
            </p>
            <div className="mt-4">
              <label htmlFor="send-inv-email" className="block text-xs font-medium">
                Email Klien
              </label>
              <input
                id="send-inv-email"
                type="email"
                required
                value={clientEmailInput}
                onChange={(e) => setClientEmailInput(e.target.value)}
                placeholder="klien@perusahaan.com"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#111111]/20 bg-[#F7F6F3] px-3 text-sm"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmailingInvoice(null);
                  setClientEmailInput("");
                }}
                className="min-h-[42px] rounded-xl border border-[#111111]/20 px-4 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sendingEmail}
                className="min-h-[42px] rounded-xl bg-[#2E4BFF] px-5 text-xs font-medium text-white disabled:opacity-60"
              >
                {sendingEmail ? "Mengirim..." : "Kirim Email Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Invoice PDF Modal */}
      {printingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-[#111111] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#111111]/15 pb-4">
              <div>
                <BrandLogo />
                <p className="mt-2 font-mono text-xs text-[#4A4A46]">
                  {printingInvoice.number}
                </p>
              </div>
              <span className="rounded-md bg-[#111111] px-2.5 py-1 font-mono text-xs text-white">
                {printingInvoice.status}
              </span>
            </div>
            <div className="mt-6 space-y-2 text-sm">
              <p>
                <span className="text-[#4A4A46]">Diterbitkan oleh: </span>
                <strong className="font-semibold">
                  {user.businessName || user.name}
                </strong>{" "}
                ({user.email})
              </p>
              {user.businessAddress && (
                <p>
                  <span className="text-[#4A4A46]">Alamat: </span>
                  {user.businessAddress}
                </p>
              )}
              <p>
                <span className="text-[#4A4A46]">Ditagihkan kepada: </span>
                <strong className="font-semibold">{printingInvoice.client}</strong>
              </p>
              <p>
                <span className="text-[#4A4A46]">Deskripsi: </span>
                {printingInvoice.projectTitle}
              </p>
              <p>
                <span className="text-[#4A4A46]">Jatuh Tempo: </span>
                {printingInvoice.dueDate}
              </p>
              {user.bankInfo && (
                <p className="rounded-lg bg-[#F7F6F3] p-2.5 text-xs">
                  <span className="text-[#4A4A46]">Transfer Pembayaran: </span>
                  <strong className="font-semibold">{user.bankInfo}</strong>
                </p>
              )}
            </div>
            <div className="mt-6 flex items-center justify-between rounded-xl bg-[#EDECE8] p-4">
              <span className="text-sm font-medium">Total Tagihan</span>
              <span className="font-mono text-xl font-semibold">
                {formatRupiah(printingInvoice.amount)}
              </span>
            </div>
            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPrintingInvoice(null)}
                className="min-h-[44px] rounded-lg border border-[#111111]/20 px-4 text-sm font-medium text-[#111111]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] rounded-lg bg-[#111111] px-5 text-sm font-medium text-white"
              >
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="no-print flex min-h-dvh">
        {/* Desktop Sidebar Shell */}
        <aside
          aria-label="Navigasi workspace"
          className={`hidden shrink-0 flex-col justify-between border-r transition-all duration-200 md:flex ${
            sidebarCollapsed ? "w-[82px]" : "w-[260px]"
          } ${
            darkMode
              ? "border-white/12 bg-[#0E172B]"
              : "border-[#111111]/12 bg-[#E5E3DD]"
          }`}
        >
          <div className="p-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                title="Kembali ke Landing Page"
                className="inline-flex items-center"
              >
                <BrandLogo inverted={darkMode} compact={sidebarCollapsed} />
              </Link>
              <button
                type="button"
                aria-expanded={!sidebarCollapsed}
                aria-label={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
                onClick={() => setSidebarCollapsed((c) => !c)}
                className={`min-h-[38px] min-w-[38px] rounded-lg border text-xs font-mono ${
                  darkMode
                    ? "border-white/20 hover:bg-white/10"
                    : "border-[#111111]/20 hover:bg-black/5"
                }`}
              >
                {sidebarCollapsed ? ">>" : "<<"}
              </button>
            </div>

            {!sidebarCollapsed && (
              <div
                className={`mt-5 rounded-xl border p-3 ${
                  darkMode
                    ? "border-white/12 bg-[#121C33]"
                    : "border-[#111111]/10 bg-white/75"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold">{user.name}</p>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] uppercase ${
                      currentPlan === "premium"
                        ? "bg-[#2E4BFF] text-white"
                        : darkMode
                        ? "bg-white/15 text-white"
                        : "bg-[#111111]/10 text-[#111111]"
                    }`}
                  >
                    {limits.label}
                  </span>
                </div>
                <p className={`mt-0.5 truncate text-[11px] ${mutedText}`}>
                  {user.email}
                </p>
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="mt-2.5 min-h-[32px] w-full rounded-lg bg-[#2E4BFF] px-2.5 text-[11px] font-medium text-white hover:bg-[#213AD6]"
                >
                  {currentPlan === "premium"
                    ? "Kelola Langganan"
                    : PREMIUM_PROMO_ACTIVE
                    ? "Klaim Premium Gratis"
                    : "Upgrade ke Premium"}
                </button>
                {user.isSuperAdmin && (
                  <Link
                    href="/superadmin"
                    className={`mt-2 inline-flex min-h-[32px] w-full items-center justify-center rounded-lg border px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                      darkMode
                        ? "border-[#6F9BFF]/40 bg-[#2E4BFF]/15 text-[#DCE6FF] hover:bg-[#2E4BFF]/30"
                        : "border-[#2E4BFF]/35 bg-[#2E4BFF]/8 text-[#1D3AA8] hover:bg-[#2E4BFF]/15"
                    }`}
                  >
                    Panel Superadmin
                  </Link>
                )}
              </div>
            )}

            <nav className="mt-6 space-y-5">
              {navGroups.map((grp) => (
                <div key={grp.group}>
                  {!sidebarCollapsed && (
                    <p
                      className={`mb-2 px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] ${mutedText}`}
                    >
                      {grp.group}
                    </p>
                  )}
                  <div className="space-y-1">
                    {grp.items.map((item) => {
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          aria-current={active ? "page" : undefined}
                          aria-label={item.label}
                          title={item.label}
                          className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors ${
                            active
                              ? darkMode
                                ? "bg-white text-[#111111]"
                                : "bg-[#111111] text-white"
                              : darkMode
                              ? "text-[#D4DEF2] hover:bg-white/10"
                              : "text-[#2A2A27] hover:bg-black/6"
                          }`}
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-[11px]">
                            {item.short}
                          </span>
                          {!sidebarCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className="space-y-2 border-t border-current/10 p-4">
            {/* Global Language Switcher (ID / EN) */}
            <div
              role="group"
              aria-label={isEn ? "App language" : "Bahasa aplikasi"}
              className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${
                darkMode ? "border-white/20" : "border-[#111111]/20"
              }`}
            >
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`min-h-[34px] rounded-lg font-mono text-[11px] font-medium transition-colors ${
                  lang === "id"
                    ? darkMode
                      ? "bg-white text-[#111111]"
                      : "bg-[#111111] text-white"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`min-h-[34px] rounded-lg font-mono text-[11px] font-medium transition-colors ${
                  lang === "en"
                    ? darkMode
                      ? "bg-white text-[#111111]"
                      : "bg-[#111111] text-white"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className={`flex min-h-[42px] w-full items-center justify-center rounded-xl border px-3 text-xs font-mono uppercase tracking-[0.1em] ${
                darkMode
                  ? "border-white/20 hover:bg-white/10"
                  : "border-[#111111]/20 hover:bg-black/6"
              }`}
            >
              {sidebarCollapsed
                ? darkMode
                  ? isEn
                    ? "LIGHT"
                    : "TERANG"
                  : isEn
                  ? "DARK"
                  : "GELAP"
                : darkMode
                ? isEn
                  ? "Light Mode"
                  : "Mode Terang"
                : isEn
                ? "Dark Mode"
                : "Mode Gelap"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[42px] w-full items-center justify-center rounded-xl px-3 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/10"
            >
              {sidebarCollapsed ? "Out" : isEn ? "Sign Out" : "Keluar Akun"}
            </button>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Top Header */}
          <header
            className={`flex items-center justify-between border-b px-4 py-3 md:hidden ${
              darkMode
                ? "border-white/12 bg-[#0E172B]"
                : "border-[#111111]/12 bg-[#E5E3DD]"
            }`}
          >
            <Link href="/" className="inline-flex items-center">
              <BrandLogo inverted={darkMode} />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUpgradeModalOpen(true)}
                className="min-h-[40px] rounded-lg bg-[#2E4BFF] px-2.5 font-mono text-[11px] uppercase text-white"
              >
                {limits.label}
              </button>
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="min-h-[40px] rounded-lg bg-[#111111] px-3.5 text-sm font-medium text-white"
              >
                {mobileMenuOpen ? "Tutup" : "Menu"}
              </button>
            </div>
          </header>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div
              className={`border-b p-4 md:hidden ${
                darkMode
                  ? "border-white/12 bg-[#121C33]"
                  : "border-[#111111]/12 bg-white"
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-current/10 pb-3">
                <div>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className={`text-xs ${mutedText}`}>{user.email}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLang(lang === "id" ? "en" : "id")}
                    className="min-h-[38px] rounded-lg border border-current/20 px-3 font-mono text-xs uppercase"
                  >
                    {lang.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="min-h-[38px] rounded-lg border border-current/20 px-3 font-mono text-xs"
                  >
                    {darkMode
                      ? isEn
                        ? "Light"
                        : "Terang"
                      : isEn
                      ? "Dark"
                      : "Gelap"}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {navGroups.flatMap((g) => g.items).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[44px] rounded-xl px-3 text-left text-sm font-medium ${
                      activeTab === item.id
                        ? "bg-[#2E4BFF] text-white"
                        : darkMode
                        ? "bg-white/8 text-white"
                        : "bg-[#EDECE8] text-[#111111]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                {user.isSuperAdmin && (
                  <Link
                    href="/superadmin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#2E4BFF]/40 bg-[#2E4BFF]/12 px-3 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#2E4BFF]"
                  >
                    Panel Superadmin
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 min-h-[42px] w-full rounded-xl border border-[#DC2626]/30 text-xs font-medium text-[#DC2626]"
              >
                Keluar Akun
              </button>
            </div>
          )}

          {/* Active Timer Persistent Ribbon */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 ${
              darkMode
                ? "border-white/12 bg-[#0E172B]/80"
                : "border-[#111111]/10 bg-[#F5F4F0]"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  timerRunning ? "bg-[#10B981]" : "bg-[#9CA3AF]"
                }`}
                aria-hidden="true"
              />
              <span className="font-mono text-sm font-semibold">
                {formatDuration(timerSec)}
              </span>
              <span className={`text-xs ${mutedText}`}>
                {timerRunning
                  ? "Timer sedang berjalan"
                  : `${user.name} · Paket ${limits.label}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="min-h-[40px] rounded-lg bg-[#2E4BFF] px-4 text-xs font-medium text-white hover:bg-[#213AD6]"
              >
                {timerRunning ? "Jeda Timer" : "Mulai Timer"}
              </button>
              {timerSec >= 5 && (
                <button
                  type="button"
                  onClick={handleSaveTimer}
                  className={`min-h-[40px] rounded-lg border px-3 text-xs font-medium ${
                    darkMode
                      ? "border-white/25 text-white"
                      : "border-[#111111]/25 text-[#111111]"
                  }`}
                >
                  Simpan Log
                </button>
              )}
            </div>
          </div>

          {/* Content Container */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-8">
            {/* ==================== TAB: IKHTISAR ==================== */}
            {activeTab === "overview" && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-4xl leading-none md:text-5xl">
                      {isEn ? "Today's Focus" : "Fokus Hari Ini"}
                    </h1>
                    <p className={`mt-2 text-sm ${mutedText}`}>
                      {isEn
                        ? "Summary of active projects, monthly net profit, invoice reminders, and RSS industry trends."
                        : "Ringkasan proyek aktif, laba bersih bulanan, pengingat invoice, dan update tren industri menggunakan RSS."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("projects")}
                    className={`min-h-[44px] rounded-xl px-5 text-sm font-medium ${
                      darkMode
                        ? "bg-white text-[#111111]"
                        : "bg-[#111111] text-white"
                    }`}
                  >
                    {isEn ? "New Project" : "Tambah Proyek Baru"}
                  </button>
                </div>

                {/* Invoice Due Reminder Banner */}
                {pendingInvoices.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2E4BFF]/30 bg-[#2E4BFF]/10 px-5 py-3.5">
                    <p className="text-xs font-medium">
                      Ada{" "}
                      <strong>{pendingInvoices.length} invoice tertunda</strong>{" "}
                      senilai{" "}
                      <span className="font-mono font-semibold">
                        {formatRupiah(pendingIncome)}
                      </span>
                      . Salin pesan penagihan atau kirim pengingat ke klien.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("finance")}
                      className="min-h-[36px] rounded-lg bg-[#2E4BFF] px-3.5 text-xs font-medium text-white"
                    >
                      Kelola Tagihan
                    </button>
                  </div>
                )}

                {/* Real computed figures */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className={`min-w-0 overflow-hidden rounded-2xl border p-5 ${cardSurface}`}>
                    <p className={`font-mono text-xs uppercase ${mutedText}`}>
                      Laba Bersih
                    </p>
                    <p className="mt-2 break-words font-mono text-xl font-semibold tracking-tight tabular-nums">
                      {formatRupiah(netProfit)}
                    </p>
                    <p className={`mt-1 text-xs ${mutedText}`}>
                      Lunas dikurangi biaya & pajak {activeTaxRate}%
                    </p>
                  </div>
                  <div className={`min-w-0 overflow-hidden rounded-2xl border p-5 ${cardSurface}`}>
                    <p className={`font-mono text-xs uppercase ${mutedText}`}>
                      Pemasukan Lunas
                    </p>
                    <p className="mt-2 break-words font-mono text-xl font-semibold tracking-tight tabular-nums">
                      {formatRupiah(paidIncome)}
                    </p>
                    <p className={`mt-1 text-xs ${mutedText}`}>
                      Sisihan pajak {activeTaxRate}%: {formatRupiah(taxBuffer)}
                    </p>
                  </div>
                  <div className={`min-w-0 overflow-hidden rounded-2xl border p-5 ${cardSurface}`}>
                    <p className={`font-mono text-xs uppercase ${mutedText}`}>
                      Pengeluaran
                    </p>
                    <p className="mt-2 break-words font-mono text-xl font-semibold tracking-tight tabular-nums">
                      {formatRupiah(totalExpenses)}
                    </p>
                    <p className={`mt-1 text-xs ${mutedText}`}>
                      Dari {expenses.length} catatan operasional
                    </p>
                  </div>
                  <div className={`min-w-0 overflow-hidden rounded-2xl border p-5 ${cardSurface}`}>
                    <p className={`font-mono text-xs uppercase ${mutedText}`}>
                      Jam Billable
                    </p>
                    <p className="mt-2 break-words font-mono text-xl font-semibold tracking-tight tabular-nums">
                      {formatDuration(totalBillableSec)}
                    </p>
                    <p className={`mt-1 text-xs ${mutedText}`}>
                      {projects.filter((p) => p.status !== "Selesai").length}{" "}
                      proyek belum selesai
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                  <section
                    className={`rounded-2xl border p-6 lg:col-span-3 ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif text-2xl">Proyek Berjalan</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("projects")}
                        className="text-xs font-medium text-[#2E4BFF] hover:underline"
                      >
                        Lihat semua
                      </button>
                    </div>

                    {projects.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-current/20 p-6 text-center">
                        <p className="text-sm font-medium">
                          Belum ada proyek tersimpan di akun Anda.
                        </p>
                        <p className={`mt-1 text-xs ${mutedText}`}>
                          Buat proyek klien pertama untuk melacak deadline,
                          proposal SOW, dan portal progres klien.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab("projects")}
                          className="mt-4 min-h-[40px] rounded-lg bg-[#2E4BFF] px-4 text-xs font-medium text-white"
                        >
                          Buat Proyek Pertama
                        </button>
                      </div>
                    ) : (
                      <ul className="mt-4 divide-y divide-current/10">
                        {projects.slice(0, 4).map((p) => (
                          <li
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                          >
                            <div>
                              <p className="text-sm font-semibold">{p.title}</p>
                              <p className={`text-xs ${mutedText}`}>
                                {p.client} · Tenggat {p.deadline}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="inline-block rounded-md bg-[#2E4BFF]/15 px-2.5 py-0.5 font-mono text-xs text-[#2E4BFF]">
                                {p.status}
                              </span>
                              <p className="mt-1 font-mono text-xs">
                                {formatRupiah(p.budget)}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section
                    className={`rounded-2xl border p-6 lg:col-span-2 ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif text-2xl">Update Tren RSS</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("insights")}
                        className="text-xs font-medium text-[#2E4BFF] hover:underline"
                      >
                        Buka RSS Radar
                      </button>
                    </div>

                    {rssLoading ? (
                      <p className={`mt-5 text-sm ${mutedText}`}>
                        Memuat artikel terbaru dari feed RSS...
                      </p>
                    ) : rssError ? (
                      <div className="mt-5 space-y-2">
                        <p className="text-sm text-[#DC2626]">{rssError}</p>
                        <button
                          type="button"
                          onClick={() =>
                            loadRss(niche, currentPlan, rssLang, activeCustomRss, true)
                          }
                          className="min-h-[40px] rounded-lg border border-current/25 px-3 text-xs font-medium"
                        >
                          Coba Muat Ulang
                        </button>
                      </div>
                    ) : (
                      <ul className="mt-4 space-y-3.5">
                        {rssArticles.slice(0, 3).map((art) => (
                          <li
                            key={art.id}
                            className="border-b border-current/10 pb-3 last:border-0"
                          >
                            <a
                              href={art.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium leading-snug hover:text-[#2E4BFF] hover:underline"
                            >
                              {art.title}
                            </a>
                            <p className={`mt-1 font-mono text-[11px] ${mutedText}`}>
                              {art.source}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* ==================== TAB: PROYEK & KLIEN ==================== */}
            {activeTab === "projects" && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-4xl leading-none">
                      Proyek & Klien
                    </h1>
                    <p className={`mt-2 text-sm ${mutedText}`}>
                      {currentPlan === "free"
                        ? `Paket Gratis: ${projects.length} dari ${limits.maxProjects} proyek terpakai.`
                        : `Paket Premium: proyek tanpa batas (${projects.length} proyek aktif), Proposal/SOW PDF & Portal Klien aktif.`}
                    </p>
                  </div>
                  {projectLimitReached && (
                    <button
                      type="button"
                      onClick={() => setUpgradeModalOpen(true)}
                      className="min-h-[42px] rounded-xl bg-[#2E4BFF] px-4 text-xs font-medium text-white"
                    >
                      Upgrade ke Premium
                    </button>
                  )}
                </div>

                <form
                  onSubmit={handleAddProject}
                  className={`rounded-2xl border p-6 ${cardSurface}`}
                >
                  <h2 className="font-serif text-2xl">Tambah Proyek Baru</h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label htmlFor="prj-title" className="block text-xs font-medium">
                        Nama Proyek
                      </label>
                      <input
                        id="prj-title"
                        type="text"
                        value={prjTitle}
                        onChange={(e) => setPrjTitle(e.target.value)}
                        placeholder="Misal: Redesign Web Perusahaan"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="prj-client" className="block text-xs font-medium">
                        Nama Klien
                      </label>
                      <input
                        id="prj-client"
                        type="text"
                        value={prjClient}
                        onChange={(e) => setPrjClient(e.target.value)}
                        placeholder="Nama klien atau perusahaan"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="prj-budget" className="block text-xs font-medium">
                        Nilai Proyek (Rp)
                      </label>
                      <input
                        id="prj-budget"
                        type="number"
                        min={0}
                        value={prjBudget}
                        onChange={(e) => setPrjBudget(e.target.value)}
                        placeholder="5000000"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="prj-deadline" className="block text-xs font-medium">
                        Tenggat Waktu
                      </label>
                      <input
                        id="prj-deadline"
                        type="date"
                        value={prjDeadline}
                        onChange={(e) => setPrjDeadline(e.target.value)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label htmlFor="prj-scope" className="block text-xs font-medium">
                        Catatan Ruang Lingkup / Batas Revisi
                      </label>
                      <input
                        id="prj-scope"
                        type="text"
                        value={prjScope}
                        onChange={(e) => setPrjScope(e.target.value)}
                        placeholder="Deliverable utama dan batas revisi"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingProject}
                      className="min-h-[44px] rounded-xl bg-[#2E4BFF] px-6 text-sm font-medium text-white hover:bg-[#213AD6] disabled:opacity-60"
                    >
                      {savingProject
                        ? "Menyimpan..."
                        : projectLimitReached
                        ? "Batas Tercapai · Upgrade"
                        : "Simpan Proyek"}
                    </button>
                  </div>
                  {prjError && (
                    <p role="alert" className="mt-3 text-xs text-[#DC2626]">
                      {prjError}
                    </p>
                  )}
                </form>

                {projects.length === 0 ? (
                  <div className={`rounded-2xl border p-8 text-center ${cardSurface}`}>
                    <p className="text-sm font-medium">Daftar proyek masih kosong.</p>
                    <p className={`mt-1 text-xs ${mutedText}`}>
                      Tambahkan proyek pertama di atas untuk mulai melacak
                      status, membuat Proposal/SOW PDF, dan berbagi link Portal
                      Klien.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {projects.map((p) => (
                      <article
                        key={p.id}
                        className={`rounded-2xl border p-5 ${cardSurface}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold">{p.title}</h3>
                            <p className={`text-xs ${mutedText}`}>
                              Klien: {p.client} · Tenggat: {p.deadline}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold">
                            {formatRupiah(p.budget)}
                          </span>
                        </div>
                        <p className={`mt-3 text-xs leading-relaxed ${mutedText}`}>
                          {p.scopeNote}
                        </p>

                        {/* Milestones & Deliverable Checklist */}
                        {(() => {
                          const prjMilestones = milestones.filter(
                            (m) => m.projectId === p.id
                          );
                          const doneCount = prjMilestones.filter(
                            (m) => m.completed
                          ).length;
                          const pct =
                            prjMilestones.length > 0
                              ? Math.round(
                                  (doneCount / prjMilestones.length) * 100
                                )
                              : 0;
                          return (
                            <div className="mt-4 rounded-xl border border-current/12 p-3">
                              <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                                <span className={mutedText}>
                                  Milestone Deliverable
                                </span>
                                <span className="font-semibold text-[#2E4BFF]">
                                  {doneCount}/{prjMilestones.length} ({pct}%)
                                </span>
                              </div>
                              {prjMilestones.length > 0 && (
                                <>
                                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                                    <div
                                      className="h-full rounded-full bg-[#2E4BFF] transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <ul className="mt-2.5 space-y-1.5">
                                    {prjMilestones.map((m) => (
                                      <li
                                        key={m.id}
                                        className="flex items-center justify-between gap-2 text-xs"
                                      >
                                        <label className="flex min-w-0 flex-1 items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={m.completed}
                                            onChange={() =>
                                              handleToggleMilestone(m)
                                            }
                                            className="h-3.5 w-3.5 accent-[#2E4BFF]"
                                          />
                                          <span
                                            className={`truncate ${
                                              m.completed
                                                ? `${mutedText} line-through`
                                                : ""
                                            }`}
                                          >
                                            {m.title}
                                          </span>
                                        </label>
                                        <button
                                          type="button"
                                          aria-label={`Hapus milestone ${m.title}`}
                                          onClick={() =>
                                            handleDeleteMilestone(m)
                                          }
                                          className="px-1.5 text-[11px] text-[#DC2626] hover:underline"
                                        >
                                          x
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </>
                              )}
                              <div className="mt-2.5 flex gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`Tambah milestone untuk ${p.title}`}
                                  value={milestoneInputs[p.id] || ""}
                                  onChange={(e) =>
                                    setMilestoneInputs((prev) => ({
                                      ...prev,
                                      [p.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleAddMilestone(p.id);
                                    }
                                  }}
                                  placeholder="+ Tambah deliverable / milestone..."
                                  className={`min-h-[34px] flex-1 rounded-lg border px-2.5 text-xs ${inputSurface}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddMilestone(p.id)}
                                  className="min-h-[34px] rounded-lg bg-[#111111] px-3 text-xs font-medium text-white"
                                >
                                  Tambah
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Premium Proposal PDF & Client Portal actions */}
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenProposal(p)}
                            className="min-h-[36px] rounded-lg border border-current/20 px-3 text-xs font-medium hover:bg-current/5"
                          >
                            {limits.proposalPdf
                              ? "Proposal & SOW PDF"
                              : "Proposal PDF (Premium)"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyPortalLink(p)}
                            className="min-h-[36px] rounded-lg border border-[#2E4BFF]/40 px-3 text-xs font-medium text-[#2E4BFF] hover:bg-[#2E4BFF] hover:text-white"
                          >
                            {limits.clientPortal
                              ? "Salin Link Portal Klien"
                              : "Portal Klien (Premium)"}
                          </button>
                          {limits.clientPortal && (
                            <Link
                              href={`/portal/${p.shareToken}`}
                              target="_blank"
                              className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-medium text-[#2E4BFF] hover:underline"
                            >
                              Buka Portal
                            </Link>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-3">
                          <label className="flex items-center gap-2 text-xs">
                            <span className={mutedText}>Status:</span>
                            <select
                              value={p.status}
                              onChange={(e) =>
                                handleUpdateProjectStatus(
                                  p.id,
                                  e.target.value as ProjectStatus
                                )
                              }
                              className={`min-h-[36px] rounded-lg border px-2 text-xs ${inputSurface}`}
                            >
                              <option value="Lead">Lead</option>
                              <option value="Berjalan">Berjalan</option>
                              <option value="Review">Review</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                          </label>
                          <button
                            type="button"
                            onClick={() => requestDeleteProject(p)}
                            className="min-h-[36px] rounded-lg px-3 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/10"
                          >
                            Hapus
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB: TIME TRACKER ==================== */}
            {activeTab === "time" && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-serif text-4xl leading-none">
                    Time Tracker & Effective Rate
                  </h1>
                  <p className={`mt-2 text-sm ${mutedText}`}>
                    Catat durasi pengerjaan per proyek dan ukur tarif per jam
                    aktual dari nilai kontrak Anda.
                  </p>
                </div>

                <div className={`rounded-2xl border p-6 ${cardSurface}`}>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label htmlFor="timer-prj" className="block text-xs font-medium">
                        Pilih Proyek
                      </label>
                      <select
                        id="timer-prj"
                        value={timerProjectId}
                        onChange={(e) => setTimerProjectId(e.target.value)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      >
                        <option value="">Umum / Operasional</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="timer-note" className="block text-xs font-medium">
                        Catatan Pekerjaan
                      </label>
                      <input
                        id="timer-note"
                        type="text"
                        value={timerNote}
                        onChange={(e) => setTimerNote(e.target.value)}
                        placeholder="Misal: Integrasi API pembayaran"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div className="flex items-end gap-3">
                      <label className="flex min-h-[44px] items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={timerBillable}
                          onChange={(e) => setTimerBillable(e.target.checked)}
                          className="h-4 w-4 accent-[#2E4BFF]"
                        />
                        <span>Billable</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="min-h-[44px] flex-1 rounded-xl bg-[#2E4BFF] px-4 text-sm font-medium text-white"
                      >
                        {timerRunning ? "Jeda" : "Mulai"}
                      </button>
                      <button
                        type="button"
                        disabled={timerSec < 5}
                        onClick={handleSaveTimer}
                        className="min-h-[44px] rounded-xl border border-current/25 px-4 text-sm font-medium disabled:opacity-40"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                </div>

                <section className={`rounded-2xl border p-6 ${cardSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-2xl">
                      Effective Hourly Rate per Proyek
                    </h2>
                    <span className="rounded-md bg-[#2E4BFF]/15 px-2.5 py-1 font-mono text-[11px] text-[#2E4BFF]">
                      FITUR PREMIUM
                    </span>
                  </div>

                  {!limits.effectiveHourlyRate ? (
                    <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-current/20 p-5 sm:flex-row sm:items-center">
                      <p className={`text-sm ${mutedText}`}>
                        Analitik tarif aktual per jam tersedia pada Paket
                        Premium agar Anda dapat mengevaluasi profitabilitas tiap
                        proyek klien.
                      </p>
                      <button
                        type="button"
                        onClick={() => setUpgradeModalOpen(true)}
                        className="min-h-[42px] shrink-0 rounded-xl bg-[#2E4BFF] px-4 text-xs font-medium text-white"
                      >
                        Buka di Paket Premium
                      </button>
                    </div>
                  ) : projects.length === 0 ? (
                    <p className={`mt-3 text-sm ${mutedText}`}>
                      Tambahkan proyek dan log waktu terlebih dahulu untuk
                      melihat perhitungan Effective Hourly Rate.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead>
                          <tr className={`border-b border-current/15 font-mono text-xs ${mutedText}`}>
                            <th className="py-2">Proyek</th>
                            <th className="py-2">Nilai Kontrak</th>
                            <th className="py-2">Jam Tercatat</th>
                            <th className="py-2">Tarif Aktual / Jam</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-current/10">
                          {projects.map((p) => {
                            const sec = timeEntries
                              .filter((t) => t.projectId === p.id)
                              .reduce((acc, t) => acc + t.durationSec, 0);
                            const hours = sec / 3600;
                            const ehr =
                              hours > 0 ? Math.round(p.budget / hours) : 0;
                            return (
                              <tr key={p.id}>
                                <td className="py-3 font-medium">{p.title}</td>
                                <td className="py-3 font-mono">
                                  {formatRupiah(p.budget)}
                                </td>
                                <td className="py-3 font-mono">
                                  {formatDuration(sec)}
                                </td>
                                <td className="py-3 font-mono font-semibold text-[#2E4BFF]">
                                  {hours > 0
                                    ? `${formatRupiah(ehr)}/jam`
                                    : "Belum ada log"}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className={`rounded-2xl border p-6 ${cardSurface}`}>
                  <h2 className="font-serif text-2xl">Riwayat Log Waktu</h2>
                  {timeEntries.length === 0 ? (
                    <p className={`mt-3 text-sm ${mutedText}`}>
                      Belum ada sesi tercatat. Jalankan timer minimal 5 detik lalu
                      klik Simpan.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-current/10">
                      {timeEntries.map((entry) => {
                        const prj = projects.find((p) => p.id === entry.projectId);
                        return (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3"
                          >
                            <div>
                              <p className="text-sm font-medium">{entry.note}</p>
                              <p className={`text-xs ${mutedText}`}>
                                {prj ? prj.title : "Umum"} ·{" "}
                                {entry.billable ? "Billable" : "Non-billable"}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-semibold">
                              {formatDuration(entry.durationSec)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {/* ==================== TAB: KEUANGAN, INVOICE & EXPENSE ==================== */}
            {activeTab === "finance" && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-4xl leading-none">
                      Keuangan, Invoice & Pengeluaran
                    </h1>
                    <p className={`mt-2 text-sm ${mutedText}`}>
                      {currentPlan === "free"
                        ? `Paket Gratis: ${invoices.length} dari ${limits.maxInvoices} invoice terpakai · Laba Bersih saat ini ${formatRupiah(netProfit)}.`
                        : `Paket Premium: invoice tanpa batas · Laba Bersih saat ini ${formatRupiah(netProfit)}.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportInvoicesCsv}
                      className="min-h-[40px] rounded-xl border border-current/25 px-3.5 text-xs font-medium hover:bg-current/5"
                    >
                      Ekspor CSV Invoice
                    </button>
                    <button
                      type="button"
                      onClick={handleExportExpensesCsv}
                      className="min-h-[40px] rounded-xl border border-current/25 px-3.5 text-xs font-medium hover:bg-current/5"
                    >
                      Ekspor CSV Pengeluaran
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCombinedCsv}
                      className={`min-h-[40px] rounded-xl px-4 text-xs font-medium transition-colors ${
                        darkMode
                          ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                          : "bg-[#111111] text-white hover:bg-[#262626]"
                      }`}
                    >
                      Ekspor Laporan Gabungan (Excel/CSV)
                    </button>
                    {invoiceLimitReached && (
                      <button
                        type="button"
                        onClick={() => setUpgradeModalOpen(true)}
                        className="min-h-[40px] rounded-xl bg-[#2E4BFF] px-4 text-xs font-medium text-white"
                      >
                        Upgrade ke Premium
                      </button>
                    )}
                  </div>
                </div>

                {/* Financial Proportion Breakdown */}
                <section className={`rounded-2xl border p-5 ${cardSurface}`}>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="min-w-0">
                      <p className={`font-mono text-[10px] uppercase ${mutedText}`}>
                        Pemasukan Lunas
                      </p>
                      <p className="mt-1 break-words font-mono text-sm font-semibold tabular-nums sm:text-base">
                        {formatRupiah(paidIncome)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className={`font-mono text-[10px] uppercase ${mutedText}`}>
                        Pengeluaran
                      </p>
                      <p className="mt-1 break-words font-mono text-sm font-semibold tabular-nums sm:text-base">
                        {formatRupiah(totalExpenses)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className={`font-mono text-[10px] uppercase ${mutedText}`}>
                        Sisihan Pajak ({activeTaxRate}%)
                      </p>
                      <p className="mt-1 break-words font-mono text-sm font-semibold tabular-nums sm:text-base">
                        {formatRupiah(taxBuffer)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className={`font-mono text-[10px] uppercase ${mutedText}`}>
                        Laba Bersih
                      </p>
                      <p className="mt-1 break-words font-mono text-sm font-semibold tabular-nums text-[#2E4BFF] sm:text-base">
                        {formatRupiah(netProfit)}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Create Invoice Form + Instant Auto-Issue from Projects */}
                <form
                  onSubmit={handleAddInvoice}
                  className={`rounded-2xl border p-6 ${cardSurface}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl">Buat Invoice Baru</h2>
                      <p className={`mt-0.5 text-xs ${mutedText}`}>
                        Terbitkan langsung secara otomatis dari proyek Anda, atau isi formulir manual untuk termin / tagihan khusus.
                      </p>
                    </div>
                  </div>

                  {projects.length > 0 && (
                    <div
                      className={`mt-4 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                        darkMode
                          ? "border-[#6F9BFF]/30 bg-[#2E4BFF]/15"
                          : "border-[#2E4BFF]/25 bg-[#2E4BFF]/6"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#2E4BFF] dark:text-[#9BB8FF]">
                          Terbit Otomatis dari Proyek
                        </p>
                        <p className={`mt-0.5 text-xs ${mutedText}`}>
                          Langsung buat invoice dari data klien, nominal kontrak, dan tenggat proyek tanpa ketik ulang.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Pilih proyek untuk terbit invoice otomatis"
                          value={autoInvoiceTarget}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAutoInvoiceTarget(val);
                            if (val !== "all_unbilled") {
                              handleSelectInvoiceProject(val);
                            }
                          }}
                          className={`min-h-[40px] rounded-xl border px-3 text-xs ${inputSurface}`}
                        >
                          <option value="all_unbilled">
                            Semua proyek yang belum punya invoice
                          </option>
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title} ({p.client})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={autoIssuingInvoice}
                          onClick={handleAutoIssueFromProjects}
                          className="min-h-[40px] whitespace-nowrap rounded-xl bg-[#2E4BFF] px-4 text-xs font-semibold text-white hover:bg-[#213AD6] disabled:opacity-60"
                        >
                          {autoIssuingInvoice
                            ? "Menerbitkan..."
                            : "Terbitkan Otomatis"}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label htmlFor="inv-client" className="block text-xs font-medium">
                        Nama Klien
                      </label>
                      <input
                        id="inv-client"
                        type="text"
                        value={invClient}
                        onChange={(e) => setInvClient(e.target.value)}
                        placeholder="Nama klien"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="inv-desc" className="block text-xs font-medium">
                        Deskripsi Tagihan
                      </label>
                      <input
                        id="inv-desc"
                        type="text"
                        value={invProject}
                        onChange={(e) => setInvProject(e.target.value)}
                        placeholder="Misal: Termin 1 Pengembangan Web"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="inv-amt" className="block text-xs font-medium">
                        Nominal (Rp)
                      </label>
                      <input
                        id="inv-amt"
                        type="number"
                        min={0}
                        value={invAmount}
                        onChange={(e) => setInvAmount(e.target.value)}
                        placeholder="4500000"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="inv-due" className="block text-xs font-medium">
                        Jatuh Tempo
                      </label>
                      <input
                        id="inv-due"
                        type="date"
                        value={invDue}
                        onChange={(e) => setInvDue(e.target.value)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-4">
                    {invError ? (
                      <p role="alert" className="text-xs text-[#DC2626]">
                        {invError}
                      </p>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      disabled={savingInvoice}
                      className="min-h-[44px] rounded-xl bg-[#2E4BFF] px-6 text-sm font-medium text-white hover:bg-[#213AD6] disabled:opacity-60"
                    >
                      {savingInvoice
                        ? "Menerbitkan..."
                        : invoiceLimitReached
                        ? "Batas Tercapai · Upgrade"
                        : "Terbitkan Invoice Manual"}
                    </button>
                  </div>
                </form>

                {/* Invoice List with Project/Status Filter, Reminder Copy & WhatsApp */}
                <section className={`rounded-2xl border p-6 ${cardSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-2xl">Daftar Invoice</h2>
                    {invoices.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {projects.length > 0 && (
                          <select
                            aria-label="Filter invoice berdasarkan proyek"
                            value={invoiceFilterProject}
                            onChange={(e) => setInvoiceFilterProject(e.target.value)}
                            className={`min-h-[38px] rounded-lg border px-2.5 text-xs ${inputSurface}`}
                          >
                            <option value="all">Semua Proyek</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.client})
                              </option>
                            ))}
                          </select>
                        )}
                        <select
                          aria-label="Filter invoice berdasarkan status"
                          value={invoiceFilterStatus}
                          onChange={(e) => setInvoiceFilterStatus(e.target.value)}
                          className={`min-h-[38px] rounded-lg border px-2.5 text-xs ${inputSurface}`}
                        >
                          <option value="all">Semua Status</option>
                          <option value="Draft">Draft</option>
                          <option value="Terkirim">Terkirim</option>
                          <option value="Lunas">Lunas</option>
                          <option value="Jatuh Tempo">Jatuh Tempo</option>
                        </select>
                      </div>
                    )}
                  </div>
                  {(() => {
                    const filteredInvoices = invoices.filter((inv) => {
                      const matchPrj =
                        invoiceFilterProject === "all" ||
                        inv.projectId === invoiceFilterProject;
                      const matchSt =
                        invoiceFilterStatus === "all" ||
                        inv.status === invoiceFilterStatus;
                      return matchPrj && matchSt;
                    });
                    if (invoices.length === 0) {
                      return (
                        <p className={`mt-3 text-sm ${mutedText}`}>
                          Belum ada invoice. Klik &quot;Terbitkan Otomatis&quot; dari proyek atau gunakan formulir manual di atas.
                        </p>
                      );
                    }
                    if (filteredInvoices.length === 0) {
                      return (
                        <p className={`mt-3 text-sm ${mutedText}`}>
                          Tidak ada invoice yang cocok dengan filter proyek/status saat ini.
                        </p>
                      );
                    }
                    return (
                      <div className="mt-4 space-y-3">
                        {filteredInvoices.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-current/12 p-4"
                          >
                            <div>
                              <p className="font-mono text-xs text-[#2E4BFF]">
                                {inv.number}
                              </p>
                              <p className="text-sm font-semibold">
                                {inv.client} · {inv.projectTitle}
                              </p>
                              <p className={`text-xs ${mutedText}`}>
                                Jatuh tempo: {inv.dueDate}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="mr-1 font-mono text-sm font-semibold">
                                {formatRupiah(inv.amount)}
                              </span>
                              <select
                                aria-label={`Status invoice ${inv.number}`}
                                value={inv.status}
                                onChange={(e) =>
                                  handleInvoiceStatus(
                                    inv.id,
                                    e.target.value as InvoiceStatus
                                  )
                                }
                                className={`min-h-[38px] rounded-lg border px-2 text-xs ${inputSurface}`}
                              >
                                <option value="Draft">Draft</option>
                                <option value="Terkirim">Terkirim</option>
                                <option value="Lunas">Lunas</option>
                                <option value="Jatuh Tempo">Jatuh Tempo</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleCopyReminder(inv)}
                                className="min-h-[38px] rounded-lg border border-current/25 px-3 text-xs font-medium hover:bg-current/5"
                              >
                                Salin Pesan Tagih
                              </button>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(
                                  buildReminderText(inv)
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#10B981]/40 px-3 text-xs font-medium text-[#059669] hover:bg-[#10B981]/10"
                              >
                                WhatsApp
                              </a>
                              <button
                                type="button"
                                onClick={() => setEmailingInvoice(inv)}
                                className="min-h-[38px] rounded-lg border border-[#2E4BFF]/40 px-3 text-xs font-medium text-[#2E4BFF] hover:bg-[#2E4BFF] hover:text-white"
                              >
                                Kirim Email
                              </button>
                              <button
                                type="button"
                                onClick={() => setPrintingInvoice(inv)}
                                className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors ${
                                  darkMode
                                    ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                                    : "bg-[#111111] text-white hover:bg-[#262626]"
                                }`}
                              >
                                Cetak PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteInvoice(inv)}
                                className="min-h-[38px] rounded-lg px-2.5 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/10"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </section>

                {/* Expense Tracker & Net Profit */}
                <section className={`rounded-2xl border p-6 ${cardSurface}`}>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-2xl">
                        Pengeluaran Operasional (Expense Tracker)
                      </h2>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        Catat biaya rutin kerja agar Laba Bersih otomatis
                        terhitung akurat.
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono text-[10px] uppercase ${mutedText}`}>
                        Total Pengeluaran
                      </p>
                      <p className="font-mono text-lg font-semibold">
                        {formatRupiah(totalExpenses)}
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddExpense}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <select
                      aria-label="Kategori pengeluaran"
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className={`min-h-[44px] rounded-xl border px-3 text-sm ${inputSurface}`}
                    >
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      aria-label="Deskripsi pengeluaran"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="Misal: Langganan Figma Pro"
                      className={`min-h-[44px] rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label="Nominal pengeluaran"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="Nominal (Rp)"
                      className={`min-h-[44px] rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                    <input
                      type="date"
                      aria-label="Tanggal pengeluaran"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className={`min-h-[44px] rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-[#111111] px-4 text-sm font-medium text-white hover:bg-[#262626]"
                    >
                      Catat Biaya
                    </button>
                  </form>
                  {expError && (
                    <p role="alert" className="mt-2 text-xs text-[#DC2626]">
                      {expError}
                    </p>
                  )}

                  {expenses.length === 0 ? (
                    <p className={`mt-4 text-sm ${mutedText}`}>
                      Belum ada pengeluaran tercatat.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-current/10">
                      {expenses.map((exp) => (
                        <li
                          key={exp.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              {exp.description}
                            </p>
                            <p className={`text-xs ${mutedText}`}>
                              {exp.category} · {exp.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold">
                              {formatRupiah(exp.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => requestDeleteExpense(exp)}
                              className="min-h-[34px] rounded-lg px-2.5 text-xs text-[#DC2626] hover:bg-[#DC2626]/10"
                            >
                              Hapus
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {/* ==================== TAB: TREN INDUSTRI (RSS + BOOKMARKS) ==================== */}
            {activeTab === "insights" && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-4xl leading-none">
                      Update Tren Industri (RSS)
                    </h1>
                    <p className={`mt-2 text-sm ${mutedText}`}>
                      {currentPlan === "premium"
                        ? "Paket Premium aktif: sumber RSS lanjutan dengan pembaruan lebih cepat, bookmark artikel, serta dukungan URL RSS kustom."
                        : "Paket Gratis aktif: menggunakan feed RSS standar dan bookmark artikel. Upgrade ke Premium untuk sumber RSS lebih lengkap dan RSS kustom."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      role="group"
                      aria-label="Bahasa sumber berita RSS"
                      className={`inline-flex rounded-xl border p-1 ${
                        darkMode
                          ? "border-white/20 bg-[#121C33]"
                          : "border-[#111111]/20 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={rssLang === "id"}
                        onClick={() => {
                          setInsightsView("feed");
                          setActiveCustomRss("");
                          setRssLangOverride("id");
                        }}
                        className={`min-h-[36px] whitespace-nowrap rounded-lg px-3.5 font-mono text-xs font-semibold uppercase transition-colors ${
                          rssLang === "id"
                            ? "bg-[#2E4BFF] text-white shadow-xs"
                            : darkMode
                            ? "text-[#B6C4E0] hover:bg-white/10 hover:text-white"
                            : "text-[#4A4A46] hover:bg-[#111111]/6 hover:text-[#111111]"
                        }`}
                      >
                        Indonesia
                      </button>
                      <button
                        type="button"
                        aria-pressed={rssLang === "en"}
                        onClick={() => {
                          setInsightsView("feed");
                          setActiveCustomRss("");
                          setRssLangOverride("en");
                        }}
                        className={`min-h-[36px] whitespace-nowrap rounded-lg px-3.5 font-mono text-xs font-semibold uppercase transition-colors ${
                          rssLang === "en"
                            ? "bg-[#2E4BFF] text-white shadow-xs"
                            : darkMode
                            ? "text-[#B6C4E0] hover:bg-white/10 hover:text-white"
                            : "text-[#4A4A46] hover:bg-[#111111]/6 hover:text-[#111111]"
                        }`}
                      >
                        Global (EN)
                      </button>
                    </div>
                    {currentPlan === "free" && (
                      <button
                        type="button"
                        onClick={() => setUpgradeModalOpen(true)}
                        className="min-h-[44px] whitespace-nowrap rounded-xl bg-[#2E4BFF] px-4 text-xs font-semibold text-white hover:bg-[#213AD6]"
                      >
                        {PREMIUM_PROMO_ACTIVE
                          ? "Klaim RSS Premium (Gratis)"
                          : "Aktifkan RSS Premium"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        loadRss(niche, currentPlan, rssLang, activeCustomRss, true)
                      }
                      className="min-h-[44px] whitespace-nowrap rounded-xl border border-current/25 px-4 text-xs font-medium hover:bg-current/5 sm:text-sm"
                    >
                      Muat Ulang Feed
                    </button>
                  </div>
                </div>

                {/* Niche Switcher + Saved Bookmarks Tab + Custom RSS */}
                <div className={`space-y-4 rounded-2xl border p-5 ${cardSurface}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    {NICHES.map((item) => {
                      const active =
                        insightsView === "feed" &&
                        !activeCustomRss &&
                        niche === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setInsightsView("feed");
                            setActiveCustomRss("");
                            setNiche(item.id);
                          }}
                          className={`min-h-[44px] rounded-full px-4 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                            active
                              ? "bg-[#2E4BFF] text-white"
                              : darkMode
                              ? "bg-white/10 text-white hover:bg-white/20"
                              : "bg-[#EDECE8] text-[#111111] hover:bg-[#DFDDD6]"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setInsightsView("saved")}
                      className={`min-h-[44px] rounded-full px-4 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                        insightsView === "saved"
                          ? "bg-[#111111] text-white"
                          : darkMode
                          ? "border border-white/20 text-white"
                          : "border border-[#111111]/20 text-[#111111]"
                      }`}
                    >
                      Tersimpan ({bookmarks.length})
                    </button>
                  </div>

                  {insightsView === "feed" &&
                    (limits.customRss ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          setActiveCustomRss(customRssInput.trim());
                        }}
                        className="flex flex-col gap-2 sm:flex-row"
                      >
                        <label htmlFor="custom-rss" className="sr-only">
                          Tambahkan tautan RSS favorit Anda
                        </label>
                        <input
                          id="custom-rss"
                          type="url"
                          value={customRssInput}
                          onChange={(e) => setCustomRssInput(e.target.value)}
                          placeholder="Tempel URL RSS kustom (contoh: https://css-tricks.com/feed/)"
                          className={`min-h-[44px] flex-1 rounded-xl border px-3 text-sm ${inputSurface}`}
                        />
                        <button
                          type="submit"
                          className="min-h-[44px] rounded-xl bg-[#111111] px-5 text-sm font-medium text-white hover:bg-[#262626]"
                        >
                          Buka RSS Kustom
                        </button>
                      </form>
                    ) : (
                      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-current/20 p-3.5 sm:flex-row sm:items-center">
                        <p className={`text-xs ${mutedText}`}>
                          Ingin menambahkan feed RSS premium atau sumber industri
                          pilihan Anda sendiri? Tersedia di Paket Premium.
                        </p>
                        <button
                          type="button"
                          onClick={() => setUpgradeModalOpen(true)}
                          className="min-h-[38px] shrink-0 rounded-lg border border-[#2E4BFF] px-3 text-xs font-medium text-[#2E4BFF] hover:bg-[#2E4BFF] hover:text-white"
                        >
                          Lihat Paket Premium
                        </button>
                      </div>
                    ))}
                </div>

                {/* Saved Bookmarks View */}
                {insightsView === "saved" ? (
                  bookmarks.length === 0 ? (
                    <div className={`rounded-2xl border p-8 text-center ${cardSurface}`}>
                      <p className="text-sm font-medium">
                        Belum ada artikel yang disimpan.
                      </p>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        Klik tombol &quot;Simpan&quot; pada artikel tren mana
                        saja untuk menyimpannya beserta catatan ide Anda.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {bookmarks.map((bmk) => (
                        <article
                          key={bmk.id}
                          className={`flex flex-col justify-between rounded-2xl border p-5 ${cardSurface}`}
                        >
                          <div>
                            <div className="flex items-center justify-between font-mono text-[11px] text-[#2E4BFF]">
                              <span>{bmk.source}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleBookmark({
                                    id: bmk.id,
                                    link: bmk.articleUrl,
                                    title: bmk.title,
                                    source: bmk.source,
                                    snippet: bmk.snippet,
                                    pubDate: bmk.savedAt,
                                    niche: "saved",
                                    tier: currentPlan,
                                    lang: rssLang,
                                  })
                                }
                                className="text-xs text-[#DC2626] hover:underline"
                              >
                                Hapus
                              </button>
                            </div>
                            <h2 className="mt-2 text-base font-semibold leading-snug">
                              <a
                                href={bmk.articleUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-[#2E4BFF] hover:underline"
                              >
                                {bmk.title}
                              </a>
                            </h2>
                            <div className="mt-3 flex gap-2">
                              <input
                                type="text"
                                aria-label={`Catatan untuk ${bmk.title}`}
                                value={bookmarkNotes[bmk.id] ?? bmk.note}
                                onChange={(e) =>
                                  setBookmarkNotes((prev) => ({
                                    ...prev,
                                    [bmk.id]: e.target.value,
                                  }))
                                }
                                placeholder="Tulis catatan ide atau referensi klien..."
                                className={`min-h-[38px] flex-1 rounded-lg border px-2.5 text-xs ${inputSurface}`}
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveBookmarkNote(bmk.id)}
                                className="min-h-[38px] rounded-lg bg-[#2E4BFF] px-3 text-xs font-medium text-white"
                              >
                                Simpan
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )
                ) : rssLoading ? (
                  <div className={`rounded-2xl border p-8 text-center ${cardSurface}`}>
                    <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2E4BFF]">
                      MEMUAT FEED RSS...
                    </p>
                    <p className={`mt-2 text-sm ${mutedText}`}>
                      Mengambil pembaruan tren terbaru sesuai paket akun Anda.
                    </p>
                  </div>
                ) : rssError ? (
                  <div className={`rounded-2xl border p-8 text-center ${cardSurface}`}>
                    <p className="text-sm font-semibold text-[#DC2626]">
                      {rssError}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        loadRss(niche, currentPlan, rssLang, activeCustomRss, true)
                      }
                      className="mt-4 min-h-[44px] rounded-xl bg-[#2E4BFF] px-5 text-sm font-medium text-white"
                    >
                      Coba Lagi
                    </button>
                  </div>
                ) : rssArticles.length === 0 ? (
                  <div className={`rounded-2xl border p-8 text-center ${cardSurface}`}>
                    <p className="text-sm font-medium">
                      Tidak ada artikel ditemukan pada sumber ini.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {rssArticles.map((art) => {
                      const isSaved = bookmarks.some(
                        (b) => b.articleUrl === art.link
                      );
                      return (
                        <article
                          key={art.id}
                          className={`flex flex-col justify-between rounded-2xl border p-5 ${cardSurface}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#2E4BFF]">
                              <span className="truncate">{art.source}</span>
                              <span className={mutedText}>
                                {new Date(art.pubDate).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </span>
                            </div>
                            <h2 className="mt-2 text-base font-semibold leading-snug">
                              <a
                                href={art.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-[#2E4BFF] hover:underline"
                              >
                                {art.title}
                              </a>
                            </h2>
                            {art.snippet && (
                              <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
                                {art.snippet}...
                              </p>
                            )}
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                            <a
                              href={art.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[36px] items-center font-mono text-xs font-medium text-[#2E4BFF] hover:underline"
                            >
                              Baca artikel sumber
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleBookmark(art)}
                              className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                                isSaved
                                  ? "border-[#2E4BFF] bg-[#2E4BFF] text-white"
                                  : "border-current/25 hover:bg-current/5"
                              }`}
                            >
                              {isSaved ? "Tersimpan" : "Simpan"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB: KALENDER TENGGAT ==================== */}
            {activeTab === "calendar" && (() => {
              const year = calendarMonth.getFullYear();
              const month = calendarMonth.getMonth();
              const firstDayOfWeek = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const monthLabel = calendarMonth.toLocaleDateString("id-ID", {
                month: "long",
                year: "numeric",
              });

              const eventsByDate: Record<
                string,
                { id: string; kind: "project" | "invoice"; label: string; meta: string }[]
              > = {};

              for (const p of projects) {
                if (/^\d{4}-\d{2}-\d{2}$/.test(p.deadline)) {
                  eventsByDate[p.deadline] = eventsByDate[p.deadline] || [];
                  eventsByDate[p.deadline].push({
                    id: p.id,
                    kind: "project",
                    label: p.title,
                    meta: `Tenggat Proyek · ${p.client}`,
                  });
                }
              }

              for (const inv of invoices) {
                if (/^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate)) {
                  eventsByDate[inv.dueDate] = eventsByDate[inv.dueDate] || [];
                  eventsByDate[inv.dueDate].push({
                    id: inv.id,
                    kind: "invoice",
                    label: `${inv.number} (${inv.client})`,
                    meta: `Jatuh Tempo · ${formatRupiah(inv.amount)} · ${inv.status}`,
                  });
                }
              }

              const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
              const monthAgenda = Object.entries(eventsByDate)
                .filter(([date]) => date.startsWith(monthPrefix))
                .sort(([a], [b]) => a.localeCompare(b));

              return (
                <div className="space-y-8">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h1 className="font-serif text-4xl leading-none">
                        Kalender Tenggat & Tagihan
                      </h1>
                      <p className={`mt-2 text-sm ${mutedText}`}>
                        Pantau seluruh tenggat proyek dan tanggal jatuh tempo
                        invoice dalam satu tampilan bulanan.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(new Date(year, month - 1, 1))
                        }
                        className="min-h-[40px] rounded-xl border border-current/25 px-3 text-xs font-medium"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          setCalendarMonth(
                            new Date(now.getFullYear(), now.getMonth(), 1)
                          );
                        }}
                        className="min-h-[40px] rounded-xl border border-current/25 px-3 text-xs font-medium"
                      >
                        Bulan Ini
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(new Date(year, month + 1, 1))
                        }
                        className="min-h-[40px] rounded-xl border border-current/25 px-3 text-xs font-medium"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>

                  <section className={`rounded-2xl border p-5 ${cardSurface}`}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-serif text-2xl capitalize">
                        {monthLabel}
                      </h2>
                      <div className="flex items-center gap-4 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#2E4BFF]" />
                          Tenggat Proyek
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                          Jatuh Tempo Invoice
                        </span>
                      </div>
                    </div>

                    <div className="overflow-x-auto pb-2">
                      <div className="min-w-[560px]">
                        <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] uppercase">
                          {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map(
                            (d) => (
                              <div key={d} className={`py-1.5 ${mutedText}`}>
                                {d}
                              </div>
                            )
                          )}
                        </div>

                        <div className="mt-1 grid grid-cols-7 gap-1.5">
                          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                            <div
                              key={`empty-${i}`}
                              className="min-h-[76px] rounded-xl bg-current/3"
                            />
                          ))}
                          {Array.from({ length: daysInMonth }).map((_, idx) => {
                            const day = idx + 1;
                            const dateKey = `${year}-${String(month + 1).padStart(
                              2,
                              "0"
                            )}-${String(day).padStart(2, "0")}`;
                            const dayEvents = eventsByDate[dateKey] || [];
                            return (
                              <div
                                key={dateKey}
                                className="min-h-[76px] rounded-xl border border-current/12 p-1.5"
                              >
                                <div className="font-mono text-xs font-medium">
                                  {day}
                                </div>
                                <div className="mt-1 space-y-1">
                                  {dayEvents.slice(0, 2).map((ev) => (
                                    <div
                                      key={ev.id}
                                      title={`${ev.label} (${ev.meta})`}
                                      className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium text-white ${
                                        ev.kind === "project"
                                          ? "bg-[#2E4BFF]"
                                          : "bg-[#D97706]"
                                      }`}
                                    >
                                      {ev.label}
                                    </div>
                                  ))}
                                  {dayEvents.length > 2 && (
                                    <div className={`font-mono text-[9px] ${mutedText}`}>
                                      +{dayEvents.length - 2} lagi
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className={`rounded-2xl border p-6 ${cardSurface}`}>
                    <h2 className="font-serif text-2xl">
                      Agenda Bulan {monthLabel}
                    </h2>
                    {monthAgenda.length === 0 ? (
                      <p className={`mt-3 text-sm ${mutedText}`}>
                        Tidak ada tenggat proyek atau jatuh tempo invoice pada
                        bulan ini.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-current/10">
                        {monthAgenda.flatMap(([date, list]) =>
                          list.map((ev) => (
                            <li
                              key={`${date}-${ev.id}`}
                              className="flex flex-wrap items-center justify-between gap-2 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold">
                                  {ev.label}
                                </p>
                                <p className={`text-xs ${mutedText}`}>
                                  {ev.meta}
                                </p>
                              </div>
                              <span className="font-mono text-xs font-medium">
                                {date}
                              </span>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </section>
                </div>
              );
            })()}

            {/* ==================== TAB: PENGATURAN PROFIL BISNIS ==================== */}
            {activeTab === "settings" && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-serif text-4xl leading-none">
                    Pengaturan Profil & Rekening
                  </h1>
                  <p className={`mt-2 text-sm ${mutedText}`}>
                    Informasi bisnis, rekening pembayaran, dan persentase pajak
                    ini akan otomatis tercantum di setiap Invoice PDF, Proposal
                    SOW PDF, Portal Klien, serta pesan penagihan WhatsApp.
                  </p>
                </div>

                <form
                  onSubmit={handleSaveProfile}
                  className={`max-w-2xl space-y-5 rounded-2xl border p-6 ${cardSurface}`}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-name" className="block text-xs font-medium">
                        Nama Lengkap Akun
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-biz" className="block text-xs font-medium">
                        Nama Studio / Bisnis (Opsional)
                      </label>
                      <input
                        id="prof-biz"
                        type="text"
                        value={profBusinessName}
                        onChange={(e) => setProfBusinessName(e.target.value)}
                        placeholder="Misal: Studio Karya Digital"
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-bank" className="block text-xs font-medium">
                      Info Rekening Bank / E-Wallet untuk Pembayaran Klien
                    </label>
                    <input
                      id="prof-bank"
                      type="text"
                      value={profBankInfo}
                      onChange={(e) => setProfBankInfo(e.target.value)}
                      placeholder="Misal: BCA 1234567890 a.n. Nama Anda"
                      className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                  </div>

                  <div>
                    <label htmlFor="prof-addr" className="block text-xs font-medium">
                      Alamat Bisnis / Kota (Opsional)
                    </label>
                    <input
                      id="prof-addr"
                      type="text"
                      value={profAddress}
                      onChange={(e) => setProfAddress(e.target.value)}
                      placeholder="Misal: Jakarta Selatan, Indonesia"
                      className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                  </div>

                  <div className="max-w-xs">
                    <label htmlFor="prof-tax" className="block text-xs font-medium">
                      Persentase Sisihan Pajak Kustom (%)
                    </label>
                    <input
                      id="prof-tax"
                      type="number"
                      min={0}
                      max={50}
                      value={profTaxRate}
                      onChange={(e) =>
                        setProfTaxRate(
                          Math.min(50, Math.max(0, Number(e.target.value) || 0))
                        )
                      }
                      className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={profSaving}
                      className="min-h-[46px] rounded-xl bg-[#2E4BFF] px-6 text-sm font-medium text-white hover:bg-[#213AD6] disabled:opacity-60"
                    >
                      {profSaving ? "Menyimpan..." : "Simpan Pengaturan Profil"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ==================== TAB: KALKULATOR TARIF ==================== */}
            {activeTab === "calculator" && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-serif text-4xl leading-none">
                    Kalkulator Tarif Freelancer
                  </h1>
                  <p className={`mt-2 text-sm ${mutedText}`}>
                    Hitung tarif per jam dan harga proyek yang sehat berdasarkan
                    target penghasilan bulanan serta jam kerja realistis.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                  <div className={`space-y-4 rounded-2xl border p-6 lg:col-span-3 ${cardSurface}`}>
                    <div>
                      <label htmlFor="calc-target" className="block text-xs font-medium">
                        Target Penghasilan Bersih / Bulan (Rp)
                      </label>
                      <input
                        id="calc-target"
                        type="number"
                        min={0}
                        step={500000}
                        value={calcTargetMonthly}
                        onChange={(e) => setCalcTargetMonthly(Number(e.target.value) || 0)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="calc-exp" className="block text-xs font-medium">
                        Biaya Operasional / Bulan (Internet, Software, Alat) (Rp)
                      </label>
                      <input
                        id="calc-exp"
                        type="number"
                        min={0}
                        step={250000}
                        value={calcExpensesMonthly}
                        onChange={(e) => setCalcExpensesMonthly(Number(e.target.value) || 0)}
                        className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label htmlFor="calc-hours" className="block text-xs font-medium">
                          Jam Billable / Minggu
                        </label>
                        <input
                          id="calc-hours"
                          type="number"
                          min={1}
                          max={60}
                          value={calcBillableHoursWeek}
                          onChange={(e) =>
                            setCalcBillableHoursWeek(Number(e.target.value) || 1)
                          }
                          className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="calc-prj-h" className="block text-xs font-medium">
                          Estimasi Jam Proyek
                        </label>
                        <input
                          id="calc-prj-h"
                          type="number"
                          min={1}
                          value={calcProjectHours}
                          onChange={(e) =>
                            setCalcProjectHours(Number(e.target.value) || 1)
                          }
                          className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="calc-buf" className="block text-xs font-medium">
                          Buffer Revisi & Pajak (%)
                        </label>
                        <input
                          id="calc-buf"
                          type="number"
                          min={0}
                          max={100}
                          value={calcBufferPct}
                          onChange={(e) =>
                            setCalcBufferPct(Number(e.target.value) || 0)
                          }
                          className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${inputSurface}`}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex flex-col justify-between rounded-2xl p-6 text-white lg:col-span-2"
                    style={{
                      background:
                        "linear-gradient(155deg, #0B1A3A 0%, #152D70 55%, #2E4BFF 100%)",
                    }}
                  >
                    <div className="space-y-5">
                      <div>
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#C7D6FF]">
                          Tarif Minimum / Jam
                        </p>
                        <p className="mt-1 font-mono text-3xl font-semibold">
                          {formatRupiah(suggestedHourlyRate)}
                        </p>
                      </div>
                      <div className="border-t border-white/15 pt-5">
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#C7D6FF]">
                          Estimasi Harga Proyek ({calcProjectHours} jam)
                        </p>
                        <p className="mt-1 font-mono text-3xl font-semibold">
                          {formatRupiah(suggestedProjectPrice)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-6 text-xs leading-relaxed text-[#DCE6FF]">
                      Perhitungan ini mencakup biaya operasional bulanan dan
                      margin {calcBufferPct}% untuk pajak serta revisi tak terduga.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
