"use client";

import * as React from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Move, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

type HandleDirection = "nw" | "ne" | "sw" | "se" | "w" | "e";

const HANDLES: Array<{
  direction: HandleDirection;
  style: React.CSSProperties;
}> = [
  {
    direction: "nw",
    style: { left: -5, top: -5, cursor: "nwse-resize" },
  },
  {
    direction: "ne",
    style: { right: -5, top: -5, cursor: "nesw-resize" },
  },
  {
    direction: "sw",
    style: { left: -5, bottom: -5, cursor: "nesw-resize" },
  },
  {
    direction: "se",
    style: { right: -5, bottom: -5, cursor: "nwse-resize" },
  },
  {
    direction: "w",
    style: { left: -5, top: "calc(50% - 5px)", cursor: "ew-resize" },
  },
  {
    direction: "e",
    style: { right: -5, top: "calc(50% - 5px)", cursor: "ew-resize" },
  },
];

function borderFor(border: string | undefined): React.CSSProperties {
  switch (border) {
    case "thin":
      return { border: "1px solid color-mix(in srgb, var(--ink) 22%, transparent)" };
    case "medium":
      return { border: "2px solid color-mix(in srgb, var(--ink) 28%, transparent)" };
    case "thick":
      return { border: "4px solid color-mix(in srgb, var(--ink) 34%, transparent)" };
    case "shadow":
      return {
        border: "1px solid var(--line)",
        boxShadow: "0 16px 36px -16px rgba(20, 18, 12, 0.55)",
      };
    default:
      return { border: "none" };
  }
}

export function ImageNodeView({
  node,
  updateAttributes,
  selected,
  editor,
  getPos,
}: NodeViewProps) {
  const attrs = node.attrs as {
    src: string;
    alt?: string | null;
    title?: string | null;
    width?: string | null;
    align?: string;
    rotation?: number;
    border?: string;
    wrap?: string;
    offsetX?: number | null;
    offsetY?: number | null;
  };

  const shellRef = React.useRef<HTMLDivElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const [liveWidth, setLiveWidth] = React.useState<number | null>(null);
  const [liveRotation, setLiveRotation] = React.useState<number | null>(null);
  const [liveOffset, setLiveOffset] = React.useState<{
    x: number;
    y: number;
  } | null>(null);
  const [dragging, setDragging] = React.useState(false);

  React.useEffect(() => {
    if (!selected) {
      setLiveWidth(null);
      setLiveRotation(null);
      setLiveOffset(null);
      setDragging(false);
    }
  }, [selected]);

  const wrap = attrs.wrap ?? "inline";
  const isAbsolute = wrap === "behind" || wrap === "front";
  const isFloat = wrap === "left" || wrap === "right";
  const rotation = liveRotation ?? Number(attrs.rotation ?? 0);
  const offset = liveOffset ?? {
    x: Number(attrs.offsetX ?? 0),
    y: Number(attrs.offsetY ?? 0),
  };
  const widthStyle = liveWidth != null ? `${liveWidth}px` : attrs.width || null;

  function selectThisNode() {
    if (typeof getPos !== "function") return;
    try {
      editor.commands.setNodeSelection(getPos());
    } catch {
      /* ignore stale positions */
    }
  }

  function startResize(
    event: React.PointerEvent<HTMLSpanElement>,
    direction: HandleDirection,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const image = imgRef.current;
    const shell = shellRef.current;
    if (!image || !shell) return;

    const rect = shell.getBoundingClientRect();
    const maxWidth =
      editor.view.dom.clientWidth || rect.width;
    const startWidth = shell.offsetWidth || rect.width;
    const startX = event.clientX;
    const startY = event.clientY;
    const radians = (rotation * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const sign = direction === "w" || direction === "nw" || direction === "sw" ? -1 : 1;
    let latest = startWidth;
    setDragging(true);

    function onMove(moveEvent: PointerEvent) {
      // Map the pointer movement onto the image's own (rotated) x axis.
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const localDx = dx * cos + dy * sin;
      const next = Math.min(
        Math.max(startWidth + localDx * sign, 56),
        Math.max(maxWidth, 56),
      );
      latest = next;
      setLiveWidth(next);
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDragging(false);
      if (Math.abs(latest - startWidth) > 1) {
        updateAttributes({ width: `${Math.round(latest)}px` });
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function startRotate(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const image = imgRef.current;
    if (!image) return;

    const rect = image.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const startAngle =
      (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) /
        Math.PI +
      90;
    const startRotation = Number(attrs.rotation ?? 0);
    let latest = startRotation;
    setDragging(true);

    function onMove(moveEvent: PointerEvent) {
      const angle =
        (Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) *
          180) /
          Math.PI +
        90 -
        startAngle +
        startRotation;
      latest = Math.round(angle);
      setLiveRotation(latest);
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDragging(false);
      updateAttributes({ rotation: ((latest % 360) + 360) % 360 });
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function startMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!isAbsolute) return;
    event.preventDefault();
    event.stopPropagation();
    selectThisNode();

    const startX = event.clientX;
    const startY = event.clientY;
    const base = {
      x: Number(attrs.offsetX ?? 0),
      y: Number(attrs.offsetY ?? 0),
    };
    let latest = base;
    let moved = false;
    setDragging(true);

    function onMove(moveEvent: PointerEvent) {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      latest = { x: base.x + dx, y: base.y + dy };
      setLiveOffset(latest);
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDragging(false);
      if (moved) {
        updateAttributes({
          offsetX: Math.round(latest.x),
          offsetY: Math.round(latest.y),
        });
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  /**
   * The grip handle lets people drag any image freely. Images that still sit in
   * the text flow are lifted in front of the text on the first real movement so
   * the drag does not reflow the paragraph under the pointer.
   */
  function startDrag(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    const shell = shellRef.current;
    if (!shell) return;
    const startRect = shell.getBoundingClientRect();
    const parentRect = shell.parentElement?.getBoundingClientRect();
    const contentRect = editor.view.dom.getBoundingClientRect();
    const base = isAbsolute
      ? { x: Number(attrs.offsetX ?? 0), y: Number(attrs.offsetY ?? 0) }
      : {
          x: Math.round(startRect.left - contentRect.left),
          y: Math.round(startRect.top - (parentRect?.top ?? startRect.top)),
        };

    const startX = event.clientX;
    const startY = event.clientY;
    let latest = base;
    let moved = false;
    let lifted = isAbsolute;
    setDragging(true);

    function onMove(moveEvent: PointerEvent) {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 3) {
        moved = true;
        if (!lifted) {
          lifted = true;
          updateAttributes({ wrap: "front", offsetX: base.x, offsetY: base.y });
        }
      }
      if (!moved) return;
      latest = { x: base.x + dx, y: base.y + dy };
      setLiveOffset(latest);
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDragging(false);
      if (moved) {
        updateAttributes({
          offsetX: Math.round(latest.x),
          offsetY: Math.round(latest.y),
        });
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  const wrapperStyle: React.CSSProperties = isAbsolute
    ? {
        position: "relative",
        width: "100%",
        height: 0,
        margin: 0,
        padding: 0,
      }
    : isFloat
      ? {
          float: wrap,
          width: widthStyle ?? "48%",
          maxWidth: "100%",
          margin:
            wrap === "left"
              ? "0.35em 1.5em 0.9em 0"
              : "0.35em 0 0.9em 1.5em",
          shapeOutside: "margin-box",
        }
      : {
          display: "flex",
          width: "100%",
          justifyContent:
            attrs.align === "left"
              ? "flex-start"
              : attrs.align === "right"
                ? "flex-end"
                : "center",
        };

  const shellStyle: React.CSSProperties = {
    position: isAbsolute ? "absolute" : "relative",
    width: isAbsolute
      ? widthStyle ?? "48%"
      : isFloat
        ? "100%"
        : widthStyle ?? undefined,
    left: isAbsolute ? offset.x : undefined,
    top: isAbsolute ? offset.y : undefined,
    maxWidth: "100%",
    lineHeight: 0,
    outline: selected
      ? "2px solid color-mix(in srgb, var(--accent) 70%, transparent)"
      : undefined,
    outlineOffset: 4,
    borderRadius: "0.75rem",
    touchAction: "none",
    cursor: isAbsolute ? (dragging ? "grabbing" : "grab") : undefined,
    transform: `rotate(${rotation}deg)`,
    transition: dragging ? "none" : "transform 140ms ease",
    zIndex: wrap === "behind" ? -1 : wrap === "front" ? 3 : undefined,
  };

  return (
    <NodeViewWrapper
      className="dox-image-node"
      style={wrapperStyle}
      data-wrap={wrap}
      contentEditable={false}
    >
      <div
        ref={shellRef}
        className="group/image relative select-none"
        style={shellStyle}
        onPointerDown={startMove}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={attrs.src}
          alt={attrs.alt ?? ""}
          title={attrs.title ?? undefined}
          draggable={false}
          style={{
            display: "block",
            position: "relative",
            width: widthStyle || isFloat || isAbsolute ? "100%" : "auto",
            maxWidth: "100%",
            height: "auto",
            margin: 0,
            borderRadius: "0.75rem",
            ...borderFor(attrs.border),
          }}
        />

        {selected && (
          <>
            {HANDLES.map((handle) => (
              <span
                key={handle.direction}
                role="presentation"
                onPointerDown={(event) => startResize(event, handle.direction)}
                style={{
                  position: "absolute",
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  background: "var(--surface)",
                  border: "1.5px solid var(--accent)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.28)",
                  zIndex: 6,
                  touchAction: "none",
                  ...handle.style,
                }}
              />
            ))}

            <button
              type="button"
              title="Drag to rotate"
              aria-label="Drag to rotate image"
              onPointerDown={startRotate}
              style={{
                position: "absolute",
                left: "50%",
                top: -32,
                transform: "translateX(-50%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 22,
                height: 22,
                borderRadius: 999,
                background: "var(--surface)",
                border: "1.5px solid var(--accent)",
                color: "var(--accent)",
                boxShadow: "0 2px 6px rgba(0,0,0,0.22)",
                cursor: "grab",
                zIndex: 7,
                touchAction: "none",
              }}
            >
              <RotateCw size={12} />
            </button>
          </>
        )}

        <button
          type="button"
          title={
            isAbsolute
              ? "Drag to move image"
              : "Drag to move image freely (in front of text)"
          }
          aria-label="Drag to move image"
          onPointerDown={startDrag}
          className={cn(
            "absolute -left-8 -top-8 z-10 flex size-[22px] touch-none items-center justify-center rounded-full border border-line bg-surface text-ink-soft shadow-sm transition-[opacity,color,border-color] duration-200 hover:border-accent/50 hover:text-accent group-hover/image:pointer-events-auto group-hover/image:opacity-100",
            selected
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
        >
          <Move size={12} />
        </button>
      </div>
    </NodeViewWrapper>
  );
}
