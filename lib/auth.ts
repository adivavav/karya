export type PlanTier = "free" | "premium";

/**
 * Promo Peluncuran: Paket Premium dibuka gratis (Rp 0) untuk masa promo terbatas.
 * Harga normal tetap Rp 99.000/bulan. Ubah ke false saat promo berakhir agar
 * checkout otomatis kembali menagih via Midtrans Snap Rp 99.000/bulan.
 */
export const PREMIUM_PROMO_ACTIVE = true;

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  niche: string;
  plan: PlanTier;
  businessName: string;
  bankInfo: string;
  businessAddress: string;
  taxRate: number;
  createdAt: string;
  isSuperAdmin?: boolean;
}

export const PLAN_LIMITS = {
  free: {
    maxProjects: 3,
    maxInvoices: 3,
    customRss: false,
    premiumRss: false,
    effectiveHourlyRate: false,
    proposalPdf: false,
    clientPortal: false,
    label: "Gratis",
    priceLabel: "Rp 0 / bulan",
  },
  premium: {
    maxProjects: Infinity,
    maxInvoices: Infinity,
    customRss: true,
    premiumRss: true,
    effectiveHourlyRate: true,
    proposalPdf: true,
    clientPortal: true,
    label: "Premium",
    priceLabel: "Rp 99.000 / bulan",
  },
} as const;
