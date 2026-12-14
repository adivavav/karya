import React, { Suspense } from "react";
import { WorkspaceApp } from "@/components/WorkspaceApp";

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#EDECE8] font-mono text-xs uppercase tracking-[0.14em] text-[#111111]">
          Memuat Workspace KARYA...
        </div>
      }
    >
      <WorkspaceApp />
    </Suspense>
  );
}
