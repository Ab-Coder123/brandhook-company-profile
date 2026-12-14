"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  Loader2,
  MessageCircle,
} from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/types/src/display/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProfileControlsBar } from "@/components/ProfileControlsBar";
import { ProfileThumbGrid } from "@/components/ProfileThumbGrid";

const DEFAULT_TOTAL_SLIDES = 112;
const STREAM_PDF_URL = "/api/pdf";
const TOTAL_PDF_BYTES = 137037968;
const INITIAL_CHUNK_BYTES = 262144;
const RANGE_STEP_BYTES = 1048576;
const ORIGINAL_PDF_URL =
  "https://github.com/Ab-Coder123/brandhook-company-profile/releases/download/v1.0.0/Company_Profile_Linearized.pdf";
const WHATSAPP_URL = "https://wa.me/201033000086";

export function CompanyProfileViewer() {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [totalSlides, setTotalSlides] = useState(DEFAULT_TOTAL_SLIDES);
  const [current, setCurrent] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [gridOpen, setGridOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingPage, setLoadingPage] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(1, Math.min(totalSlides, next));
      setCurrent(clamped);
      setPageInput(String(clamped));
    },
    [totalSlides]
  );

  const prevSlide = useCallback(() => goTo(current - 1), [current, goTo]);
  const nextSlide = useCallback(() => goTo(current + 1), [current, goTo]);

  // Initialize Linearized 130.69 MB PDF via HTTP Range streaming (no full download)
  useEffect(() => {
    let cancelled = false;
    let activeTask: { destroy: () => Promise<void> } | null = null;

    async function initPdf() {
      try {
        setLoadingPage(true);
        setLoadError(null);
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        // Fetch initial 256 KB via explicit HTTP Range so we never trigger a 307 full-file redirect
        const initRes = await fetch(STREAM_PDF_URL, {
          headers: { Range: `bytes=0-${INITIAL_CHUNK_BYTES - 1}` },
        });
        if (!initRes.ok) {
          throw new Error(`PDF stream init failed (${initRes.status})`);
        }
        const initBytes = new Uint8Array(await initRes.arrayBuffer());

        class SameOriginRangeTransport extends pdfjs.PDFDataRangeTransport {
          override requestDataRange(begin: number, end: number) {
            void (async () => {
              let offset = begin;
              while (offset < end && !cancelled) {
                const chunkEnd = Math.min(end - 1, offset + RANGE_STEP_BYTES - 1);
                try {
                  const res = await fetch(STREAM_PDF_URL, {
                    headers: { Range: `bytes=${offset}-${chunkEnd}` },
                  });
                  if (!res.ok) {
                    throw new Error(`Range ${offset}-${chunkEnd} failed (${res.status})`);
                  }
                  const bytes = new Uint8Array(await res.arrayBuffer());
                  if (!cancelled) {
                    this.onDataRange(offset, bytes);
                  }
                  offset += bytes.byteLength;
                  if (bytes.byteLength === 0) break;
                } catch (err) {
                  if (!cancelled) {
                    setLoadError(
                      err instanceof Error ? err.message : "Failed to stream PDF range"
                    );
                  }
                  break;
                }
              }
            })();
          }
        }

        const transport = new SameOriginRangeTransport(TOTAL_PDF_BYTES, initBytes, false);

        const loadingTask = pdfjs.getDocument({
          range: transport,
          rangeChunkSize: 524288,
          disableAutoFetch: true,
          disableStream: true,
        });
        activeTask = loadingTask;

        const doc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setTotalSlides(doc.numPages);
        setPdfDoc(doc);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to stream PDF"
          );
          setLoadingPage(false);
        }
      }
    }

    initPdf();

    return () => {
      cancelled = true;
      if (activeTask) {
        activeTask.destroy().catch(() => {});
      }
    };
  }, []);

  // Render active page from the 130MB PDF directly onto crisp HiDPI canvas
  const renderCurrentPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current || !canvasWrapRef.current) return;

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {}
    }

    setLoadingPage(true);
    try {
      const page = await pdfDoc.getPage(current);
      const baseViewport = page.getViewport({ scale: 1 });
      const wrap = canvasWrapRef.current;

      const availW = Math.max(wrap.clientWidth - 24, 320);
      const availH = Math.max(window.innerHeight * (isFullscreen ? 0.86 : 0.72), 260);
      const fitScale = Math.min(
        availW / baseViewport.width,
        availH / baseViewport.height
      );
      const displayScale = zoomed ? fitScale * 1.65 : fitScale;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cssViewport = page.getViewport({ scale: displayScale });
      const renderViewport = page.getViewport({ scale: displayScale * dpr });

      const canvas = canvasRef.current;
      canvas.width = Math.floor(renderViewport.width);
      canvas.height = Math.floor(renderViewport.height);
      canvas.style.width = `${Math.floor(cssViewport.width)}px`;
      canvas.style.height = `${Math.floor(cssViewport.height)}px`;

      const task = page.render({
        canvas,
        viewport: renderViewport,
      });
      renderTaskRef.current = task;
      await task.promise;
      setLoadingPage(false);
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : "";
      if (name !== "RenderingCancelledException") {
        setLoadingPage(false);
      }
    }
  }, [current, isFullscreen, pdfDoc, zoomed]);

  useEffect(() => {
    renderCurrentPage();
  }, [renderCurrentPage]);

  useEffect(() => {
    const onResize = () => {
      renderCurrentPage();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [renderCurrentPage]);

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

  const progressPct = Math.round((current / totalSlides) * 100);

  return (
    <div className="relative flex min-h-dvh flex-col justify-between overflow-x-clip bg-void py-4">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-32 top-1/4 h-96 w-96 rounded-full bg-hook-indigo/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-32 bottom-1/4 h-96 w-96 rounded-full bg-hook-orange/15 blur-3xl"
      />

      <main className="bh-container relative z-10 flex flex-1 flex-col justify-center">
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
                {totalSlides} Pages • 130.69 MB Original PDF Stream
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
              <span>All Pages</span>
            </button>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-indigo bg-hook-indigo/15 px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-ink-primary transition-colors hover:bg-hook-indigo/25"
            >
              <MessageCircle
                className="h-3.5 w-3.5 text-hook-indigo-bright"
                aria-hidden="true"
              />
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
              <span>Download PDF (130 MB)</span>
            </a>
          </div>
        </header>

        <div
          ref={stageRef}
          className={`relative flex flex-col overflow-hidden rounded-2xl border border-border-strong bg-[#070B14] shadow-2xl ${
            isFullscreen ? "h-screen w-screen rounded-none border-0 p-3" : ""
          }`}
        >
          <div
            ref={canvasWrapRef}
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
            className={`relative flex min-h-[58vh] flex-1 items-center justify-center p-2 sm:min-h-[68vh] ${
              zoomed ? "overflow-auto" : "overflow-hidden"
            }`}
          >
            <canvas
              ref={canvasRef}
              onClick={() => setZoomed((z) => !z)}
              aria-label={`BrandHook Original 130MB PDF Page ${current} of ${totalSlides}`}
              className={`rounded-md shadow-xl transition-opacity duration-200 ${
                zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
              } ${loadingPage ? "opacity-55" : "opacity-100"}`}
            />

            {loadingPage ? (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-void/45 backdrop-blur-[2px]">
                <Loader2
                  className="h-8 w-8 animate-spin text-hook-orange"
                  aria-hidden="true"
                />
                <span className="rounded-full border border-border-strong bg-void/85 px-3 py-1 font-heading text-xs font-bold uppercase tracking-wider text-ink-primary">
                  Streaming Page {current} from 130.69 MB PDF...
                </span>
              </div>
            ) : null}

            {loadError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-void/90 p-6 text-center">
                <p className="text-sm text-ink-primary">{loadError}</p>
                <a
                  href={ORIGINAL_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-hook-orange px-4 py-2 font-heading text-xs font-bold uppercase text-void"
                >
                  Open Original 130MB PDF Directly
                </a>
              </div>
            ) : null}

            {!zoomed && current > 1 ? (
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous page"
                className="absolute left-3 top-1/2 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-void/75 p-2.5 text-ink-primary backdrop-blur-md transition-all hover:scale-105 hover:border-hook-orange sm:inline-flex"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            {!zoomed && current < totalSlides ? (
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next page"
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
            total={totalSlides}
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

      <footer className="bh-container relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="font-display font-bold uppercase tracking-wider">
          <span className="bh-gradient-text">No Hook. No Look.</span> — Cairo (Al
          Maadi HQ)
        </span>
        <span>Streaming live from 130.69 MB Original PDF • Use ← / → arrows or swipe</span>
      </footer>

      {gridOpen ? (
        <ProfileThumbGrid
          totalSlides={totalSlides}
          currentSlide={current}
          onSelectSlide={goTo}
          onClose={() => setGridOpen(false)}
        />
      ) : null}
    </div>
  );
}
