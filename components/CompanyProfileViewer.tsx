"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  MessageCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProfileControlsBar } from "@/components/ProfileControlsBar";
import { ProfileThumbGrid } from "@/components/ProfileThumbGrid";

const TOTAL_SLIDES = 112;
const ORIGINAL_PDF_URL =
  "https://github.com/Ab-Coder123/BrandHook/releases/download/company-profile-v1/Company.Profile.pdf";
const WHATSAPP_URL = "https://wa.me/201033000086";

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

function slideSrc(n: number): string {
  return `/company-profile/slides/slide-${pad3(n)}.webp`;
}

export function CompanyProfileViewer() {
  const [current, setCurrent] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [gridOpen, setGridOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback((next: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_SLIDES, next));
    setCurrent(clamped);
    setPageInput(String(clamped));
  }, []);

  const prevSlide = useCallback(() => goTo(current - 1), [current, goTo]);
  const nextSlide = useCallback(() => goTo(current + 1), [current, goTo]);

  useEffect(() => {
    const targets = [current - 1, current + 1, current + 2].filter(
      (n) => n >= 1 && n <= TOTAL_SLIDES
    );
    targets.forEach((n) => {
      const img = new window.Image();
      img.src = slideSrc(n);
    });
  }, [current]);

  const toggleFullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gridOpen) {
        if (e.key === "Escape") setGridOpen(false);
        return;
      }
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prevSlide();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gridOpen, nextSlide, prevSlide, toggleFullscreen]);

  const progressPct = Math.round((current / TOTAL_SLIDES) * 100);

  return (
    <div className="relative flex min-h-dvh flex-col justify-between overflow-x-clip bg-void py-4">
      {/* Signature BrandHook Indigo x Orange Ambient Backdrop Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-32 top-1/4 h-96 w-96 rounded-full bg-hook-indigo/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-32 bottom-1/4 h-96 w-96 rounded-full bg-hook-orange/15 blur-3xl"
      />

      <main className="bh-container relative z-10 flex flex-1 flex-col justify-center">
        {/* BrandHook Floating Glass Top Bar */}
        <header className="bh-glass-strong bh-glow-dual relative mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-strong px-4 py-2.5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-hook-indigo to-hook-orange opacity-80"
          />

          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brandhook-logo.png"
              alt="BrandHook Advertising"
              width={560}
              height={334}
              className="h-9 w-auto object-contain sm:h-10"
            />
            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-border-strong sm:inline-block"
            />
            <div className="flex flex-col">
              <span className="font-display text-sm font-black uppercase tracking-tight text-ink-primary sm:text-base">
                Company Profile
              </span>
              <span className="font-heading text-[11px] font-bold uppercase tracking-wider text-hook-indigo-bright">
                {TOTAL_SLIDES} Slides • Full HD Deck
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGridOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-void px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-ink-primary transition-colors hover:border-border-indigo"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Slides</span>
            </button>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-indigo bg-hook-indigo/15 px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-ink-primary transition-colors hover:bg-hook-indigo/25"
            >
              <MessageCircle className="h-3.5 w-3.5 text-hook-indigo-bright" aria-hidden="true" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>

            <a
              href={ORIGINAL_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              download="BrandHook-Company-Profile-Original.pdf"
              className="inline-flex items-center gap-2 rounded-full bg-hook-orange px-4 py-2 font-heading text-xs font-extrabold uppercase tracking-wider text-void transition-transform duration-150 hover:scale-[1.03] bh-glow-orange"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Original PDF (130 MB)</span>
            </a>
          </div>
        </header>

        {/* Main High-Res Interactive Slide Stage */}
        <div
          ref={stageRef}
          className={`relative flex flex-col overflow-hidden rounded-2xl border border-border-strong bg-[#070B14] shadow-2xl ${
            isFullscreen ? "h-screen w-screen rounded-none border-0 p-3" : ""
          }`}
        >
          <div
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = touchStartX.current - endX;
              if (diff > 45) nextSlide();
              else if (diff < -45) prevSlide();
              touchStartX.current = null;
            }}
            className={`relative flex flex-1 items-center justify-center ${
              zoomed ? "overflow-auto p-2" : "overflow-hidden"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slideSrc(current)}
              alt={`BrandHook Company Profile Slide ${current} of ${TOTAL_SLIDES}`}
              width={1920}
              height={1130}
              decoding="async"
              onClick={() => setZoomed((z) => !z)}
              className={`select-none transition-transform duration-200 ${
                zoomed
                  ? "w-[155%] max-w-none cursor-zoom-out"
                  : "max-h-[73vh] w-full cursor-zoom-in object-contain"
              } ${isFullscreen && !zoomed ? "max-h-[88vh]" : ""}`}
            />

            {!zoomed && current > 1 ? (
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="absolute left-3 top-1/2 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-void/75 p-2.5 text-ink-primary backdrop-blur-md transition-all hover:scale-105 hover:border-hook-orange sm:inline-flex"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            {!zoomed && current < TOTAL_SLIDES ? (
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="absolute right-3 top-1/2 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-void/75 p-2.5 text-ink-primary backdrop-blur-md transition-all hover:scale-105 hover:border-hook-orange sm:inline-flex"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="h-1 w-full bg-surface">
            <div
              className="h-full bg-gradient-to-r from-hook-indigo to-hook-orange transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ProfileControlsBar
            current={current}
            total={TOTAL_SLIDES}
            pageInput={pageInput}
            zoomed={zoomed}
            isFullscreen={isFullscreen}
            onPrev={prevSlide}
            onNext={nextSlide}
            onPageInputChange={setPageInput}
            onJumpTo={goTo}
            onResetInput={() => setPageInput(String(current))}
            onToggleZoom={() => setZoomed((z) => !z)}
            onToggleFullscreen={toggleFullscreen}
          />
        </div>
      </main>

      {/* Subtle BrandHook Footer Strip */}
      <footer className="bh-container relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="font-display font-bold uppercase tracking-wider">
          <span className="bh-gradient-text">No Hook. No Look.</span> — Cairo (Al Maadi HQ)
        </span>
        <span>Use ← / → arrows or swipe to navigate • Click slide to zoom</span>
      </footer>

      {gridOpen ? (
        <ProfileThumbGrid
          totalSlides={TOTAL_SLIDES}
          currentSlide={current}
          onSelectSlide={goTo}
          onClose={() => setGridOpen(false)}
        />
      ) : null}
    </div>
  );
}
