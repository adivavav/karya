export type CardCategory =
  | "Semua"
  | "Proyek"
  | "Waktu"
  | "Invoice"
  | "Tren RSS"
  | "Kalkulator";

export type CardPreviewType =
  | "kanban"
  | "timer"
  | "invoice-pdf"
  | "rss-standard"
  | "cashflow"
  | "ehr"
  | "calculator"
  | "rss-premium"
  | "overview"
  | "scope"
  | "invoice-status"
  | "calc-margin";

export interface ToolCardData {
  id: string;
  image: string;
  category: Exclude<CardCategory, "Semua">;
  previewType: CardPreviewType;
  featureName: string;
  planLabel: "Gratis" | "Premium";
  benefit: string;
  description: string;
  workspaceTab: "overview" | "projects" | "time" | "finance" | "insights" | "calculator";
  accent: string;
  isRepeat?: boolean;
}

export const CARD_CATEGORIES: CardCategory[] = [
  "Semua",
  "Proyek",
  "Waktu",
  "Invoice",
  "Tren RSS",
  "Kalkulator",
];

export const CORE_CARDS: ToolCardData[] = [
  {
    id: "card-01",
    image: "/cards/01.jpg",
    category: "Proyek",
    previewType: "kanban",
    featureName: "Manajemen Proyek & Klien",
    planLabel: "Gratis",
    benefit: "Status & tenggat jelas",
    description:
      "Kelola proyek klien dari Lead, Berjalan, Review hingga Selesai beserta nilai kontrak dan tenggatnya.",
    workspaceTab: "projects",
    accent: "#94A3B8",
  },
  {
    id: "card-02",
    image: "/cards/02.jpg",
    category: "Waktu",
    previewType: "timer",
    featureName: "Live Time Tracker",
    planLabel: "Gratis",
    benefit: "Catat jam billable",
    description:
      "Stopwatch langsung yang terikat ke proyek aktif untuk memisahkan jam tertagih dan jam operasional.",
    workspaceTab: "time",
    accent: "#60A5FA",
  },
  {
    id: "card-03",
    image: "/cards/03.jpg",
    category: "Invoice",
    previewType: "invoice-pdf",
    featureName: "Invoice Studio & PDF",
    planLabel: "Gratis",
    benefit: "Tagihan siap cetak",
    description:
      "Terbitkan invoice bernomor rapi, pantau status pembayaran, lalu cetak atau simpan langsung ke PDF.",
    workspaceTab: "finance",
    accent: "#FB923C",
  },
  {
    id: "card-04",
    image: "/cards/04.jpg",
    category: "Tren RSS",
    previewType: "rss-standard",
    featureName: "Update Tren Industri (RSS)",
    planLabel: "Gratis",
    benefit: "Feed RSS per niche",
    description:
      "Pantau pergerakan industri Tech, UI/UX, Marketing, dan Content AI lewat feed RSS terkurasi.",
    workspaceTab: "insights",
    accent: "#F472B6",
  },
  {
    id: "card-05",
    image: "/cards/05.jpg",
    category: "Invoice",
    previewType: "cashflow",
    featureName: "Arus Kas & Sisihan Pajak",
    planLabel: "Gratis",
    benefit: "Estimasi pajak 10%",
    description:
      "Hitung otomatis total pemasukan lunas, tagihan tertunda, dan estimasi dana sisihan pajak 10%.",
    workspaceTab: "finance",
    accent: "#34D399",
  },
  {
    id: "card-06",
    image: "/cards/06.jpg",
    category: "Waktu",
    previewType: "ehr",
    featureName: "Effective Hourly Rate",
    planLabel: "Premium",
    benefit: "Tarif aktual Rp/jam",
    description:
      "Bandingkan nilai kontrak dengan jam kerja nyata untuk tahu proyek mana yang paling menguntungkan.",
    workspaceTab: "time",
    accent: "#C084FC",
  },
  {
    id: "card-07",
    image: "/cards/07.jpg",
    category: "Kalkulator",
    previewType: "calculator",
    featureName: "Kalkulator Tarif Proyek",
    planLabel: "Gratis",
    benefit: "Hitung harga sehat",
    description:
      "Tentukan tarif per jam dan harga proyek dari target penghasilan bulanan, biaya alat, dan buffer revisi.",
    workspaceTab: "calculator",
    accent: "#E07A5F",
  },
  {
    id: "card-08",
    image: "/cards/08.jpg",
    category: "Tren RSS",
    previewType: "rss-premium",
    featureName: "RSS Premium & Kustom",
    planLabel: "Premium",
    benefit: "Multi-sumber lebih cepat",
    description:
      "Akses sumber RSS industri lebih lengkap dengan pembaruan lebih cepat serta tambah URL RSS pilihan Anda.",
    workspaceTab: "insights",
    accent: "#22D3EE",
  },
  {
    id: "card-09",
    image: "/cards/09.jpg",
    category: "Proyek",
    previewType: "overview",
    featureName: "Ringkasan Fokus Harian",
    planLabel: "Gratis",
    benefit: "Proyek, kas & tren",
    description:
      "Satu halaman pembuka yang menyatukan timer aktif, proyek berjalan, arus kas, dan 3 kabar tren terbaru.",
    workspaceTab: "overview",
    accent: "#A3E635",
  },
  {
    id: "card-10",
    image: "/cards/10.jpg",
    category: "Proyek",
    previewType: "scope",
    featureName: "Catatan Scope & Revisi",
    planLabel: "Gratis",
    benefit: "Cegah scope creep",
    description:
      "Catat deliverable utama dan batas revisi langsung di setiap kartu proyek agar ekspektasi klien jelas.",
    workspaceTab: "projects",
    accent: "#F87171",
  },
  {
    id: "card-11",
    image: "/cards/11.jpg",
    category: "Invoice",
    previewType: "invoice-status",
    featureName: "Pelacakan Status Tagihan",
    planLabel: "Gratis",
    benefit: "Draft hingga Lunas",
    description:
      "Pantau setiap invoice klien dari Draft, Terkirim, Lunas, hingga Jatuh Tempo dalam satu daftar rapi.",
    workspaceTab: "finance",
    accent: "#A78BFA",
  },
  {
    id: "card-12",
    image: "/cards/12.jpg",
    category: "Kalkulator",
    previewType: "calc-margin",
    featureName: "Simulasi Biaya & Buffer",
    planLabel: "Gratis",
    benefit: "Margin revisi & pajak",
    description:
      "Masukkan biaya operasional bulanan dan persentase buffer agar tarif minimum per jam tetap sehat.",
    workspaceTab: "calculator",
    accent: "#FB7185",
  },
];

// 18 persistent cards total (12 real workspace features + 6 repeats for dense 3D ribbon & deck)
const REPEAT_INDICES = [0, 1, 2, 3, 5, 7];

export const ALL_STAGE_CARDS: ToolCardData[] = [
  ...CORE_CARDS,
  ...REPEAT_INDICES.map((idx, i) => ({
    ...CORE_CARDS[idx],
    id: `card-repeat-${i + 1}`,
    isRepeat: true,
  })),
];
