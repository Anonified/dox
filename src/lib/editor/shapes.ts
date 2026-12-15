import { Node, mergeAttributes } from "@tiptap/core";

export type ShapeKind =
  | "rectangle"
  | "rounded"
  | "ellipse"
  | "triangle"
  | "diamond"
  | "hexagon"
  | "star";

export const SHAPE_KINDS: Array<{
  value: ShapeKind;
  label: string;
}> = [
  { value: "rectangle", label: "Rectangle" },
  { value: "rounded", label: "Rounded rectangle" },
  { value: "ellipse", label: "Ellipse" },
  { value: "triangle", label: "Triangle" },
  { value: "diamond", label: "Diamond" },
  { value: "hexagon", label: "Hexagon" },
  { value: "star", label: "Star" },
];

export type ShapeGeometry = {
  kind: string;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

/** Builds the same SVG used in the editor and in exported files. */
export function shapeSvgMarkup(shape: ShapeGeometry): string {
  const width = Math.max(16, Number(shape.width) || 240);
  const height = Math.max(16, Number(shape.height) || 150);
  const stroke = Math.max(0, Number(shape.strokeWidth) || 0);
  const inset = stroke / 2;
  const x0 = inset;
  const y0 = inset;
  const x1 = width - inset;
  const y1 = height - inset;
  const cx = width / 2;
  const cy = height / 2;
  const rx = Math.max(1, (width - stroke) / 2);
  const ry = Math.max(1, (height - stroke) / 2);
  const attrs = `fill="${shape.fill}" stroke="${shape.stroke}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round"`;

  let body: string;
  switch (shape.kind) {
    case "ellipse":
      body = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs} />`;
      break;
    case "triangle":
      body = `<path d="M ${cx} ${y0} L ${x1} ${y1} L ${x0} ${y1} Z" ${attrs} />`;
      break;
    case "diamond":
      body = `<path d="M ${cx} ${y0} L ${x1} ${cy} L ${cx} ${y1} L ${x0} ${cy} Z" ${attrs} />`;
      break;
    case "hexagon":
      body = `<path d="M ${width * 0.25} ${y0} L ${width * 0.75} ${y0} L ${x1} ${cy} L ${width * 0.75} ${y1} L ${width * 0.25} ${y1} L ${x0} ${cy} Z" ${attrs} />`;
      break;
    case "star": {
      const points: string[] = [];
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const factor = index % 2 === 0 ? 1 : 0.42;
        points.push(
          `${cx + Math.cos(angle) * rx * factor},${cy + Math.sin(angle) * ry * factor}`,
        );
      }
      body = `<polygon points="${points.join(" ")}" ${attrs} />`;
      break;
    }
    case "rounded": {
      const radius = Math.min(width, height) * 0.16;
      body = `<rect x="${x0}" y="${y0}" width="${Math.max(1, width - stroke)}" height="${Math.max(1, height - stroke)}" rx="${radius}" ${attrs} />`;
      break;
    }
    default:
      body = `<rect x="${x0}" y="${y0}" width="${Math.max(1, width - stroke)}" height="${Math.max(1, height - stroke)}" ${attrs} />`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

export function shapeDataUri(shape: ShapeGeometry): string {
  return `data:image/svg+xml,${encodeURIComponent(shapeSvgMarkup(shape))}`;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    shape: {
      insertShape: (attrs?: Record<string, unknown>) => ReturnType;
    };
  }
}

const ALIGNMENTS = ["left", "center", "right"] as const;

export const ShapeNode = Node.create({
  name: "shape",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  isolating: true,

  addAttributes() {
    return {
      kind: {
        default: "rectangle",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-shape") || "rectangle",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape": (attributes.kind as string) || "rectangle",
        }),
      },
      width: {
        default: 240,
        parseHTML: (element: HTMLElement) =>
          Number(element.getAttribute("data-shape-width") ?? 240) || 240,
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-width": String(attributes.width ?? 240),
        }),
      },
      height: {
        default: 150,
        parseHTML: (element: HTMLElement) =>
          Number(element.getAttribute("data-shape-height") ?? 150) || 150,
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-height": String(attributes.height ?? 150),
        }),
      },
      fill: {
        default: "#fbe7dd",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-shape-fill") || "#fbe7dd",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-fill": (attributes.fill as string) || "#fbe7dd",
        }),
      },
      stroke: {
        default: "#c24f22",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-shape-stroke") || "#c24f22",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-stroke": (attributes.stroke as string) || "#c24f22",
        }),
      },
      strokeWidth: {
        default: 2,
        parseHTML: (element: HTMLElement) =>
          Number(element.getAttribute("data-shape-stroke-width") ?? 2),
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-stroke-width": String(attributes.strokeWidth ?? 2),
        }),
      },
      rotation: {
        default: 0,
        parseHTML: (element: HTMLElement) =>
          Number(element.getAttribute("data-shape-rotation") ?? 0) || 0,
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-rotation": String(attributes.rotation ?? 0),
        }),
      },
      align: {
        default: "center",
        parseHTML: (element: HTMLElement) => {
          const value = element.getAttribute("data-shape-align");
          return value && ALIGNMENTS.includes(value as (typeof ALIGNMENTS)[number])
            ? value
            : "center";
        },
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-shape-align": (attributes.align as string) || "center",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-shape]" }];
  },

  renderHTML({ node }) {
    const attrs = node.attrs as {
      kind: string;
      width: number;
      height: number;
      fill: string;
      stroke: string;
      strokeWidth: number;
      rotation: number;
      align: string;
    };
    const justify =
      attrs.align === "left"
        ? "flex-start"
        : attrs.align === "right"
          ? "flex-end"
          : "center";
    const image = shapeDataUri({
      kind: attrs.kind,
      width: attrs.width,
      height: attrs.height,
      fill: attrs.fill,
      stroke: attrs.stroke,
      strokeWidth: attrs.strokeWidth,
    });
    return [
      "div",
      mergeAttributes(
        { "data-shape": attrs.kind },
        {
          "data-shape-width": String(attrs.width),
          "data-shape-height": String(attrs.height),
          "data-shape-fill": attrs.fill,
          "data-shape-stroke": attrs.stroke,
          "data-shape-stroke-width": String(attrs.strokeWidth),
          "data-shape-rotation": String(attrs.rotation),
          "data-shape-align": attrs.align,
          style: `display:flex;justify-content:${justify};margin:1.1em 0;`,
        },
      ),
      [
        "div",
        {
          "data-shape-body": "true",
          style: `width:${attrs.width}px;height:${attrs.height}px;transform:rotate(${attrs.rotation}deg);background-image:url("${image}");background-size:100% 100%;background-repeat:no-repeat;`,
        },
      ],
    ];
  },

  addCommands() {
    return {
      insertShape:
        (attrs = {}) =>
        ({ chain }) =>
          chain().insertContent({ type: this.name, attrs }).run(),
    };
  },
});
