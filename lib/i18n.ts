import type { AppLang } from "@/components/PreferencesProvider";
import type { CardCategory } from "@/lib/cards";

export const CATEGORY_LABELS: Record<AppLang, Record<CardCategory, string>> = {
  id: {
    Semua: "Semua",
    Proyek: "Proyek",
    Waktu: "Waktu",
    Invoice: "Invoice",
    "Tren RSS": "Tren RSS",
    Kalkulator: "Kalkulator",
  },
  en: {
    Semua: "All",
    Proyek: "Projects",
    Waktu: "Time",
    Invoice: "Invoices",
    "Tren RSS": "RSS Trends",
    Kalkulator: "Calculator",
  },
};

export const LANDING_COPY = {
  id: {
    navFeatures: "Fitur",
    navPricing: "Harga",
    navStart: "Mulai",
    navLogin: "Masuk",
    navRegister: "Daftar Akun",
    navWorkspace: "Buka Workspace",
    navMenu: "Menu",
    navClose: "Tutup",
    heroLine1: "Kerja lepas,",
    heroLine2: "kendali penuh.",
    heroSub:
      "Platform SaaS untuk mengelola proyek klien, mencatat jam kerja billable, menerbitkan invoice PDF, dan mengikuti update tren industri menggunakan RSS.",
    scrollCue: "SCROLL UNTUK MENJELAJAH",
    deckMeta: "CONTOH NYATA FITUR WORKSPACE · UPDATE TREN RSS",
    deckHeading: "Semua fitur kerja lepas. Tanpa tab berantakan.",
    deckSub:
      "Pilih kategori di kanan untuk menyorot contoh fitur nyata yang tersedia di workspace, atau klik kartu untuk melihat detailnya.",
    gridHeading: "Fitur nyata di workspace kamu",
    gridSub: "Ketuk kartu mana saja untuk membalik dan melihat detail fiturnya.",
    gridCta: "Buat Akun Workspace",
    mobileCardHint: "Geser atau ketuk kartu",
    pricingEyebrow: "PAKET AKUN SAAS",
    pricingHeading:
      "Mulai dari Gratis, tingkatkan ke Premium saat klien bertambah.",
    pricingSub:
      "Workspace terikat pada masing-masing akun terdaftar agar proyek, log waktu, dan invoice Anda tersimpan terpisah dan aman.",
    freeTitle: "Gratis",
    freeSub:
      "Untuk freelancer yang baru merapikan alur proyek dan tagihan pribadi.",
    freeCta: "Daftar Paket Gratis",
    premiumTitle: "Premium",
    premiumSub:
      "Untuk freelancer aktif yang menangani banyak klien dan butuh radar tren lebih cepat.",
    premiumCta: "Mulai Paket Premium",
    perMonth: "/ bulan",
    freeBullets: [
      "Hingga 3 proyek aktif per akun",
      "Live Time Tracker (billable & non-billable)",
      "Hingga 3 invoice PDF & template pesan penagihan",
      "Expense Tracker & perhitungan Laba Bersih",
      "Bookmark artikel & update tren RSS standar",
      "Kalkulator tarif proyek interaktif",
    ],
    premiumBullets: [
      "Proyek, invoice & pengeluaran tanpa batas",
      "Generator Proposal & Scope of Work (SOW) PDF",
      "Client Progress Link (Portal Progres Klien)",
      "Analitik Effective Hourly Rate (Rp/jam aktual)",
      "Update tren industri menggunakan RSS Premium (sumber lebih lengkap, pembaruan lebih cepat & URL RSS kustom)",
    ],
    ctaLine1: "Dibangun untuk fokusmu.",
    ctaLine2: "Siap hadapi tren cepat.",
    ctaSub:
      "Daftarkan akun Anda untuk membuka workspace pribadi, kelola proyek dan invoice, serta ikuti update tren industri menggunakan RSS.",
    emailPlaceholder: "Masukkan email Anda untuk daftar akun",
    emailInvalid: "Format email belum valid. Contoh: nama@domain.com",
    emailRedirect: "Mengarahkan ke halaman pendaftaran akun...",
    alreadyAccount: "Sudah Punya Akun? Masuk",
    footerDesc:
      "Platform SaaS Freelancer Toolbox untuk Digital & Creative Freelancers.",
    tryFeature: "Coba Fitur Ini",
    flipHint: "Klik untuk balik",
    themeLight: "Terang",
    themeDark: "Gelap",
  },
  en: {
    navFeatures: "Features",
    navPricing: "Pricing",
    navStart: "Start",
    navLogin: "Sign In",
    navRegister: "Create Account",
    navWorkspace: "Open Workspace",
    navMenu: "Menu",
    navClose: "Close",
    heroLine1: "Freelance work,",
    heroLine2: "in full control.",
    heroSub:
      "A SaaS platform to manage client projects, track billable hours, issue PDF invoices, and follow industry trends via RSS.",
    scrollCue: "SCROLL TO EXPLORE",
    deckMeta: "LIVE WORKSPACE FEATURE PREVIEWS · RSS TREND UPDATES",
    deckHeading: "Every freelance tool you need. Zero tab clutter.",
    deckSub:
      "Select a category on the right to highlight real workspace features, or click any card to flip and inspect details.",
    gridHeading: "Real features inside your workspace",
    gridSub: "Tap any card to flip and inspect how the feature works.",
    gridCta: "Create Workspace Account",
    mobileCardHint: "Swipe or tap card",
    pricingEyebrow: "SAAS ACCOUNT PLANS",
    pricingHeading: "Start Free, upgrade to Premium as your client load grows.",
    pricingSub:
      "Each workspace is tied to a registered account so your projects, time logs, and invoices stay private and isolated.",
    freeTitle: "Free",
    freeSub:
      "For freelancers organizing their first client projects and personal billing.",
    freeCta: "Start Free Plan",
    premiumTitle: "Premium",
    premiumSub:
      "For active freelancers managing multiple clients who want faster trend radar and client portals.",
    premiumCta: "Start Premium Plan",
    perMonth: "/ month",
    freeBullets: [
      "Up to 3 active projects per account",
      "Live Time Tracker (billable & non-billable)",
      "Up to 3 PDF invoices & follow-up message templates",
      "Expense Tracker & Net Profit calculation",
      "Article bookmarks & standard RSS trend updates",
      "Interactive freelance rate calculator",
    ],
    premiumBullets: [
      "Unlimited projects, invoices & expenses",
      "Proposal & Scope of Work (SOW) PDF generator",
      "Read-only Client Progress Portal links",
      "Effective Hourly Rate analytics per project",
      "Premium RSS industry trends (more sources, faster sync & custom RSS URLs)",
    ],
    ctaLine1: "Built for your focus.",
    ctaLine2: "Ready for fast trends.",
    ctaSub:
      "Create your account to unlock your personal workspace, manage projects and invoices, and stay ahead with RSS updates.",
    emailPlaceholder: "Enter your email to create an account",
    emailInvalid: "Please enter a valid email address (e.g. name@domain.com).",
    emailRedirect: "Redirecting to account registration...",
    alreadyAccount: "Already have an account? Sign In",
    footerDesc:
      "Freelancer Toolbox SaaS platform for Digital & Creative Freelancers.",
    tryFeature: "Try Feature",
    flipHint: "Click to flip",
    themeLight: "Light",
    themeDark: "Dark",
  },
} as const;

export const CARD_EN_MAP: Record<
  string,
  { featureName: string; benefit: string; description: string; planLabel: string }
> = {
  "card-01": {
    featureName: "Project & Client Manager",
    benefit: "Clear status & deadlines",
    description:
      "Track client projects from Lead, Active, Review to Done with budgets and milestones.",
    planLabel: "Free",
  },
  "card-02": {
    featureName: "Live Time Tracker",
    benefit: "Track billable hours",
    description:
      "One-click stopwatch bound to active projects separating billable from admin hours.",
    planLabel: "Free",
  },
  "card-03": {
    featureName: "Invoice Studio & PDF",
    benefit: "Print-ready billing",
    description:
      "Generate numbered invoices, track payment status, send email, and export clean PDFs.",
    planLabel: "Free",
  },
  "card-04": {
    featureName: "RSS Industry Trends",
    benefit: "Curated niche feeds",
    description:
      "Follow Tech, UI/UX, Marketing, and AI news through Indonesian and Global RSS feeds.",
    planLabel: "Free",
  },
  "card-05": {
    featureName: "Cashflow & Tax Buffer",
    benefit: "Automatic tax reserve",
    description:
      "Automatically calculate paid income, operating expenses, tax reserve, and net profit.",
    planLabel: "Free",
  },
  "card-06": {
    featureName: "Effective Hourly Rate",
    benefit: "Actual hourly rate",
    description:
      "Compare fixed project budgets against logged hours to see which clients pay best.",
    planLabel: "Premium",
  },
  "card-07": {
    featureName: "Project Rate Calculator",
    benefit: "Healthy project pricing",
    description:
      "Compute minimum hourly and project rates from monthly income goals, expenses, and buffer.",
    planLabel: "Free",
  },
  "card-08": {
    featureName: "Premium & Custom RSS",
    benefit: "Faster multi-source sync",
    description:
      "Unlock expanded multi-source industry feeds with faster sync and custom RSS URLs.",
    planLabel: "Premium",
  },
  "card-09": {
    featureName: "Daily Focus Overview",
    benefit: "Projects, profit & news",
    description:
      "One daily hub combining active timer, due projects, net profit, and top RSS updates.",
    planLabel: "Free",
  },
  "card-10": {
    featureName: "Scope & Revision Notes",
    benefit: "Prevent scope creep",
    description:
      "Document deliverables, milestones, and revision limits on every project and SOW PDF.",
    planLabel: "Free",
  },
  "card-11": {
    featureName: "Invoice Status Tracking",
    benefit: "Draft to Paid",
    description:
      "Monitor every client invoice from Draft, Sent, Paid, to Overdue with WhatsApp reminders.",
    planLabel: "Free",
  },
  "card-12": {
    featureName: "Cost & Buffer Simulator",
    benefit: "Revision & tax margin",
    description:
      "Factor monthly tool costs and revision margins so your hourly rate stays sustainable.",
    planLabel: "Free",
  },
};
