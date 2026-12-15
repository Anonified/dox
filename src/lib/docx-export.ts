import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { parse, type HTMLElement, type Node } from "node-html-parser";
import { imageSize } from "image-size";
import { contentJsonToHtml } from "./ai/editor-html";
import type { PageSetup } from "./editor/page-setup";
import { DEFAULT_PAGE_SETUP } from "./editor/page-setup";
import { shapeSvgMarkup } from "./editor/shapes";

type RunStyle = {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  color?: string;
  font?: string;
  /** Word stores font sizes in half-points. */
  size?: number;
  shading?: string;
  allCaps?: boolean;
};

type BlockOptions = {
  pageBreakBefore?: boolean;
};

type ImageAsset = {
  data: Buffer;
  type: "jpg" | "png" | "gif" | "bmp" | "svg";
  width: number;
  height: number;
};

const FONT_VARIABLES: Record<string, string> = {
  "--font-source-serif": "Georgia",
  "--font-inter": "Arial",
  "--font-lora": "Georgia",
  "--font-playfair": "Georgia",
  "--font-merriweather": "Georgia",
  "--font-eb-garamond": "Garamond",
  "--font-libre-baskerville": "Baskerville",
  "--font-crimson-pro": "Georgia",
  "--font-fraunces": "Georgia",
  "--font-dm-sans": "Arial",
  "--font-manrope": "Arial",
  "--font-jakarta": "Arial",
  "--font-jetbrains": "Courier New",
  "--font-plex-mono": "Courier New",
};

const HEADINGS: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  H1: HeadingLevel.HEADING_1,
  H2: HeadingLevel.HEADING_2,
  H3: HeadingLevel.HEADING_3,
  H4: HeadingLevel.HEADING_4,
  H5: HeadingLevel.HEADING_5,
  H6: HeadingLevel.HEADING_6,
};

const HEADING_SIZES: Record<string, number> = {
  H1: 56,
  H2: 40,
  H3: 32,
  H4: 28,
  H5: 26,
  H6: 24,
};

function styleOf(element: HTMLElement): Record<string, string> {
  const raw = element.getAttribute("style") ?? "";
  const result: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const index = part.indexOf(":");
    if (index < 0) continue;
    const key = part.slice(0, index).trim().toLowerCase();
    const value = part.slice(index + 1).trim();
    if (key && value) result[key] = value;
  }
  return result;
}

function normaliseHex(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const match = value.match(/#([0-9a-f]{3,8})/i);
  if (!match) {
    const rgb = value.match(/rgba?\(([^)]+)\)/i);
    if (!rgb) return undefined;
    const [r, g, b] = rgb[1].split(",").map((part) => Number(part.trim()));
    if (![r, g, b].every((part) => Number.isFinite(part))) return undefined;
    return [r, g, b]
      .map((part) => Math.max(0, Math.min(255, part)).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  }
  const hex = match[1];
  if (hex.length === 3) return hex.split("").map((part) => `${part}${part}`).join("").toUpperCase();
  if (hex.length === 6) return hex.toUpperCase();
  if (hex.length === 8) return hex.slice(0, 6).toUpperCase();
  return undefined;
}

function pxValue(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.match(/(-?[\d.]+)\s*px/i);
  if (match) return Number(match[1]);
  const raw = Number.parseFloat(value);
  return Number.isFinite(raw) ? raw : null;
}

function halfPointsFromPx(px: number) {
  return Math.max(2, Math.round(px * 0.75 * 2));
}

function fontFromCss(value: string | undefined): string | undefined {
  if (!value) return undefined;
  for (const [variable, family] of Object.entries(FONT_VARIABLES)) {
    if (value.includes(variable)) return family;
  }
  const first = value
    .split(",")
    .map((part) => part.trim().replace(/^['"]|['"]$/g, ""))
    .find((part) => part && !part.startsWith("var(") && part !== "serif" && part !== "sans-serif" && part !== "monospace" && part !== "system-ui");
  return first || undefined;
}

function applyCss(style: RunStyle, element: HTMLElement): RunStyle {
  const css = styleOf(element);
  const next: RunStyle = { ...style };
  const color = normaliseHex(css.color);
  if (color) next.color = color;
  const background = normaliseHex(css["background-color"]);
  if (background) next.shading = background;
  const font = fontFromCss(css["font-family"]);
  if (font) next.font = font;
  const size = pxValue(css["font-size"]);
  if (size) next.size = halfPointsFromPx(size);
  const weight = Number.parseInt(css["font-weight"] ?? "", 10);
  if (Number.isFinite(weight) && weight >= 600 && element.tagName?.toUpperCase() !== "TH") {
    next.bold = true;
  }
  if (css["font-style"] === "italic") next.italics = true;
  if (css["text-decoration"]?.includes("underline")) next.underline = true;
  if (css["text-decoration"]?.includes("line-through")) next.strike = true;
  return next;
}

function makeRun(text: string, style: RunStyle): TextRun {
  return new TextRun({
    text,
    bold: style.bold,
    italics: style.italics,
    underline: style.underline ? {} : undefined,
    strike: style.strike,
    font: style.code ? "Courier New" : style.font,
    size: style.size,
    color: style.color,
    shading: style.shading ? { fill: style.shading } : undefined,
    allCaps: style.allCaps,
  });
}

type InlineChild = TextRun | ExternalHyperlink;

function inlineRuns(
  node: Node,
  style: RunStyle = {},
  skipNestedLists = false,
): InlineChild[] {
  const runs: InlineChild[] = [];
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const text = child.textContent ?? "";
      if (!text) continue;
      runs.push(makeRun(text, style));
      continue;
    }
    if (child.nodeType !== 1) continue;
    const element = child as HTMLElement;
    const tag = element.tagName?.toUpperCase() ?? "";

    if (skipNestedLists && (tag === "UL" || tag === "OL")) continue;
    if (tag === "LABEL") continue;

    if (tag === "BR") {
      runs.push(new TextRun({ break: 1 }));
      continue;
    }
    if (tag === "IMG") continue;

    if (tag === "A") {
      const href = element.getAttribute("href") ?? "";
      const next: RunStyle = {
        ...applyCss(style, element),
        underline: true,
      };
      if (!next.color) next.color = "B23C0D";
      const children = inlineRuns(element, next, skipNestedLists);
      if (href && children.length > 0) {
        runs.push(
          new ExternalHyperlink({
            link: href,
            children: children as (TextRun | ExternalHyperlink)[],
          }),
        );
      } else {
        runs.push(...children);
      }
      continue;
    }

    let next: RunStyle = applyCss(style, element);
    if (tag === "STRONG" || tag === "B" || tag === "TH") next.bold = true;
    if (tag === "EM" || tag === "I") next.italics = true;
    if (tag === "U") next.underline = true;
    if (tag === "S" || tag === "DEL" || tag === "STRIKE") next.strike = true;
    if (tag === "CODE") {
      next.code = true;
      next.font = "Courier New";
    }
    if (tag === "MARK") {
      const background =
        normaliseHex(styleOf(element).background) ??
        normaliseHex(styleOf(element)["background-color"]) ??
        "FDE9A9";
      next.shading = background;
    }

    runs.push(...inlineRuns(element, next, skipNestedLists));
  }
  return runs;
}

function alignmentFor(
  element: HTMLElement,
  fallback: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT,
) {
  const raw = `${styleOf(element)["text-align"] ?? ""} ${element.getAttribute("data-align") ?? ""} ${element.getAttribute("align") ?? ""}`;
  if (/center/i.test(raw)) return AlignmentType.CENTER;
  if (/right/i.test(raw)) return AlignmentType.RIGHT;
  if (/justify/i.test(raw)) return AlignmentType.JUSTIFIED;
  return fallback;
}

function blockSpacing(element: HTMLElement, heading: boolean) {
  const css = styleOf(element);
  const lineHeight = Number.parseFloat(css["line-height"] ?? "");
  const line = Number.isFinite(lineHeight)
    ? Math.round(lineHeight * 240)
    : 240 * 1.78;
  return {
    line: Math.round(line),
    before: heading ? 240 : 0,
    after: heading ? 120 : 60,
  };
}

function indentFor(element: HTMLElement) {
  const css = styleOf(element);
  const raw =
    css["margin-left"] ??
    css["padding-left"] ??
    element.getAttribute("data-indent") ??
    "";
  if (!raw) return undefined;

  let px: number | null = null;
  const relative = raw.match(/(-?[\d.]+)\s*(em|rem)/i);
  if (relative) {
    px = Number(relative[1]) * 17.5;
  } else if (/^[\d.]+$/.test(raw)) {
    // A bare data-indent stores levels, and each level is 2em in the editor.
    px = Number(raw) * 35;
  } else {
    px = pxValue(raw);
  }
  if (px === null || !Number.isFinite(px) || px <= 0) return undefined;
  return { left: Math.round(px * 15) };
}

function listLevelIndent(depth: number) {
  return { left: 480 + depth * 420 };
}

function listItems(element: HTMLElement) {
  return element.childNodes.filter(
    (node) =>
      node.nodeType === 1 &&
      (node as HTMLElement).tagName?.toUpperCase() === "LI",
  ) as HTMLElement[];
}

function nestedLists(element: HTMLElement) {
  return element.childNodes.filter((node) => {
    if (node.nodeType !== 1) return false;
    const tag = (node as HTMLElement).tagName?.toUpperCase();
    return tag === "UL" || tag === "OL";
  }) as HTMLElement[];
}

function listToDocx(element: HTMLElement, depth = 0): Paragraph[] {
  const taskList =
    element.getAttribute("data-type") === "taskList" ||
    element.querySelector("li[data-type='taskItem']") !== null;
  const ordered = element.tagName?.toUpperCase() === "OL";
  const items = listItems(element);
  const paragraphs: Paragraph[] = [];

  items.forEach((item, index) => {
    const taskItem =
      item.getAttribute("data-type") === "taskItem" || taskList;
    const checked = item.hasAttribute("data-checked");
    const style: RunStyle = {
      bold: false,
      font: "Georgia",
      size: 26,
    };

    let runs: InlineChild[];
    if (taskItem) {
      const content = item.childNodes.find(
        (node) =>
          node.nodeType === 1 &&
          (node as HTMLElement).getAttribute("data-type") !== "taskItem" &&
          (node as HTMLElement).tagName?.toUpperCase() === "DIV",
      ) as HTMLElement | undefined;
      const contentRuns = content
        ? inlineRuns(content, { ...style, strike: checked }, true)
        : inlineRuns(item, { ...style, strike: checked }, true);
      runs = [
        new TextRun({
          text: checked ? "☒  " : "☐  ",
          font: "Segoe UI Symbol",
          size: 26,
          color: checked ? "827B6D" : "575349",
          strike: checked,
        }),
        ...contentRuns,
      ];
    } else if (ordered) {
      runs = [
        new TextRun({ text: `${index + 1}. `, bold: true, size: style.size }),
        ...inlineRuns(item, style, true),
      ];
    } else {
      runs = inlineRuns(item, style, true);
    }

    paragraphs.push(
      new Paragraph({
        children: runs,
        bullet: ordered || taskItem ? undefined : { level: Math.min(4, depth) },
        numbering: ordered
          ? { reference: "dox-ordered", level: Math.min(4, depth) }
          : undefined,
        indent: ordered || taskItem ? listLevelIndent(depth) : indentFor(item),
        spacing: { after: 60, line: 427 },
        alignment: alignmentFor(item),
      }),
    );

    for (const nested of nestedLists(item)) {
      paragraphs.push(...listToDocx(nested, depth + 1));
    }
    if (taskItem) {
      const content = item.childNodes.find(
        (node) =>
          node.nodeType === 1 &&
          (node as HTMLElement).tagName?.toUpperCase() === "DIV",
      ) as HTMLElement | undefined;
      if (content) {
        for (const nested of nestedLists(content)) {
          paragraphs.push(...listToDocx(nested, depth + 1));
        }
      }
    }
  });

  return paragraphs;
}

function tableToDocx(element: HTMLElement): Table {
  const rows = element.querySelectorAll("tr");
  const tableRows = rows.map((row) => {
    const cells = row.childNodes.filter(
      (node) => node.nodeType === 1,
    ) as HTMLElement[];
    return new TableRow({
      children: cells.map((cell) => {
        const header = cell.tagName?.toUpperCase() === "TH";
        const fill =
          normaliseHex(cell.getAttribute("data-bg") ?? "") ??
          normaliseHex(styleOf(cell)["background-color"] ?? "") ??
          (header ? "FAF7F0" : undefined);
        const paragraphs = cell.childNodes
          .filter(
            (node) =>
              node.nodeType === 1 &&
              (node as HTMLElement).tagName?.toUpperCase() === "P",
          )
          .map(
            (node) =>
              new Paragraph({
                children: inlineRuns(node as HTMLElement, {
                  bold: header,
                  font: "Georgia",
                  size: 25,
                }),
                spacing: { after: 0, line: 360 },
                alignment: alignmentFor(node as HTMLElement),
              }),
          );
        return new TableCell({
          shading: fill ? { fill } : undefined,
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children:
            paragraphs.length > 0
              ? paragraphs
              : [new Paragraph({ children: inlineRuns(cell), spacing: { after: 0 } })],
        });
      }),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows,
  });
}

async function fetchImage(src: string): Promise<ImageAsset | null> {
  try {
    let buffer: Buffer;
    if (src.startsWith("data:")) {
      const comma = src.indexOf(",");
      if (comma < 0) return null;
      const meta = src.slice(5, comma);
      const payload = src.slice(comma + 1);
      buffer = meta.includes(";base64")
        ? Buffer.from(payload, "base64")
        : Buffer.from(decodeURIComponent(payload), "utf8");
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      const response = await fetch(src, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) return null;
      buffer = Buffer.from(await response.arrayBuffer());
    }
    const size = imageSize(buffer);
    if (!size.width || !size.height) return null;
    const type = size.type === "jpeg" ? "jpg" : size.type;
    if (!["jpg", "png", "gif", "bmp"].includes(type ?? "")) return null;
    return {
      data: buffer,
      type: type as ImageAsset["type"],
      width: size.width,
      height: size.height,
    };
  } catch {
    return null;
  }
}

function imageWidthFor(element: HTMLElement, available = 740) {
  const css = styleOf(element);
  const raw =
    css.width ?? element.getAttribute("width") ?? element.getAttribute("data-width") ?? "";
  const percent = raw.match(/([\d.]+)%/);
  if (percent) return Math.max(48, Math.round((Number(percent[1]) / 100) * available));
  const px = pxValue(raw);
  return Math.max(48, Math.min(available, Math.round(px ?? 420)));
}

async function imageToDocx(element: HTMLElement): Promise<Paragraph[]> {
  const src = element.getAttribute("src") ?? "";
  if (!src) return [];
  const asset = await fetchImage(src);
  if (!asset) return [];
  const width = imageWidthFor(element);
  const height = Math.max(
    24,
    Math.round((asset.height / Math.max(1, asset.width)) * width),
  );
  return [
    new Paragraph({
      children: [
        new ImageRun({
          type: asset.type as "jpg" | "png" | "gif" | "bmp",
          data: asset.data,
          transformation: { width, height },
        }),
      ],
      alignment: alignmentFor(element, AlignmentType.CENTER),
      spacing: { before: 160, after: 160 },
    }),
  ];
}

function shapeToDocx(element: HTMLElement): Paragraph[] {
  const kind = element.getAttribute("data-shape") ?? "rectangle";
  const width = Number(element.getAttribute("data-shape-width") ?? 240) || 240;
  const height = Number(element.getAttribute("data-shape-height") ?? 150) || 150;
  const svg = shapeSvgMarkup({
    kind,
    width,
    height,
    fill: element.getAttribute("data-shape-fill") ?? "#fbe7dd",
    stroke: element.getAttribute("data-shape-stroke") ?? "#c24f22",
    strokeWidth: Number(element.getAttribute("data-shape-stroke-width") ?? 2),
  });
  const fallback = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  return [
    new Paragraph({
      children: [
        new ImageRun({
          type: "svg",
          data: Buffer.from(svg, "utf8"),
          fallback: {
            type: "png",
            data: fallback,
          },
          transformation: { width, height },
        }),
      ],
      alignment: alignmentFor(element, AlignmentType.CENTER),
      spacing: { before: 160, after: 160 },
    }),
  ];
}

async function blockToDocx(
  element: HTMLElement,
  options: BlockOptions = {},
): Promise<Array<Paragraph | Table>> {
  const tag = element.tagName?.toUpperCase() ?? "";
  if (tag === "TABLE") return [tableToDocx(element)];
  if (tag === "UL" || tag === "OL") return listToDocx(element);
  if (tag === "HR") {
    return [
      new Paragraph({
        text: "",
        border: { bottom: { style: "single", size: 6, color: "D6D1C4" } },
      }),
    ];
  }
  if (tag === "IMG") return imageToDocx(element);
  if (tag === "DIV" && element.hasAttribute("data-shape")) return shapeToDocx(element);
  if (
    element.hasAttribute("data-page-break") ||
    element.getAttribute("class")?.includes("dox-page-break")
  ) {
    return [];
  }

  if (tag === "BLOCKQUOTE") {
    return [
      new Paragraph({
        children: inlineRuns(element, {
          italics: true,
          font: "Georgia",
          size: 26,
          color: "575349",
        }),
        indent: { left: 600 },
        spacing: { before: 120, after: 160 },
        border: { left: { style: "single", size: 12, color: "F05D23" } },
        pageBreakBefore: options.pageBreakBefore,
      }),
    ];
  }

  if (tag === "PRE") {
    return [
      new Paragraph({
        children: [
          new TextRun({
            text: element.text,
            font: "Courier New",
            size: 20,
            color: "F4EFE3",
          }),
        ],
        shading: { fill: "1C1A15" },
        spacing: { before: 80, after: 160, line: 320 },
        pageBreakBefore: options.pageBreakBefore,
      }),
    ];
  }

  const heading = HEADINGS[tag];
  const size = HEADING_SIZES[tag] ?? 26;
  const style: RunStyle = applyCss(
    {
      bold: Boolean(heading),
      font: "Georgia",
      size,
      allCaps: tag === "H4",
    },
    element,
  );

  return [
    new Paragraph({
      children: inlineRuns(element, style),
      heading,
      alignment: alignmentFor(element),
      spacing: blockSpacing(element, Boolean(heading)),
      indent: indentFor(element),
      pageBreakBefore: options.pageBreakBefore,
    }),
  ];
}

async function createHeader(setup: PageSetup) {
  if (!setup.showHeader) return undefined;
  return new Header({
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text: setup.header || " ",
            font: "Georgia",
            size: 18,
            color: "827B6D",
            allCaps: true,
          }),
        ],
        spacing: { after: 100 },
        border: { bottom: { style: "single", size: 4, color: "E4DFD3" } },
      }),
    ],
  });
}

function createFooter(setup: PageSetup) {
  const parts: TextRun[] = [];
  if (setup.showFooter && setup.footer) {
    parts.push(
      new TextRun({ text: setup.footer, font: "Georgia", size: 18, color: "827B6D" }),
    );
  }
  if (setup.pageNumbers) {
    if (parts.length > 0) parts.push(new TextRun({ text: "    " }));
    parts.push(
      new TextRun({
        children: ["Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
        font: "Georgia",
        size: 18,
        color: "827B6D",
      }),
    );
  }
  if (parts.length === 0) return undefined;
  return new Footer({
    children: [
      new Paragraph({
        children: parts,
        alignment: AlignmentType.RIGHT,
        spacing: { before: 100 },
        border: { top: { style: "single", size: 4, color: "E4DFD3" } },
      }),
    ],
  });
}

export async function buildDocx(
  title: string,
  contentJson: string,
  pageSetup: PageSetup = DEFAULT_PAGE_SETUP,
): Promise<Buffer> {
  const html = contentJsonToHtml(contentJson);
  const root = parse(`<div data-docx-root="true">${html}</div>`);
  const container = root.querySelector("[data-docx-root]");
  const blocks = container
    ? (container.childNodes.filter((node) => node.nodeType === 1) as HTMLElement[])
    : [];

  const children: Array<Paragraph | Table> = [];
  let pendingPageBreak = false;

  for (const block of blocks) {
    if (
      block.hasAttribute("data-page-break") ||
      block.getAttribute("class")?.includes("dox-page-break")
    ) {
      pendingPageBreak = true;
      continue;
    }
    if (pendingPageBreak) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      pendingPageBreak = false;
    }
    children.push(...(await blockToDocx(block)));
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: "" }));
  }

  const header = await createHeader(pageSetup);
  const footer = createFooter(pageSetup);

  const document = new Document({
    creator: "Dox",
    title,
    description: "Created in Dox",
    features: { updateFields: true },
    numbering: {
      config: [
        {
          reference: "dox-ordered",
          levels: [0, 1, 2, 3, 4].map((level) => ({
            level,
            format: "decimal",
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: listLevelIndent(level) } },
          })),
        },
      ],
    },
    styles: {
      default: {
        document: {
          run: { font: "Georgia", size: 26, color: "1C1A15" },
          paragraph: { spacing: { line: 427, after: 60 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 13500,
              height: 13500,
            },
            margin: {
              top: Math.round(pageSetup.marginTop * 15),
              right: Math.round(pageSetup.marginRight * 15),
              bottom: Math.round(pageSetup.marginBottom * 15),
              left: Math.round(pageSetup.marginLeft * 15),
            },
          },
        },
        headers: header ? { default: header } : undefined,
        footers: footer ? { default: footer } : undefined,
        children,
      },
    ],
  });

  return Packer.toBuffer(document);
}
