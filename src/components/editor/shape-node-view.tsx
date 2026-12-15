"use client";

import * as React from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { RotateCw } from "lucide-react";
import { shapeDataUri } from "@/lib/editor/shapes";

type ShapeAttrs = {
  kind: string;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  rotation: number;
  align: string;
};

export function ShapeNodeView({
  node,
  updateAttributes,
  selected,
  editor,
  getPos,
}: NodeViewProps) {
  const attrs = node.attrs as ShapeAttrs;
  const [live, setLive] = React.useState<{
    width: number;
    height: number;
    rotation: number;
  } | null>(null);
  const shellRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!selected) setLive(null);
  }, [selected]);

  const width = live?.width ?? (Number(attrs.width) || 240);
  const height = live?.height ?? (Number(attrs.height) || 150);
  const rotation = live?.rotation ?? (Number(attrs.rotation) || 0);

  const image = shapeDataUri({
    kind: attrs.kind,
    width,
    height,
    fill: attrs.fill,
    stroke: attrs.stroke,
    strokeWidth: Number(attrs.strokeWidth) || 0,
  });

  function selectNode() {
    if (typeof getPos !== "function") return;
    try {
      editor.commands.setNodeSelection(getPos());
    } catch {
      /* ignore stale positions */
    }
  }

  function startResize(event: React.PointerEvent<HTMLSpanElement>) {
    event.preventDefault();
    event.stopPropagation();
    selectNode();
    const startX = event.clientX;
    const startY = event.clientY;
    const base = { width, height };
    const radians = (rotation * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    let latest = base;

    function onMove(moveEvent: PointerEvent) {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      latest = {
        width: Math.max(48, Math.round(base.width + localX)),
        height: Math.max(36, Math.round(base.height + localY)),
      };
      setLive({ ...latest, rotation });
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (latest.width !== base.width || latest.height !== base.height) {
        updateAttributes({ width: latest.width, height: latest.height });
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function startRotate(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    selectNode();
    const shell = shellRef.current;
    if (!shell) return;
    const rect = shell.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const startAngle =
      (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) /
        Math.PI +
      90;
    let latest = rotation;

    function onMove(moveEvent: PointerEvent) {
      const angle =
        (Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) *
          180) /
          Math.PI +
        90 -
        startAngle +
        rotation;
      latest = Math.round(angle);
      setLive({ width, height, rotation: latest });
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      updateAttributes({ rotation: ((latest % 360) + 360) % 360 });
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  const justify =
    attrs.align === "left"
      ? "flex-start"
      : attrs.align === "right"
        ? "flex-end"
        : "center";

  return (
    <NodeViewWrapper
      className="dox-shape-node"
      style={{ display: "flex", justifyContent: justify, margin: "1.1em 0" }}
      contentEditable={false}
    >
      <div
        ref={shellRef}
        className="group/shape relative select-none"
        onPointerDown={(event) => {
          event.stopPropagation();
          selectNode();
        }}
        style={{
          width,
          height,
          transform: `rotate(${rotation}deg)`,
          transition: live ? "none" : "transform 140ms ease",
          backgroundImage: `url("${image}")`,
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
          outline: selected
            ? "2px solid color-mix(in srgb, var(--accent) 70%, transparent)"
            : undefined,
          outlineOffset: 5,
          touchAction: "none",
          cursor: "grab",
        }}
      >
        {selected && (
          <>
            <span
              role="presentation"
              onPointerDown={startResize}
              className="absolute -bottom-1.5 -right-1.5 z-10 size-3 touch-none rounded-[2px] border-[1.5px] border-accent bg-surface shadow-sm"
              style={{ cursor: "nwse-resize" }}
            />
            <button
              type="button"
              title="Drag to rotate shape"
              aria-label="Drag to rotate shape"
              onPointerDown={startRotate}
              className="absolute -top-9 left-1/2 z-10 flex size-[22px] -translate-x-1/2 touch-none items-center justify-center rounded-full border-[1.5px] border-accent bg-surface text-accent shadow-sm"
              style={{ cursor: "grab" }}
            >
              <RotateCw size={12} />
            </button>
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
}
