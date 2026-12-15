"use client";

import { useEffect, useMemo, useState } from "react";
import { Command, CornerDownLeft, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
  run: () => void;
};

export function CommandPalette({
  open,
  onOpenChange,
  actions,
  placeholder = "Search commands…",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: PaletteAction[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return actions;
    return actions.filter((action) =>
      `${action.label} ${action.keywords ?? ""}`.toLowerCase().includes(normalized),
    );
  }, [actions, query]);

  function execute(action: PaletteAction) {
    onOpenChange(false);
    window.setTimeout(() => action.run(), 60);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="max-w-xl gap-0 overflow-hidden p-0"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setIndex((value) => Math.min(value + 1, filtered.length - 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setIndex((value) => Math.max(value - 1, 0));
          } else if (event.key === "Enter" && filtered[index]) {
            event.preventDefault();
            execute(filtered[index]);
          }
        }}
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Search className="size-4 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            className="flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
          />
          <Kbd>esc</Kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Command className="mb-2 size-5 text-muted" />
              <p className="text-[12px] text-muted">No commands match “{query}”.</p>
            </div>
          ) : (
            filtered.map((action, itemIndex) => (
              <button
                key={action.id}
                type="button"
                onMouseEnter={() => setIndex(itemIndex)}
                onClick={() => execute(action)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors",
                  itemIndex === index
                    ? "bg-ink/[0.06] text-ink"
                    : "text-ink-soft hover:bg-ink/[0.03]",
                )}
              >
                <action.icon className="size-4 text-muted" />
                <span className="flex-1 truncate">{action.label}</span>
                {action.hint && (
                  <span className="text-[9.5px] text-muted">{action.hint}</span>
                )}
                {itemIndex === index && (
                  <CornerDownLeft className="size-3 text-muted" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-4 py-2 text-[9.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd> select
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
