"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

import {
  ALL_STAGE_CARDS,
  CARD_CATEGORIES,
  CORE_CARDS,
  type CardCategory,
} from "@/lib/cards";
import { PREMIUM_PROMO_ACTIVE } from "@/lib/auth";
import {
  getConcaveArcLayout,
  getDiagonalStripLayout,
  getFannedDeckLayout,
  getGridLayout,
  getRibbonLayout,
} from "@/lib/cardLayouts";
import { ToolCard } from "@/components/ToolCard";
import { Navbar, type NavSectionKey } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { usePreferences } from "@/components/PreferencesProvider";
import { CARD_EN_MAP, CATEGORY_LABELS, LANDING_COPY } from "@/lib/i18n";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function LandingStage() {
  const router = useRouter();
  const { theme, lang } = usePreferences();
  const t = LANDING_COPY[lang];
  const isDarkTheme = theme === "dark";
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mobileStageRef = useRef<HTMLDivElement>(null);
  const mobileBgLayerRef = useRef<HTMLDivElement>(null);
  const mobileHeroRef = useRef<HTMLDivElement>(null);
  const mobileScrollHintRef = useRef<HTMLDivElement>(null);
  const mobileDeckHeadingRef = useRef<HTMLDivElement>(null);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const deckOverlayRef = useRef<HTMLDivElement>(null);
  const gridOverlayRef = useRef<HTMLDivElement>(null);
  const gridCaptionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pricingRef = useRef<HTMLElement>(null);
  const section2Ref = useRef<HTMLElement>(null);

  const [activeCategory, setActiveCategory] = useState<CardCategory>("Semua");
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [clockText, setClockText] = useState<string>("--:--:--");
  const [isDarkSection, setIsDarkSection] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSectionKey>("fitur");
  const [viewportMode, setViewportMode] = useState<
    "pending" | "desktop" | "mobile" | "reduced"
  >("pending");
  const isDesktopAnimated = viewportMode === "desktop";
  const isMobileAnimated = viewportMode === "mobile";
  const [isDeckPhase, setIsDeckPhase] = useState(false);

  // Mobile category filter state
  const [mobileFilter, setMobileFilter] = useState<CardCategory>("Semua");

  // Section 2 email / registration form state
  const [emailInput, setEmailInput] = useState("");
  const [formFeedback, setFormFeedback] = useState<{
    type: "idle" | "error" | "success";
    message: string;
  }>({ type: "idle", message: "" });

  // Live clock for Arrangement 3 top-left meta
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Prevent browser scroll-restoration jumps when reloading a GSAP-pinned page
  useEffect(() => {
    const prevRestoration =
      "scrollRestoration" in window.history
        ? window.history.scrollRestoration
        : undefined;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
    return () => {
      if (prevRestoration && "scrollRestoration" in window.history) {
        window.history.scrollRestoration = prevRestoration;
      }
    };
  }, []);

  // Detect viewport and reduced-motion preference before activating GSAP pin
  useEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncMode = () => {
      if (mqReduced.matches) {
        setViewportMode("reduced");
        setIsDarkSection(false);
      } else if (mqDesktop.matches) {
        setViewportMode("desktop");
      } else {
        setViewportMode("mobile");
        setIsDarkSection(false);
      }
    };

    syncMode();
    mqDesktop.addEventListener("change", syncMode);
    mqReduced.addEventListener("change", syncMode);
    return () => {
      mqDesktop.removeEventListener("change", syncMode);
      mqReduced.removeEventListener("change", syncMode);
    };
  }, []);

  // Lenis smooth scroll with responsive lerp (avoids heavy double-lag with GSAP)
  useEffect(() => {
    if (!isDesktopAnimated) return;

    const lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 1.0,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [isDesktopAnimated]);

  // Main GSAP ScrollTrigger 4-Arrangement Choreography (60fps optimized)
  useGSAP(
    () => {
      if (!isDesktopAnimated || !stageRef.current) return;

      const cards = cardRefs.current.filter(Boolean) as HTMLDivElement[];
      if (cards.length === 0) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const total = cards.length;

      const ribbonPoses = cards.map((_, i) => getRibbonLayout(i, total, vw, vh));
      const stripPoses = cards.map((_, i) =>
        getDiagonalStripLayout(i, total, vw, vh)
      );
      const deckPoses = cards.map((_, i) => getFannedDeckLayout(i, total, vw, vh));
      const gridPoses = cards.map((_, i) => getGridLayout(i, total, vw, vh));

      // Start completely clean on initial load: cards hidden off-stage until user scrolls
      cards.forEach((el, i) => {
        const p = ribbonPoses[i];
        gsap.set(el, {
          x: p.x * 1.15,
          y: vh * 0.72,
          z: -1400,
          rotationX: p.rotateX + 18,
          rotationY: p.rotateY,
          rotationZ: p.rotateZ,
          scale: 0.55,
          opacity: 0,
          force3D: true,
        });
      });

      gsap.set(deckOverlayRef.current, { autoAlpha: 0, y: 20 });
      gsap.set(gridOverlayRef.current, { autoAlpha: 0, y: 16 });
      gsap.set(gridCaptionRefs.current.filter(Boolean), { autoAlpha: 0, y: 8 });

      // Snappy, responsive scrub (0.2s) synced with Lenis
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          start: "top top",
          end: "+=3400",
          pin: true,
          scrub: 0.2,
          anticipatePin: 1,
          fastScrollEnd: true,
          onUpdate: (self) => {
            const p = self.progress;
            setIsDeckPhase(p >= 0.45 && p <= 0.75);
            setIsDarkSection(p >= 0.75);
            setActiveNav("fitur");
          },
        },
      });

      // Phase 0 -> 1: Scroll reveals the 3D Curved Ribbon cleanly from below
      tl.to(scrollHintRef.current, { autoAlpha: 0, duration: 0.18 }, 0);

      cards.forEach((el, i) => {
        const p = ribbonPoses[i];
        tl.to(
          el,
          {
            x: p.x,
            y: p.y,
            z: p.z,
            rotationX: p.rotateX,
            rotationY: p.rotateY,
            rotationZ: p.rotateZ,
            scale: p.scale,
            opacity: p.opacity,
            duration: 0.75,
            ease: "none",
            force3D: true,
          },
          0.06 + i * 0.012
        );
      });

      // Phase 1 -> 2: Curved Ribbon -> Diagonal Strip along top
      cards.forEach((el, i) => {
        const p = stripPoses[i];
        tl.to(
          el,
          {
            x: p.x,
            y: p.y,
            z: p.z,
            rotationX: p.rotateX,
            rotationY: p.rotateY,
            rotationZ: p.rotateZ,
            scale: p.scale,
            opacity: p.opacity,
            duration: 0.85,
            ease: "none",
            force3D: true,
          },
          0.9 + i * 0.014
        );
      });

      // Phase 2 -> 3: Diagonal Strip -> Fanned Wallet Deck
      tl.to(heroCopyRef.current, { autoAlpha: 0, y: -32, duration: 0.35 }, 1.65);

      cards.forEach((el, i) => {
        const p = deckPoses[i];
        tl.to(
          el,
          {
            x: p.x,
            y: p.y,
            z: p.z,
            rotationX: p.rotateX,
            rotationY: p.rotateY,
            rotationZ: p.rotateZ,
            scale: p.scale,
            opacity: p.opacity,
            duration: 0.9,
            ease: "none",
            force3D: true,
          },
          1.75 + i * 0.014
        );
      });

      tl.to(deckOverlayRef.current, { autoAlpha: 1, y: 0, duration: 0.35 }, 2.35);
      tl.to({}, { duration: 0.4 }, 2.75);

      // Phase 3 -> 4: Fanned Deck -> 4-Column Grid + Dark Gradient
      tl.to(deckOverlayRef.current, { autoAlpha: 0, y: -20, duration: 0.3 }, 3.15);
      tl.to(bgLayerRef.current, { opacity: 1, duration: 0.7, ease: "none" }, 3.25);

      cards.forEach((el, i) => {
        const p = gridPoses[i];
        tl.to(
          el,
          {
            x: p.x,
            y: p.y,
            z: p.z,
            rotationX: p.rotateX,
            rotationY: p.rotateY,
            rotationZ: p.rotateZ,
            scale: p.scale,
            opacity: p.opacity,
            duration: 0.9,
            ease: "none",
            force3D: true,
          },
          3.3 + i * 0.014
        );
      });

      tl.to(gridOverlayRef.current, { autoAlpha: 1, y: 0, duration: 0.35 }, 3.9);
      tl.to(
        gridCaptionRefs.current.filter(Boolean),
        { autoAlpha: 1, y: 0, stagger: 0.015, duration: 0.25 },
        4.0
      );
      tl.to({}, { duration: 0.35 }, 4.3);

      if (pricingRef.current) {
        ScrollTrigger.create({
          trigger: pricingRef.current,
          start: "top 55%",
          onEnter: () => {
            setIsDarkSection(true);
            setActiveNav("harga");
          },
          onLeaveBack: () => {
            setActiveNav("fitur");
          },
        });
      }

      if (section2Ref.current) {
        ScrollTrigger.create({
          trigger: section2Ref.current,
          start: "top 55%",
          onEnter: () => {
            setIsDarkSection(true);
            setActiveNav("mulai");
          },
          onLeaveBack: () => {
            setActiveNav("harga");
          },
        });
      }
    },
    { dependencies: [isDesktopAnimated], scope: rootRef, revertOnUpdate: true }
  );

  // Lightweight Mobile (<768px) Native-Touch 3D Scroll Choreography (8 cards, zero Lenis hijack)
  useGSAP(
    () => {
      if (!isMobileAnimated || !mobileStageRef.current) return;

      const cards = mobileCardRefs.current.filter(Boolean) as HTMLDivElement[];
      if (cards.length === 0) return;

      const vh = window.innerHeight;
      const total = cards.length;

      // Start completely clean: zero cards visible at scroll = 0
      cards.forEach((el, i) => {
        gsap.set(el, {
          x: (i % 2 === 0 ? -1 : 1) * 40,
          y: vh * 0.65,
          z: -900,
          rotationX: 22,
          rotationY: i % 2 === 0 ? 16 : -16,
          rotationZ: i % 2 === 0 ? -6 : 6,
          scale: 0.68,
          opacity: 0,
          force3D: true,
        });
      });

      gsap.set(mobileDeckHeadingRef.current, { autoAlpha: 0, y: 18 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: mobileStageRef.current,
          start: "top top",
          end: "+=1900",
          pin: true,
          scrub: 0.25,
          anticipatePin: 1,
          fastScrollEnd: true,
          onUpdate: (self) => {
            setIsDarkSection(self.progress >= 0.72);
            setActiveNav("fitur");
          },
        },
      });

      // Phase 0 -> 1: Scroll sweeps 8 cards into a smooth vertical 3D ribbon
      tl.to(mobileScrollHintRef.current, { autoAlpha: 0, duration: 0.15 }, 0);
      tl.to(mobileHeroRef.current, { autoAlpha: 0, y: -28, duration: 0.35 }, 0.18);

      cards.forEach((el, i) => {
        const offset = i - (total - 1) / 2;
        tl.to(
          el,
          {
            x: offset * 14,
            y: offset * 28 + 18,
            z: -Math.abs(offset) * 55,
            rotationX: 8,
            rotationY: -18,
            rotationZ: offset * -2.2,
            scale: 0.86,
            opacity: 1,
            duration: 0.75,
            ease: "none",
            force3D: true,
          },
          0.08 + i * 0.03
        );
      });

      // Phase 1 -> 2: Fan into centered 3D showcase deck + reveal heading
      tl.to(mobileDeckHeadingRef.current, { autoAlpha: 1, y: 0, duration: 0.35 }, 0.9);

      cards.forEach((el, i) => {
        const fromFront = total - 1 - i;
        tl.to(
          el,
          {
            x: (fromFront - 2) * 8,
            y: 44 + fromFront * -14,
            z: fromFront * -42,
            rotationX: 6,
            rotationY: -12,
            rotationZ: -2 + fromFront * 1.2,
            scale: Math.max(0.76, 0.92 - fromFront * 0.025),
            opacity: fromFront > 4 ? 0.45 : 1,
            duration: 0.75,
            ease: "none",
            force3D: true,
          },
          0.95 + i * 0.025
        );
      });

      // Phase 2 -> 3: Smooth dark navy-to-cobalt transition leading into the full 12-card grid
      tl.to(mobileBgLayerRef.current, { opacity: 1, duration: 0.55, ease: "none" }, 1.75);
      tl.to(mobileDeckHeadingRef.current, { autoAlpha: 0, y: -16, duration: 0.3 }, 1.85);
      cards.forEach((el, i) => {
        tl.to(
          el,
          {
            y: -vh * 0.12 + (i % 2) * 20,
            z: -240,
            rotationY: 0,
            rotationX: 0,
            rotationZ: 0,
            scale: 0.72,
            opacity: 0,
            duration: 0.55,
            ease: "none",
            force3D: true,
          },
          1.85 + i * 0.02
        );
      });
    },
    { dependencies: [isMobileAnimated], scope: rootRef, revertOnUpdate: true }
  );

  const handleToggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavigateSection = (section: NavSectionKey) => {
    setActiveNav(section);
    if (section === "harga") {
      pricingRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (section === "mulai") {
      section2Ref.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!isDesktopAnimated) {
      document.getElementById("katalog-grid")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (section === "fitur") {
      window.scrollTo({ top: 3100, behavior: "smooth" });
    }
  };

  const handleRegisterLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed) {
      router.push("/auth?mode=register");
      return;
    }
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!validEmail) {
      setFormFeedback({
        type: "error",
        message: t.emailInvalid,
      });
      return;
    }
    setFormFeedback({
      type: "success",
      message: t.emailRedirect,
    });
    window.setTimeout(() => {
      router.push(`/auth?mode=register&email=${encodeURIComponent(trimmed)}`);
    }, 450);
  };

  const filteredMobileCards =
    mobileFilter === "Semua"
      ? CORE_CARDS
      : CORE_CARDS.filter((c) => c.category === mobileFilter);

  return (
    <div id="top" ref={rootRef} className="relative overflow-x-clip">
      <div aria-hidden="true" className="grain-overlay" />

      <Navbar
        activeSection={activeNav}
        isDarkSection={isDarkSection}
        onNavigateSection={handleNavigateSection}
      />

      <main>
        {/* ============================================================
            INITIAL SSR / PENDING CLEAN HERO SHELL (ZERO FLASH ON RELOAD)
           ============================================================ */}
        {viewportMode === "pending" ? (
          <div key="pending-hero-host">
            <section
              aria-label="Halaman awal KARYA"
              className={`relative h-dvh w-full overflow-hidden transition-colors duration-300 ${
                isDarkTheme
                  ? "bg-[#0B1222] text-[#F4F6FB]"
                  : "bg-[#EDECE8] text-[#111111]"
              }`}
            >
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
                <h1
                  className={`font-serif text-[clamp(3rem,13vw,4.8rem)] leading-[0.95] tracking-[-0.02em] md:text-[clamp(3.6rem,9.2vw,8.2rem)] md:leading-[0.94] ${
                    isDarkTheme ? "text-[#F4F6FB]" : "text-[#111111]"
                  }`}
                >
                  {t.heroLine1}
                  <br />
                  {t.heroLine2}
                </h1>
                <p
                  className={`mt-4 max-w-md text-sm leading-relaxed sm:text-base md:mt-5 md:max-w-xl md:text-lg ${
                    isDarkTheme ? "text-[#B6C4E0]" : "text-[#3F3F3B]"
                  }`}
                >
                  {t.heroSub}
                </p>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex justify-center md:bottom-7">
                <span
                  className={`font-mono text-[11px] uppercase tracking-[0.2em] md:text-xs md:tracking-[0.22em] ${
                    isDarkTheme ? "text-[#B6C4E0]" : "text-[#3F3F3B]"
                  }`}
                >
                  {t.scrollCue}
                </span>
              </div>
            </section>
          </div>
        ) : viewportMode === "desktop" ? (
          <div key="desktop-stage-host">
            <section
              ref={stageRef}
              aria-label="Eksplorasi modul KARYA dalam animasi kartu 3D"
              className={`relative h-dvh w-full overflow-hidden transition-colors duration-300 ${
                isDarkTheme
                  ? "bg-[#0B1222] text-[#F4F6FB]"
                  : "bg-[#EDECE8] text-[#111111]"
              }`}
            >
              <div
                ref={bgLayerRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0"
                style={{
                  background:
                    "linear-gradient(150deg, #0B1A3A 0%, #152D70 55%, #2E4BFF 100%)",
                }}
              />

              {/* Clean Initial Hero Headline (centered, zero cards visible before scroll) */}
              <div
                ref={heroCopyRef}
                className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
              >
                <h1
                  className={`font-serif text-[clamp(3.6rem,9.2vw,8.2rem)] leading-[0.94] tracking-[-0.02em] ${
                    isDarkTheme ? "text-[#F4F6FB]" : "text-[#111111]"
                  }`}
                >
                  {t.heroLine1}
                  <br />
                  {t.heroLine2}
                </h1>
                <p
                  className={`mt-5 max-w-xl text-base leading-relaxed md:text-lg ${
                    isDarkTheme ? "text-[#B6C4E0]" : "text-[#3F3F3B]"
                  }`}
                >
                  {t.heroSub}
                </p>
              </div>

              {/* Bottom mono scroll cue */}
              <div
                ref={scrollHintRef}
                className="pointer-events-none absolute inset-x-0 bottom-7 z-20 flex justify-center"
              >
                <span
                  className={`font-mono text-xs uppercase tracking-[0.22em] ${
                    isDarkTheme ? "text-[#B6C4E0]" : "text-[#3F3F3B]"
                  }`}
                >
                  {t.scrollCue}
                </span>
              </div>

              {/* Arrangement 3 Overlay */}
              <div
                ref={deckOverlayRef}
                className="invisible pointer-events-none absolute inset-0 z-30 flex flex-col justify-between px-8 pt-24 pb-10 opacity-0 lg:px-14"
              >
                <div
                  className={`flex items-center gap-4 font-mono text-xs uppercase tracking-[0.14em] ${
                    isDarkTheme ? "text-[#B6C4E0]" : "text-[#333330]"
                  }`}
                >
                  <span>{clockText} WIB</span>
                  <span aria-hidden="true">/</span>
                  <span>{t.deckMeta}</span>
                </div>

                <div className="flex items-end justify-between gap-8">
                  <div className="max-w-md">
                    <h2
                      className={`font-serif text-[clamp(2.6rem,4.8vw,4.5rem)] leading-[0.96] tracking-[-0.02em] ${
                        isDarkTheme ? "text-[#F4F6FB]" : "text-[#111111]"
                      }`}
                    >
                      {t.deckHeading}
                    </h2>
                    <p
                      className={`mt-4 text-sm leading-relaxed ${
                        isDarkTheme ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                      }`}
                    >
                      {t.deckSub}
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Filter kategori fitur"
                    className="pointer-events-auto flex flex-col items-end gap-1"
                  >
                    {CARD_CATEGORIES.map((cat) => {
                      const isSelected = activeCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveCategory(cat)}
                          onClick={() => setActiveCategory(cat)}
                          className={`min-h-[36px] rounded-md px-3 py-1 font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
                            isSelected
                              ? isDarkTheme
                                ? "bg-white text-[#111111]"
                                : "bg-[#111111] text-white"
                              : isDarkTheme
                              ? "text-[#B6C4E0] hover:bg-white/10 hover:text-white"
                              : "text-[#4A4A46] hover:bg-[#111111]/8 hover:text-[#111111]"
                          }`}
                        >
                          {CATEGORY_LABELS[lang][cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Arrangement 4 Overlay */}
              <div
                ref={gridOverlayRef}
                className="invisible pointer-events-none absolute inset-x-0 top-20 z-30 mx-auto flex max-w-6xl items-end justify-between px-8 opacity-0"
              >
                <div>
                  <h2 className="font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[0.98] text-white">
                    {t.gridHeading}
                  </h2>
                </div>
                <Link
                  href="/auth?mode=register"
                  className="pointer-events-auto inline-flex min-h-[44px] items-center rounded-full bg-[#111111] px-6 text-sm font-medium text-white transition-colors hover:bg-white hover:text-[#111111]"
                >
                  {t.gridCta}
                </Link>
              </div>

              {/* Persistent 18 3D Cards */}
              <div className="stage-perspective pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                {ALL_STAGE_CARDS.map((card, i) => {
                  const matchesCategory =
                    activeCategory === "Semua" || card.category === activeCategory;
                  const liftInDeck =
                    isDeckPhase && activeCategory !== "Semua" && matchesCategory;
                  const dimInDeck =
                    isDeckPhase && activeCategory !== "Semua" && !matchesCategory;

                  return (
                    <div
                      key={card.id}
                      ref={(el) => {
                        cardRefs.current[i] = el;
                      }}
                      className="preserve-3d pointer-events-auto absolute opacity-0"
                      style={{
                        zIndex: liftInDeck ? 40 : 18 - i,
                      }}
                    >
                      <div
                        className={
                          isDeckPhase
                            ? "transition-transform transition-opacity duration-200 ease-out"
                            : ""
                        }
                        style={{
                          transform: liftInDeck
                            ? "translate3d(0, -18px, 80px)"
                            : "translate3d(0, 0, 0)",
                          opacity: dimInDeck ? 0.3 : 1,
                        }}
                      >
                        <ToolCard
                          card={card}
                          priority={i < 4}
                          isFlipped={!!flippedIds[card.id]}
                          onToggleFlip={() => handleToggleFlip(card.id)}
                        />

                        {i < 12 && (
                          <div
                            ref={(el) => {
                              gridCaptionRefs.current[i] = el;
                            }}
                            className="mt-2.5 flex items-center justify-between gap-2 px-1 text-white opacity-0"
                          >
                            <span className="text-sm font-medium text-white">
                              {lang === "en" && CARD_EN_MAP[card.id]
                                ? CARD_EN_MAP[card.id].featureName
                                : card.featureName}
                            </span>
                            <span className="font-mono text-[11px] text-[#DCE6FF]">
                              {lang === "en" && CARD_EN_MAP[card.id]
                                ? CARD_EN_MAP[card.id].benefit
                                : card.benefit}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          /* ============================================================
             MOBILE (<768px) LIGHTWEIGHT 3D SCROLL STAGE + REDUCED-MOTION GRID
             ============================================================ */
          <div key="mobile-or-reduced-host">
            {isMobileAnimated ? (
              <section
                ref={mobileStageRef}
                aria-label="Eksplorasi fitur KARYA dalam animasi scroll 3D mobile"
                className={`relative h-dvh w-full overflow-hidden transition-colors duration-300 ${
                  isDarkTheme
                    ? "bg-[#0B1222] text-[#F4F6FB]"
                    : "bg-[#EDECE8] text-[#111111]"
                }`}
              >
                {/* Dark transition backdrop matching Section grid */}
                <div
                  ref={mobileBgLayerRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0"
                  style={{
                    background:
                      "linear-gradient(150deg, #0B1A3A 0%, #152D70 55%, #2E4BFF 100%)",
                  }}
                />

                {/* Clean Initial Mobile Hero (zero cards visible at scroll = 0) */}
                <div
                  ref={mobileHeroRef}
                  className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
                >
                  <h1
                    className={`font-serif text-[clamp(3rem,13vw,4.8rem)] leading-[0.95] tracking-[-0.02em] ${
                      isDarkTheme ? "text-[#F4F6FB]" : "text-[#111111]"
                    }`}
                  >
                    {t.heroLine1}
                    <br />
                    {t.heroLine2}
                  </h1>
                  <p
                    className={`mt-4 max-w-md text-sm leading-relaxed sm:text-base ${
                      isDarkTheme ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {t.heroSub}
                  </p>
                </div>

                {/* Mobile Deck Heading revealed mid-scroll */}
                <div
                  ref={mobileDeckHeadingRef}
                  className="invisible pointer-events-none absolute inset-x-0 top-24 z-30 px-6 text-center opacity-0"
                >
                  <h2
                    className={`font-serif text-4xl leading-[0.98] ${
                      isDarkTheme ? "text-[#F4F6FB]" : "text-[#111111]"
                    }`}
                  >
                    {t.deckHeading}
                  </h2>
                </div>

                {/* Bottom mono scroll cue */}
                <div
                  ref={mobileScrollHintRef}
                  className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex justify-center"
                >
                  <span
                    className={`font-mono text-[11px] uppercase tracking-[0.2em] ${
                      isDarkTheme ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {t.scrollCue}
                  </span>
                </div>

                {/* 8 Lightweight 3D Scroll Cards */}
                <div className="stage-perspective pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  {CORE_CARDS.slice(0, 8).map((card, i) => (
                    <div
                      key={`mob-${card.id}`}
                      ref={(el) => {
                        mobileCardRefs.current[i] = el;
                      }}
                      className="preserve-3d pointer-events-auto absolute opacity-0"
                      style={{ zIndex: i + 1 }}
                    >
                      <ToolCard
                        card={card}
                        priority={i < 2}
                        className="w-[276px]"
                        isFlipped={!!flippedIds[`mob-${card.id}`]}
                        onToggleFlip={() => handleToggleFlip(`mob-${card.id}`)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              /* Reduced-motion direct hero */
              <section
                className={`pt-28 pb-8 transition-colors duration-300 ${
                  isDarkTheme
                    ? "bg-[#0B1222] text-[#F4F6FB]"
                    : "bg-[#EDECE8] text-[#111111]"
                }`}
              >
                <div className="mx-auto max-w-6xl px-5">
                  <h1 className="font-serif text-[clamp(3rem,12vw,5.5rem)] leading-[0.95] tracking-[-0.02em]">
                    {t.heroLine1}
                    <br />
                    {t.heroLine2}
                  </h1>
                  <p
                    className={`mt-4 max-w-2xl text-base leading-relaxed ${
                      isDarkTheme ? "text-[#B6C4E0]" : "text-[#4A4A46]"
                    }`}
                  >
                    {t.heroSub}
                  </p>
                </div>
              </section>
            )}

            {/* Full Interactive 12-Card Grid below the mobile 3D stage */}
            <section
              className="px-4 py-12 text-white sm:px-6"
              style={{
                background:
                  "linear-gradient(150deg, #0B1A3A 0%, #152D70 55%, #2E4BFF 100%)",
              }}
            >
              <div id="katalog-grid" className="mx-auto max-w-6xl">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <h2 className="font-serif text-4xl leading-none text-white sm:text-5xl">
                      {t.gridHeading}
                    </h2>
                    <p className="mt-2 text-sm text-[#DCE6FF]">{t.gridSub}</p>
                  </div>
                  <Link
                    href="/auth?mode=register"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-5 text-sm font-medium text-[#111111]"
                  >
                    {t.gridCta}
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {CARD_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMobileFilter(cat)}
                      className={`min-h-[40px] rounded-full px-3.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                        mobileFilter === cat
                          ? "bg-white text-[#111111]"
                          : "bg-white/12 text-white hover:bg-white/20"
                      }`}
                    >
                      {CATEGORY_LABELS[lang][cat]}
                    </button>
                  ))}
                </div>

                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredMobileCards.map((card, idx) => (
                    <div key={card.id} className="flex flex-col">
                      <ToolCard
                        card={card}
                        priority={idx < 2}
                        className="w-full"
                        isFlipped={!!flippedIds[card.id]}
                        onToggleFlip={() => handleToggleFlip(card.id)}
                      />
                      <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                        <span className="text-sm font-medium text-white">
                          {lang === "en" && CARD_EN_MAP[card.id]
                            ? CARD_EN_MAP[card.id].featureName
                            : card.featureName}
                        </span>
                        <span className="font-mono text-[11px] text-[#DCE6FF]">
                          {lang === "en" && CARD_EN_MAP[card.id]
                            ? CARD_EN_MAP[card.id].benefit
                            : card.benefit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            PRICING SECTION: PAKET GRATIS VS PREMIUM (2-TIER SAAS)
           ============================================================ */}
        <section
          id="harga-section"
          ref={pricingRef}
          className="relative border-t border-white/12 bg-[#0B1733] px-5 py-20 text-white md:px-8 md:py-28"
        >
          <div className="mx-auto max-w-5xl">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#9BB8FF]">
                {t.pricingEyebrow}
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.5rem,5.4vw,4.4rem)] leading-[0.98] text-white">
                {t.pricingHeading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#DCE6FF]">
                {t.pricingSub}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Paket Gratis */}
              <div className="flex flex-col justify-between rounded-3xl border border-white/18 bg-[#102046] p-7">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-3xl text-white">
                      {t.freeTitle}
                    </h3>
                    <span className="rounded-md bg-white/12 px-2.5 py-1 font-mono text-xs text-[#DCE6FF]">
                      STARTER
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-3xl font-semibold text-white">
                    Rp 0{" "}
                    <span className="text-xs font-normal text-[#B7C7E8]">
                      {t.perMonth}
                    </span>
                  </p>
                  <p className="mt-3 text-sm text-[#C7D6FF]">{t.freeSub}</p>
                  <ul className="mt-6 space-y-3 text-sm text-[#EAF0FF]">
                    {t.freeBullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/auth?mode=register&plan=free"
                  className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-[#111111]"
                >
                  {t.freeCta}
                </Link>
              </div>

              {/* Paket Premium */}
              <div className="flex flex-col justify-between rounded-3xl border-2 border-[#6B8AFF] bg-[#162C63] p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-3xl text-white">
                      {t.premiumTitle}
                    </h3>
                    <span className="rounded-md bg-[#10B981] px-2.5 py-1 font-mono text-xs font-semibold text-[#062B20]">
                      {PREMIUM_PROMO_ACTIVE
                        ? lang === "en"
                          ? "LAUNCH PROMO · FREE"
                          : "PROMO PELUNCURAN"
                        : "PRO FREELANCER"}
                    </span>
                  </div>
                  {PREMIUM_PROMO_ACTIVE ? (
                    <div className="mt-3">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono text-3xl font-semibold text-white">
                          Rp 0
                        </span>
                        <span className="font-mono text-sm text-[#9BB8FF] line-through">
                          Rp 99.000{t.perMonth}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#86EFAC]">
                        {lang === "en"
                          ? "Limited-time launch promo (normal price Rp 99,000/mo)"
                          : "Gratis selama masa promo peluncuran (harga normal Rp 99.000/bln)"}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 font-mono text-3xl font-semibold text-white">
                      Rp 99.000{" "}
                      <span className="text-xs font-normal text-[#C7D6FF]">
                        {t.perMonth}
                      </span>
                    </p>
                  )}
                  <p className="mt-3 text-sm text-[#DCE6FF]">{t.premiumSub}</p>
                  <ul className="mt-6 space-y-3 text-sm text-white">
                    {t.premiumBullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/auth?mode=register&plan=premium"
                  className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#EDECE8]"
                >
                  {PREMIUM_PROMO_ACTIVE
                    ? lang === "en"
                      ? "Claim Free Premium (Promo)"
                      : "Klaim Premium Gratis (Promo)"
                    : t.premiumCta}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 2: CONCAVE ARC CLOSING CTA & ACCOUNT REGISTRATION
           ============================================================ */}
        <section
          id="akses-section"
          ref={section2Ref}
          className="relative overflow-hidden py-24 text-white md:py-32"
          style={{
            background:
              "linear-gradient(175deg, #0B1733 0%, #102457 52%, #1D3AA8 100%)",
          }}
        >
          <div
            aria-hidden="true"
            className="stage-perspective pointer-events-none absolute inset-x-0 top-10 hidden h-[320px] items-center justify-center opacity-50 md:flex"
          >
            {CORE_CARDS.slice(0, 7).map((card, i) => {
              const pose = getConcaveArcLayout(i, 7, 1280);
              return (
                <div
                  key={`arc-${card.id}`}
                  className="preserve-3d absolute"
                  style={{
                    transform: `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateX(${pose.rotateX}deg) rotateY(${pose.rotateY}deg) rotateZ(${pose.rotateZ}deg) scale(${pose.scale})`,
                    opacity: pose.opacity,
                  }}
                >
                  <ToolCard card={card} interactive={false} />
                </div>
              );
            })}
          </div>

          <div className="relative z-10 mx-auto max-w-4xl px-5 text-center">
            <h2 className="font-serif text-[clamp(2.8rem,7.2vw,6.2rem)] leading-[0.95] tracking-[-0.02em] text-white">
              {t.ctaLine1}
              <br />
              {t.ctaLine2}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#DCE6FF]">
              {t.ctaSub}
            </p>

            <form
              onSubmit={handleRegisterLaunch}
              noValidate
              className="mx-auto mt-8 max-w-lg"
            >
              <label htmlFor="workspace-email" className="sr-only">
                {t.emailPlaceholder}
              </label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-[#070E20]/90 p-2 shadow-xl">
                <input
                  id="workspace-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (formFeedback.type !== "idle") {
                      setFormFeedback({ type: "idle", message: "" });
                    }
                  }}
                  placeholder={t.emailPlaceholder}
                  className="min-h-[48px] flex-1 bg-transparent px-3 text-sm text-white placeholder:text-[#9BB2E0] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={t.navRegister}
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#111111] transition-colors hover:bg-[#EDECE8]"
                >
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M5 12H19M13 6L19 12L13 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              {formFeedback.type !== "idle" && (
                <p
                  role="status"
                  className={`mt-3 text-left text-xs ${
                    formFeedback.type === "error"
                      ? "text-[#FCA5A5]"
                      : "text-[#A7F3D0]"
                  }`}
                >
                  {formFeedback.message}
                </p>
              )}
            </form>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/auth?mode=register&plan=free"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-5 text-sm font-medium text-[#111111] transition-colors hover:bg-[#EDECE8]"
              >
                {t.freeCta}
              </Link>
              <Link
                href="/auth?mode=login"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/25 bg-[#070E20]/70 px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-[#111111]"
              >
                {t.alreadyAccount}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/15 bg-[#070F24] px-6 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <BrandLogo inverted />
            <p className="mt-2 text-xs text-[#B7C7E8]">{t.footerDesc}</p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[#DCE6FF]">
            <Link href="/auth?mode=login" className="hover:text-white">
              {t.navLogin}
            </Link>
            <Link href="/auth?mode=register" className="hover:text-white">
              {t.navRegister}
            </Link>
            <Link href="/workspace" className="hover:text-white">
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
