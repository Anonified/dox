"use client";

import * as React from "react";
import { Copy, ExternalLink, Globe } from "lucide-react";
import { toast } from "sonner";

type HoverState = {
  href: string;
  host: string;
  path: string;
  top: number;
  left: number;
  above: boolean;
};

function describeHref(href: string) {
  try {
    const url = new URL(href, window.location.origin);
    if (url.protocol === "mailto:" || url.protocol === "tel:") {
      return { host: href, path: "" };
    }
    const host = url.hostname.replace(/^www\./, "");
    const rest = `${url.pathname}${url.search}${url.hash}`;
    return { host, path: rest === "/" ? "" : rest };
  } catch {
    return { host: href, path: "" };
  }
}

/**
 * A small card that appears when the pointer rests on a link in the document,
 * giving people a clear "Visit link" affordance without losing their cursor.
 */
export function LinkHoverCard({
  rootRef,
}: {
  rootRef: React.RefObject<HTMLElement | null>;
}) {
  const [hover, setHover] = React.useState<HoverState | null>(null);
  const hideTimer = React.useRef<number | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  const cancelHide = React.useCallback(() => {
    if (hideTimer.current) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  const scheduleHide = React.useCallback(() => {
    cancelHide();
    hideTimer.current = window.setTimeout(() => setHover(null), 160);
  }, [cancelHide]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const showFor = (anchor: HTMLAnchorElement) => {
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) {
        scheduleHide();
        return;
      }
      const { host, path } = describeHref(href);
      const anchorRect = anchor.getBoundingClientRect();
      const rootRect = root.getBoundingClientRect();
      const above = anchorRect.top - rootRect.top > 72;
      const width = 250;
      const left = Math.min(
        Math.max(anchorRect.left - rootRect.left, 4),
        Math.max(4, rootRect.width - width - 4),
      );
      cancelHide();
      setHover({
        href,
        host,
        path,
        left,
        top: above
          ? anchorRect.top - rootRect.top - 8
          : anchorRect.bottom - rootRect.top + 8,
        above,
      });
    };

    const onOver = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) {
        cancelHide();
        return;
      }
      const anchor = target.closest("a") as HTMLAnchorElement | null;
      if (anchor && root.contains(anchor)) {
        showFor(anchor);
      } else {
        scheduleHide();
      }
    };

    const onOut = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      const related = (event as PointerEvent).relatedTarget as Node | null;
      if (related && cardRef.current?.contains(related)) return;
      if (target.closest("a")) scheduleHide();
    };

    const onClick = (event: MouseEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a") as HTMLAnchorElement | null;
      if (!anchor || !root.contains(anchor)) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      event.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    };

    root.addEventListener("pointerover", onOver);
    root.addEventListener("pointerout", onOut);
    root.addEventListener("click", onClick);

    return () => {
      cancelHide();
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerout", onOut);
      root.removeEventListener("click", onClick);
    };
  }, [rootRef, cancelHide, scheduleHide]);

  React.useEffect(() => {
    if (!hover) return;
    const hide = () => setHover(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [hover]);

  if (!hover) return null;

  return (
    <div
      ref={cardRef}
      onPointerEnter={cancelHide}
      onPointerLeave={scheduleHide}
      className="dox-link-card no-print absolute z-30 flex items-center gap-2.5 rounded-xl border border-line bg-surface/95 py-2 pl-2.5 pr-1.5 shadow-lift backdrop-blur"
      style={{
        left: hover.left,
        top: hover.top,
        transform: hover.above ? "translateY(-100%)" : undefined,
      }}
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
        <Globe className="size-3.5" />
      </span>
      <span className="min-w-0">
        <span className="block max-w-[140px] truncate text-[11.5px] font-medium text-ink">
          {hover.host}
        </span>
        {hover.path && (
          <span className="block max-w-[140px] truncate text-[10px] text-muted">
            {hover.path}
          </span>
        )}
      </span>
      <button
        type="button"
        title="Copy link"
        aria-label="Copy link"
        onClick={() => {
          navigator.clipboard?.writeText(hover.href);
          toast.success("Link copied.");
        }}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/[0.055] hover:text-ink"
      >
        <Copy className="size-3.5" />
      </button>
      <a
        href={hover.href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-cta)] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[var(--accent-cta-hover)]"
      >
        Visit link <ExternalLink className="size-3" />
      </a>
    </div>
  );
}
