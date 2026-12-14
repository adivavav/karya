"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ToolCardData } from "@/lib/cards";
import { usePreferences } from "@/components/PreferencesProvider";
import { CARD_EN_MAP, CATEGORY_LABELS, LANDING_COPY } from "@/lib/i18n";

interface ToolCardProps {
  card: ToolCardData;
  isFlipped?: boolean;
  onToggleFlip?: () => void;
  interactive?: boolean;
  priority?: boolean;
  className?: string;
}

function renderFeaturePreview(card: ToolCardData) {
  switch (card.previewType) {
    case "kanban":
      return (
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold text-white">
              Redesign Web SaaS
            </span>
            <span className="shrink-0 rounded bg-[#2E4BFF] px-1.5 py-0.5 font-mono text-[9px] text-white">
              BERJALAN
            </span>
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-white/80">
            <span>PT Contoh Digital</span>
            <span>Rp 12.000.000</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-2/3 rounded-full bg-[#60A5FA]" />
          </div>
        </div>
      );

    case "timer":
      return (
        <div className="rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#A7F3D0]">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              BILLABLE AKTIF
            </span>
            <span className="font-mono text-[9px] text-white/75">PROYEK #01</span>
          </div>
          <div className="mt-1 font-mono text-xl font-semibold tracking-wider text-white">
            02:45:18
          </div>
          <div className="mt-0.5 truncate text-[10px] text-white/80">
            Wireframe & eksplorasi tipografi
          </div>
        </div>
      );

    case "invoice-pdf":
      return (
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-[#FDE68A]">
              INV-2026-001
            </span>
            <span className="rounded bg-[#10B981]/25 px-1.5 py-0.5 font-mono text-[9px] text-[#A7F3D0]">
              LUNAS · PDF
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[11px] text-white/90">
              DP 50% Landing Page
            </span>
            <span className="shrink-0 font-mono text-xs font-semibold text-white">
              Rp 6.000.000
            </span>
          </div>
        </div>
      );

    case "rss-standard":
      return (
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between font-mono text-[9px] text-[#93C5FD]">
            <span>DEV COMMUNITY</span>
            <span>UPDATE RSS</span>
          </div>
          <p className="line-clamp-2 text-[11px] font-medium leading-snug text-white">
            Tren Front-End & AI Workflow untuk Freelancer Digital 2026
          </p>
        </div>
      );

    case "cashflow":
      return (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div>
            <div className="font-mono text-[9px] text-white/75">LUNAS</div>
            <div className="font-mono text-xs font-semibold text-[#A7F3D0]">
              Rp 18,5 jt
            </div>
          </div>
          <div className="border-l border-white/15 pl-2">
            <div className="font-mono text-[9px] text-white/75">PAJAK 10%</div>
            <div className="font-mono text-xs font-semibold text-white">
              Rp 1,85 jt
            </div>
          </div>
        </div>
      );

    case "ehr":
      return (
        <div className="rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between font-mono text-[9px] text-[#DDD6FE]">
            <span>PROYEK Rp 6JT · 18 JAM</span>
            <span>PREMIUM</span>
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-white">
            Rp 333.333
            <span className="text-[10px] font-normal text-white/75">/jam</span>
          </div>
          <div className="text-[9px] text-white/75">
            Total durasi pengerjaan 1 pekan
          </div>
        </div>
      );

    case "calculator":
      return (
        <div className="space-y-1 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex justify-between font-mono text-[9px] text-white/80">
            <span>TARGET Rp 15jt/bln</span>
            <span>BUFFER 20%</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] text-white/85">Estimasi 32 jam</span>
            <span className="font-mono text-sm font-semibold text-white">
              Rp 5.760.000
            </span>
          </div>
        </div>
      );

    case "rss-premium":
      return (
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between font-mono text-[9px] text-[#67E8F9]">
            <span>HN · SMASHING · VERGE AI</span>
            <span>2M SYNC</span>
          </div>
          <div className="rounded bg-white/10 px-2 py-1 font-mono text-[10px] text-white/90">
            + Tambah URL RSS kustom Anda
          </div>
        </div>
      );

    case "overview":
      return (
        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-white/15 bg-black/55 p-2">
          <div className="rounded bg-white/10 p-1.5 text-center">
            <div className="font-mono text-[8px] text-white/75">PROYEK</div>
            <div className="font-mono text-xs font-semibold text-white">2</div>
          </div>
          <div className="rounded bg-white/10 p-1.5 text-center">
            <div className="font-mono text-[8px] text-white/75">JAM</div>
            <div className="font-mono text-xs font-semibold text-white">5,5j</div>
          </div>
          <div className="rounded bg-white/10 p-1.5 text-center">
            <div className="font-mono text-[8px] text-white/75">RSS</div>
            <div className="font-mono text-xs font-semibold text-[#A7F3D0]">LIVE</div>
          </div>
        </div>
      );

    case "scope":
      return (
        <div className="space-y-1 rounded-lg border border-white/15 bg-black/55 p-2.5 text-[10px] text-white/90">
          <div className="font-mono text-[9px] text-[#FCA5A5]">
            BATAS RUANG LINGKUP
          </div>
          <div className="truncate">Desktop + mobile UI · Maks. 2 revisi</div>
        </div>
      );

    case "invoice-status":
      return (
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div className="flex items-center justify-between font-mono text-[9px]">
            <span className="text-[#DDD6FE]">INV-2026-002</span>
            <span className="rounded bg-[#F59E0B]/25 px-1.5 py-0.5 text-[#FDE68A]">
              TERKIRIM
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[10px] text-white/85">
              Jatuh tempo 30 Des
            </span>
            <span className="font-mono text-xs font-semibold text-white">
              Rp 6.500.000
            </span>
          </div>
        </div>
      );

    case "calc-margin":
      return (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/15 bg-black/55 p-2.5">
          <div>
            <div className="font-mono text-[9px] text-white/75">BIAYA ALAT</div>
            <div className="font-mono text-xs font-semibold text-white">
              Rp 2 jt/bln
            </div>
          </div>
          <div className="border-l border-white/15 pl-2">
            <div className="font-mono text-[9px] text-white/75">TARIF MIN.</div>
            <div className="font-mono text-xs font-semibold text-[#FDE68A]">
              Rp 204rb/jam
            </div>
          </div>
        </div>
      );
  }
}

export function ToolCard({
  card,
  isFlipped = false,
  onToggleFlip,
  interactive = true,
  priority = false,
  className = "",
}: ToolCardProps) {
  const { lang } = usePreferences();
  const t = LANDING_COPY[lang];
  const baseId = card.id.startsWith("card-repeat-") ? undefined : card.id;
  const enOverride = baseId ? CARD_EN_MAP[baseId] : undefined;
  const featureName =
    lang === "en" && enOverride ? enOverride.featureName : card.featureName;
  const benefit =
    lang === "en" && enOverride ? enOverride.benefit : card.benefit;
  const description =
    lang === "en" && enOverride ? enOverride.description : card.description;
  const planLabel =
    lang === "en" && enOverride ? enOverride.planLabel : card.planLabel;
  const categoryLabel = CATEGORY_LABELS[lang][card.category];

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sheenX: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      sheenX: Math.round(px * 100),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sheenX: 50 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || !onToggleFlip) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleFlip();
    }
  };

  return (
    <div
      className={`card-3d-shell relative w-[320px] select-none ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-pressed={interactive ? isFlipped : undefined}
        aria-label={
          interactive
            ? `${card.featureName}, kategori ${card.category}. Klik atau tekan Enter untuk membalik kartu.`
            : undefined
        }
        onClick={interactive ? onToggleFlip : undefined}
        onKeyDown={handleKeyDown}
        className="preserve-3d relative h-full w-full rounded-[14px] transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${
            isFlipped ? 180 + tilt.ry : tilt.ry
          }deg)`,
        }}
      >
        {/* FRONT FACE: Textured card surface + REAL Workspace UI Preview */}
        <div
          className="backface-hidden absolute inset-0 overflow-hidden rounded-[14px] border border-white/25 bg-[#12141A] shadow-md"
          style={{ contain: "layout style paint" }}
        >
          <Image
            src={card.image}
            alt=""
            fill
            sizes="(max-width: 768px) 320px, 360px"
            priority={priority}
            className="pointer-events-none object-cover"
          />

          {/* Contrast scrim for WCAG AA legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(155deg, rgba(8,10,16,0.52) 0%, rgba(8,10,16,0.44) 45%, rgba(8,10,16,0.84) 100%)",
            }}
          />

          {/* Moving glossy specular highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(${115 + (tilt.sheenX - 50) * 0.6}deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.18) ${
                35 + tilt.sheenX * 0.3
              }%, rgba(255,255,255,0) 74%)`,
            }}
          />

          {/* Front Feature Preview Overlay */}
          <div className="relative z-10 flex h-full flex-col justify-between p-3.5 text-white">
            {/* Top row: Brand mark + Category & Plan */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 28 28"
                  fill="none"
                >
                  <rect x="3" y="3" width="4.5" height="22" rx="1.5" fill="#FFFFFF" />
                  <path d="M10.5 14L20.5 3H25L15 14H10.5Z" fill="#FFFFFF" />
                  <path d="M12.5 14L25 25H19.8L10.5 16.5L12.5 14Z" fill="#60A5FA" />
                </svg>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/90">
                  {categoryLabel}
                </span>
              </span>

              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${
                  card.planLabel === "Premium"
                    ? "bg-[#2E4BFF] text-white"
                    : "bg-black/65 text-white"
                }`}
              >
                {planLabel}
              </span>
            </div>

            {/* Middle: Concrete mini UI example of the actual feature */}
            <div className="my-1">{renderFeaturePreview(card)}</div>

            {/* Bottom: Feature Name + Key Benefit */}
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-white card-emboss">
                {featureName}
              </div>
              <span className="shrink-0 font-mono text-[10px] text-white/85">
                {benefit}
              </span>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className="backface-hidden absolute inset-0 overflow-hidden rounded-[14px] border border-white/20 bg-[#0F131D] text-white shadow-md"
          style={{ transform: "rotateY(180deg)", contain: "layout style paint" }}
        >
          <div
            aria-hidden="true"
            className="mt-3 h-6 w-full"
            style={{
              background: `linear-gradient(90deg, #05070B 0%, #1C2333 70%, ${card.accent} 100%)`,
            }}
          />

          <div className="flex h-[calc(100%-36px)] flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg leading-none text-white">
                  {featureName}
                </h3>
                <span className="font-mono text-[10px] uppercase text-white/75">
                  {planLabel}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#D8DFEE]">
                {description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Link
                href={`/workspace?tab=${card.workspaceTab}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex min-h-[34px] items-center rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:bg-[#EDECE8]"
              >
                {t.tryFeature}
              </Link>
              <span className="font-mono text-[10px] text-white/70">
                {t.flipHint}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
