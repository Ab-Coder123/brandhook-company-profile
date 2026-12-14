"use client";

import { X } from "lucide-react";

interface ProfileThumbGridProps {
  readonly totalSlides: number;
  readonly currentSlide: number;
  readonly onSelectSlide: (slideNum: number) => void;
  readonly onClose: () => void;
}

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

export function ProfileThumbGrid({
  totalSlides,
  currentSlide,
  onSelectSlide,
  onClose,
}: ProfileThumbGridProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All Company Profile Slides"
      className="fixed inset-0 z-50 flex flex-col bg-void/95 backdrop-blur-xl"
    >
      <div className="bh-container flex items-center justify-between border-b border-border-subtle py-4">
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl">
            All Slides ({totalSlides})
          </h2>
          <p className="text-xs text-ink-muted">
            Click any page to jump directly to that slide
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close slide grid"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-surface text-ink-primary transition-colors hover:border-border-orange"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="bh-container flex-1 overflow-y-auto py-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: totalSlides }, (_, idx) => {
            const num = idx + 1;
            const active = num === currentSlide;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  onSelectSlide(num);
                  onClose();
                }}
                className={`group relative cursor-pointer overflow-hidden rounded-lg border text-left transition-all duration-150 ${
                  active
                    ? "border-hook-orange ring-2 ring-hook-orange/60 bh-glow-orange"
                    : "border-border-subtle hover:border-border-indigo"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/company-profile/thumbs/thumb-${pad3(num)}.webp`}
                  alt={`Slide ${num}`}
                  loading="lazy"
                  decoding="async"
                  width={320}
                  height={188}
                  className="aspect-[16/9.4] w-full bg-surface object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <span
                  className={`absolute bottom-1.5 right-1.5 rounded px-1.5 py-0.5 font-heading text-[10px] font-bold ${
                    active
                      ? "bg-hook-orange text-void"
                      : "bg-void/85 text-ink-primary"
                  }`}
                >
                  {num}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
