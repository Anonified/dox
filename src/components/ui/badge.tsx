import * as React from "react";
import { cn, initials } from "@/lib/utils";

export function Badge({
  className,
  tone = "neutral",
  children,
}: {
  className?: string;
  tone?: "neutral" | "accent" | "sage" | "outline";
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-ink/[0.055] text-ink-soft",
    accent: "bg-accent-soft text-accent",
    sage: "bg-sage-soft text-sage",
    outline: "border border-line text-ink-soft bg-transparent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Avatar({
  name,
  color = "#EF5B2A",
  size = "md",
  className,
}: {
  name: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    xs: "size-6 text-[9px]",
    sm: "size-8 text-[11px]",
    md: "size-9 text-xs",
    lg: "size-11 text-sm",
  };
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-surface",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: color }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-line bg-surface-2 px-1.5 font-sans text-[10px] font-medium text-muted">
      {children}
    </kbd>
  );
}
