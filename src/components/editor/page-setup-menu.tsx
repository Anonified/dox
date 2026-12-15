"use client";

import * as React from "react";
import { ChevronDown, FileSliders } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PAGE_SETUP,
  MARGIN_PRESETS,
  inchesToMargin,
  marginInInches,
  type PageSetup,
} from "@/lib/editor/page-setup";

export function PageSetupMenu({
  setup,
  onChange,
  children,
  variant = "icon",
}: {
  setup: PageSetup;
  onChange: (setup: PageSetup) => void;
  children?: React.ReactNode;
  variant?: "icon" | "toolbar";
}) {
  function patch(patchValue: Partial<PageSetup>) {
    onChange({ ...setup, ...patchValue });
  }

  const trigger =
    children ??
    (variant === "toolbar" ? (
      <button
        type="button"
        title="Page setup"
        className="flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
      >
        <FileSliders className="size-3.5" />
        <span className="hidden xl:inline">Page setup</span>
        <ChevronDown className="size-2.5 text-muted" />
      </button>
    ) : (
      <button
        type="button"
        aria-label="Page setup"
        title="Page setup"
        className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <FileSliders className="size-4" />
      </button>
    ));

  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" className="w-[304px] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Page margins
          </span>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_PAGE_SETUP })}
            className="text-[10px] text-muted underline-offset-2 hover:text-ink hover:underline"
          >
            Reset
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {MARGIN_PRESETS.map((preset) => {
            const active =
              setup.marginTop === preset.top &&
              setup.marginBottom === preset.bottom &&
              setup.marginLeft === preset.left &&
              setup.marginRight === preset.right;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  patch({
                    marginTop: preset.top,
                    marginBottom: preset.bottom,
                    marginLeft: preset.left,
                    marginRight: preset.right,
                  })
                }
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-md border px-1 py-1.5 text-[9.5px] transition-colors",
                  active
                    ? "border-accent/40 bg-accent/10 text-ink"
                    : "border-line text-ink-soft hover:border-ink/20 hover:bg-ink/[0.04]",
                )}
              >
                <span className="font-medium">{preset.label}</span>
                <span className="text-[8.5px] text-muted">{preset.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {(
            [
              ["Top", "marginTop"],
              ["Bottom", "marginBottom"],
              ["Left", "marginLeft"],
              ["Right", "marginRight"],
            ] as const
          ).map(([label, key]) => (
            <label key={key} className="flex items-center gap-1.5 text-[10px] text-muted">
              <span className="w-9">{label}</span>
              <span className="relative flex-1">
                <Input
                  type="number"
                  min={0.1}
                  max={3}
                  step={0.05}
                  value={marginInInches(setup[key])}
                  onChange={(event) => {
                    const next = Number.parseFloat(event.target.value);
                    if (Number.isFinite(next)) {
                      patch({ [key]: inchesToMargin(next) });
                    }
                  }}
                  className="h-7 pr-4 text-[10px]"
                />
                <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[8.5px] text-muted">
                  in
                </span>
              </span>
            </label>
          ))}
        </div>

        <div className="my-3 h-px bg-line" />

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-[11px] text-ink-soft">
            <input
              type="checkbox"
              checked={setup.showHeader}
              onChange={(event) => patch({ showHeader: event.target.checked })}
              className="size-3.5 accent-[var(--accent-cta)]"
            />
            Header
          </label>
          {setup.showHeader && (
            <Input
              value={setup.header}
              placeholder="Header text"
              onChange={(event) => patch({ header: event.target.value })}
              className="h-7 text-[10px]"
            />
          )}
          <label className="flex items-center gap-2 text-[11px] text-ink-soft">
            <input
              type="checkbox"
              checked={setup.showFooter}
              onChange={(event) => patch({ showFooter: event.target.checked })}
              className="size-3.5 accent-[var(--accent-cta)]"
            />
            Footer
          </label>
          {setup.showFooter && (
            <Input
              value={setup.footer}
              placeholder="Footer text"
              onChange={(event) => patch({ footer: event.target.value })}
              className="h-7 text-[10px]"
            />
          )}
          <label className="flex items-center gap-2 text-[11px] text-ink-soft">
            <input
              type="checkbox"
              checked={setup.pageNumbers}
              onChange={(event) => patch({ pageNumbers: event.target.checked })}
              className="size-3.5 accent-[var(--accent-cta)]"
            />
            Page numbers
          </label>
        </div>
      </PopoverContent>
    </Popover>
  );
}
