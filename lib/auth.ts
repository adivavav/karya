export type PlanTier = "free" | "premium";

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
