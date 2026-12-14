"use client";

import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface ProfileControlsBarProps {
  readonly current: number;
  readonly total: number;
  readonly pageInput: string;
  readonly zoomed: boolean;
  readonly isFullscreen: boolean;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onPageInputChange: (val: string) => void;
  readonly onJumpTo: (page: number) => void;
  readonly onResetInput: () => void;
  readonly onToggleZoom: () => void;
  readonly onToggleFullscreen: () => void;
}

export function ProfileControlsBar({
  current,
  total,
  pageInput,
  zoomed,
  isFullscreen,
  onPrev,
  onNext,
  onPageInputChange,
  onJumpTo,
  onResetInput,
  onToggleZoom,
  onToggleFullscreen,
}: ProfileControlsBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-void/90 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={current <= 1}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 font-heading text-xs font-bold text-ink-primary transition-colors hover:border-border-indigo disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={current >= total}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 font-heading text-xs font-bold text-ink-primary transition-colors hover:border-border-orange disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = Number.parseInt(pageInput, 10);
          if (!Number.isNaN(parsed)) onJumpTo(parsed);
        }}
        className="flex items-center gap-2 text-xs text-ink-secondary"
      >
        <span>Slide</span>
        <input
          type="number"
          min={1}
          max={total}
          value={pageInput}
          onChange={(e) => onPageInputChange(e.target.value)}
          onBlur={() => {
            const parsed = Number.parseInt(pageInput, 10);
            if (!Number.isNaN(parsed)) onJumpTo(parsed);
            else onResetInput();
          }}
          aria-label="Jump to slide number"
          className="w-14 rounded-lg border border-border-strong bg-surface px-2 py-1 text-center font-heading font-bold text-ink-primary focus:border-hook-indigo focus:outline-none"
        />
        <span className="text-ink-muted">/ {total}</span>
      </form>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleZoom}
          aria-label={zoomed ? "Zoom out" : "Zoom in"}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 font-heading text-xs font-bold text-ink-primary transition-colors hover:border-border-indigo"
        >
          {zoomed ? (
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{zoomed ? "Fit" : "Zoom"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 font-heading text-xs font-bold text-ink-primary transition-colors hover:border-border-orange"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {isFullscreen ? "Exit" : "Fullscreen"}
          </span>
        </button>
      </div>
    </div>
  );
}
