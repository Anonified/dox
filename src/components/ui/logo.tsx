import Link from "next/link";
import { cn } from "@/lib/utils";

export function DoxMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-ink text-paper shadow-[0_2px_8px_-2px_rgba(0,0,0,0.35)]",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
        <path
          d="M6 4.5h4.6c4.3 0 7 2.6 7 7.5s-2.7 7.5-7 7.5H6v-15Zm3.2 3.1v8.8h1.5c2.6 0 4.2-1.5 4.2-4.4s-1.6-4.4-4.2-4.4H9.2Z"
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
        />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-accent ring-2 ring-paper" />
    </span>
  );
}

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="Dox home"
    >
      <DoxMark />
      {!compact && (
        <span className="font-display text-[26px] leading-none tracking-tight text-ink">
          Dox<span className="text-accent">.</span>
        </span>
      )}
    </Link>
  );
}
