"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import { LANDING_COPY } from "@/lib/i18n";
import type { UserAccount } from "@/lib/auth";

export type NavSectionKey = "fitur" | "harga" | "mulai";

interface NavbarProps {
  activeSection: NavSectionKey;
  isDarkSection: boolean;
  onNavigateSection: (section: NavSectionKey) => void;
}

export function Navbar({
  activeSection,
  isDarkSection,
  onNavigateSection,
}: NavbarProps) {
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const t = LANDING_COPY[lang];
  const inverted = isDarkSection || theme === "dark";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);

  const navItems: { key: NavSectionKey; label: string }[] = [
    { key: "fitur", label: t.navFeatures },
    { key: "harga", label: t.navPricing },
    { key: "mulai", label: t.navStart },
  ];

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {
        // Ignore network check error on public landing
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.key === activeSection)
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 py-3.5 md:px-8">
      <nav
        aria-label={lang === "en" ? "Primary navigation" : "Navigasi utama"}
        className="mx-auto flex max-w-7xl items-center justify-between gap-3"
      >
        {/* Left logo + wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="inline-flex min-h-[44px] items-center"
        >
          <BrandLogo inverted={inverted} />
        </a>

        {/* Center floating pill (desktop & large tablet) */}
        <div
          className={`relative hidden items-center rounded-full border p-1 transition-colors duration-300 lg:flex ${
            inverted
              ? "border-white/20 bg-white/10 text-white backdrop-blur-md"
              : "border-[#111111]/12 bg-[#111111]/6 text-[#111111] backdrop-blur-md"
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[88px] rounded-full bg-white shadow-sm transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(${activeIndex * 88}px)`,
            }}
          />

          {navItems.map((item) => {
            const isActive = item.key === activeSection;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigateSection(item.key)}
                className={`relative z-10 min-h-[38px] w-[88px] rounded-full text-sm font-medium transition-colors ${
                  isActive
                    ? "text-[#111111]"
                    : inverted
                    ? "text-white/90 hover:text-white"
                    : "text-[#333330] hover:text-[#111111]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Right controls: ID/EN, Light/Dark, Auth/Workspace, Mobile Menu */}
        <div className="flex items-center gap-2">
          {/* Language Switcher (Desktop/Tablet) */}
          <div
            role="group"
            aria-label={lang === "en" ? "Language selector" : "Pilih bahasa"}
            className={`hidden items-center rounded-full border p-0.5 md:inline-flex ${
              inverted
                ? "border-white/20 bg-white/10 text-white"
                : "border-[#111111]/15 bg-white/75 text-[#111111]"
            }`}
          >
            <button
              type="button"
              onClick={() => setLang("id")}
              aria-pressed={lang === "id"}
              className={`min-h-[36px] rounded-full px-2.5 font-mono text-[11px] font-medium transition-colors ${
                lang === "id"
                  ? inverted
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
              aria-pressed={lang === "en"}
              className={`min-h-[36px] rounded-full px-2.5 font-mono text-[11px] font-medium transition-colors ${
                lang === "en"
                  ? inverted
                    ? "bg-white text-[#111111]"
                    : "bg-[#111111] text-white"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              EN
            </button>
          </div>

          {/* Theme Switcher (Desktop/Tablet) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? lang === "en"
                  ? "Switch to Light Mode"
                  : "Pindah ke Mode Terang"
                : lang === "en"
                ? "Switch to Dark Mode"
                : "Pindah ke Mode Gelap"
            }
            className={`hidden min-h-[40px] items-center rounded-full border px-3 font-mono text-[11px] uppercase transition-colors md:inline-flex ${
              inverted
                ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                : "border-[#111111]/15 bg-white/75 text-[#111111] hover:bg-white"
            }`}
          >
            {theme === "dark" ? t.themeLight : t.themeDark}
          </button>

          {currentUser ? (
            <Link
              href="/workspace"
              className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors duration-300 sm:px-5 sm:text-sm ${
                inverted
                  ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                  : "bg-[#111111] text-white hover:bg-[#262626]"
              }`}
            >
              {t.navWorkspace}
            </Link>
          ) : (
            <>
              <Link
                href="/auth?mode=login"
                className={`hidden min-h-[44px] items-center rounded-full px-3.5 text-sm font-medium transition-colors sm:inline-flex ${
                  inverted
                    ? "text-white hover:bg-white/10"
                    : "text-[#111111] hover:bg-black/5"
                }`}
              >
                {t.navLogin}
              </Link>
              <Link
                href="/auth?mode=register"
                className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium transition-colors duration-300 sm:px-5 ${
                  inverted
                    ? "bg-white text-[#111111] hover:bg-[#EDECE8]"
                    : "bg-[#111111] text-white hover:bg-[#262626]"
                }`}
              >
                {t.navRegister}
              </Link>
            </>
          )}

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-3.5 text-sm font-medium transition-colors lg:hidden ${
              inverted
                ? "border-white/25 bg-white/10 text-white"
                : "border-[#111111]/20 bg-white/80 text-[#111111]"
            }`}
          >
            {mobileOpen ? t.navClose : t.navMenu}
          </button>
        </div>
      </nav>

      {/* Mobile & Tablet menu drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className={`mx-auto mt-2 max-w-7xl rounded-2xl border p-4 shadow-lg lg:hidden ${
            inverted
              ? "border-white/20 bg-[#0B1733] text-white"
              : "border-[#111111]/12 bg-[#F7F6F3] text-[#111111]"
          }`}
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onNavigateSection(item.key);
                  setMobileOpen(false);
                }}
                className={`flex min-h-[44px] items-center justify-between rounded-xl px-4 text-left text-sm font-medium ${
                  activeSection === item.key
                    ? inverted
                      ? "bg-white text-[#111111]"
                      : "bg-[#111111] text-white"
                    : "hover:bg-black/5"
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
            <Link
              href={currentUser ? "/workspace" : "/auth?mode=login"}
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium hover:bg-black/5"
            >
              {currentUser ? t.navWorkspace : t.navLogin}
            </Link>
          </div>

          {/* Mobile Language + Theme bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-current/12 pt-3">
            <div className="inline-flex rounded-xl border border-current/20 p-1">
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`min-h-[38px] rounded-lg px-3 font-mono text-xs ${
                  lang === "id"
                    ? inverted
                      ? "bg-white text-[#111111]"
                      : "bg-[#111111] text-white"
                    : ""
                }`}
              >
                Indonesia
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`min-h-[38px] rounded-lg px-3 font-mono text-xs ${
                  lang === "en"
                    ? inverted
                      ? "bg-white text-[#111111]"
                      : "bg-[#111111] text-white"
                    : ""
                }`}
              >
                English
              </button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[42px] rounded-xl border border-current/20 px-4 font-mono text-xs uppercase"
            >
              {theme === "dark" ? t.themeLight : t.themeDark}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
