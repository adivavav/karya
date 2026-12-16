import React, { Suspense } from "react";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";

export default function SuperAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#EDECE8] font-mono text-xs uppercase tracking-[0.14em] text-[#111111]">
          Memuat Panel Superadmin...
        </div>
      }
    >
      <SuperAdminDashboard />
    </Suspense>
  );
}
