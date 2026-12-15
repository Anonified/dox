import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { contentJsonToHtml } from "./ai/editor-html";
import type { PageSetup } from "./editor/page-setup";
import { DEFAULT_PAGE_SETUP } from "./editor/page-setup";
import type { JsonNode } from "./templates";

/** A readable plain-text rendering that keeps paragraphs, lists and tables. */
export function contentToPlainText(content: string): string {
  let json: JsonNode;
  try {
    json = JSON.parse(content) as JsonNode;
  } catch {
    return "";
  }

  function attr(node: JsonNode, name: string): unknown {
    return (node.attrs ?? {})[name];
  }

  function walk(node: JsonNode, depth = 0): string {
    if (typeof node.text === "string") return node.text;
    if (node.type === "hardBreak") return "\n";
    if (node.type === "pageBreak") return "\n\n";

    const children = node.content ?? [];
    const inner = children.map((child) => walk(child, depth)).join("");
    const pad = "  ".repeat(Math.max(0, depth));

    switch (node.type) {
      case "doc":
        return `${inner.trimEnd()}\n`;
      case "paragraph":
      case "heading":
      case "codeBlock":
        return `${inner}\n\n`;
      case "blockquote":
        return `${inner
          .trim()
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n")}\n\n`;
      case "bulletList":
        return `${children
          .map((child) => `${pad}• ${walk(child, depth + 1).trim()}`)
          .join("\n")}\n\n`;
      case "orderedList":
        return `${children
          .map((child, index) => `${pad}${index + 1}. ${walk(child, depth + 1).trim()}`)
          .join("\n")}\n\n`;
      case "taskList":
        return `${children
          .map((child) => `${pad}${walk(child, depth + 1).trim()}`)
          .join("\n")}\n\n`;
      case "listItem":
      case "taskItem": {
        const checked = attr(node, "checked") === true;
        const prefix =
          node.type === "taskItem" ? `${checked ? "☒" : "☐"} ` : "";
        return `${prefix}${inner.trim()}`;
      }
      case "tableRow":
        return `${children.map((child) => walk(child, depth).trim()).join(" | ")}\n`;
      case "tableCell":
      case "tableHeader":
        return inner;
      case "image": {
        const alt = attr(node, "alt");
        const src = attr(node, "src");
        return typeof alt === "string" && alt
          ? `[image: ${alt}]\n\n`
          : typeof src === "string" && src
            ? `[image]\n\n`
            : "";
      }
      case "shape":
        return "[shape]\n\n";
      default:
        return inner;
    }
  }

  return walk(json).replace(/\n{3,}/g, "\n\n").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let fontCss: string | null = null;

/** Embed the fonts people see in the editor so downloads look identical offline. */
function embeddedFontCss() {
  if (fontCss !== null) return fontCss;
  const fonts: Array<{ file: string; family: string; weight: string }> = [
    {
      file: "source-serif-4-latin.woff2",
      family: "Source Serif 4",
      weight: "200 900",
    },
    { file: "inter-latin.woff2", family: "Inter", weight: "100 900" },
    {
      file: "jetbrains-mono-latin.woff2",
      family: "JetBrains Mono",
      weight: "100 800",
    },
  ];

  fontCss = fonts
    .map(({ file, family, weight }) => {
      try {
        const absolute = path.join(process.cwd(), "public", "fonts", file);
        if (!existsSync(absolute)) return "";
        const base64 = readFileSync(absolute).toString("base64");
        return `@font-face { font-family: "${family}"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(data:font/woff2;base64,${base64}) format("woff2"); }`;
      } catch {
        return "";
      }
    })
    .filter(Boolean)
    .join("\n");
  return fontCss;
}

export type ExportHtmlOptions = {
  pageSetup?: PageSetup;
  /** PDF pages are laid out by the print engine, so screen chrome is omitted. */
  forPdf?: boolean;
};

function num(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function exportCss(setup: PageSetup, forPdf: boolean) {
  const mt = num(setup.marginTop, DEFAULT_PAGE_SETUP.marginTop);
  const mr = num(setup.marginRight, DEFAULT_PAGE_SETUP.marginRight);
  const mb = num(setup.marginBottom, DEFAULT_PAGE_SETUP.marginBottom);
  const ml = num(setup.marginLeft, DEFAULT_PAGE_SETUP.marginLeft);

  return `
${embeddedFontCss()}

:root {
  color-scheme: light;
  --ink: #1c1a15;
  --ink-soft: #575349;
  --muted: #827b6d;
  --line: #e4dfd3;
  --paper: #ffffff;
  --surface: #ffffff;
  --surface-2: #faf7f0;
  --accent: #c24f22;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: ${forPdf ? "#ffffff" : "#f4f0e7"};
  color: var(--ink);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

body {
  font-family: "Source Serif 4", Georgia, "Times New Roman", serif;
  font-size: 17.5px;
  line-height: 1.78;
}

.dox-export-page {
  position: relative;
  width: 900px;
  max-width: 100%;
  margin: ${forPdf ? "0" : "26px auto 54px"};
  padding: ${forPdf ? "0" : `${mt}px ${mr}px ${mb}px ${ml}px`};
  background: var(--paper);
  min-height: ${forPdf ? "0" : "900px"};
  border-radius: ${forPdf ? "0" : "3px"};
  box-shadow: ${forPdf ? "none" : "0 1px 2px rgba(20,18,12,0.06), 0 26px 70px -52px rgba(20,18,12,0.55)"};
}

.dox-export-content {
  position: relative;
  font-family: "Source Serif 4", Georgia, "Times New Roman", serif;
  font-size: 17.5px;
  line-height: 1.78;
  color: var(--ink);
  word-break: break-word;
}

.dox-export-content > * + * { margin-top: 0.85em; }
.dox-export-content p { margin: 0; }

.dox-export-content h1,
.dox-export-content h2,
.dox-export-content h3,
.dox-export-content h4 {
  font-family: "Source Serif 4", Georgia, "Times New Roman", serif;
  font-weight: 600;
  letter-spacing: -0.022em;
  line-height: 1.18;
  color: var(--ink);
  margin: 1.4em 0 0.45em;
}

.dox-export-content h1 { font-size: 2.15em; margin-top: 0.6em; }
.dox-export-content h2 { font-size: 1.52em; }
.dox-export-content h3 { font-size: 1.22em; }
.dox-export-content h4 {
  font-size: 1.05em;
  font-family: "Inter", sans-serif;
  letter-spacing: 0.01em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.dox-export-content strong { font-weight: 650; }

.dox-export-content a {
  color: var(--accent);
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 3px;
}

.dox-export-content ul,
.dox-export-content ol {
  padding-left: 1.55em;
  margin: 0.5em 0;
  list-style-position: outside;
}
.dox-export-content ul { list-style: disc; }
.dox-export-content ol { list-style: decimal; }
.dox-export-content ul ul, .dox-export-content ol ul { list-style: circle; }
.dox-export-content ul ul ul, .dox-export-content ol ul ul,
.dox-export-content ul ol ul, .dox-export-content ol ol ul { list-style: square; }
.dox-export-content ol ol, .dox-export-content ul ol { list-style: lower-alpha; }
.dox-export-content ol ol ol, .dox-export-content ul ol ol,
.dox-export-content ol ul ol, .dox-export-content ul ul ol { list-style: lower-roman; }

.dox-export-content li { margin: 0.18em 0; }
.dox-export-content li::marker { color: var(--ink-soft); }
.dox-export-content li > p { margin: 0; }
.dox-export-content li > ul,
.dox-export-content li > ol { margin: 0.15em 0 0.25em; padding-left: 1.35em; }

.dox-export-content blockquote {
  border-left: 3px solid var(--accent);
  background: rgba(194, 79, 34, 0.05);
  padding: 0.7em 1.1em;
  margin: 1em 0;
  font-style: italic;
  color: var(--ink-soft);
  border-radius: 0 0.6rem 0.6rem 0;
}
.dox-export-content blockquote p { margin: 0; }

.dox-export-content code {
  font-family: "JetBrains Mono", ui-monospace, "SFMono-Regular", Consolas, monospace;
  font-size: 0.86em;
  background: rgba(28, 26, 21, 0.07);
  padding: 0.15em 0.35em;
  border-radius: 0.35em;
}

.dox-export-content pre {
  background: #1c1a15;
  color: #f4efe3;
  border-radius: 0.8rem;
  padding: 1em 1.15em;
  overflow: auto;
  font-size: 0.85em;
  line-height: 1.6;
  margin: 1em 0;
  break-inside: avoid;
}
.dox-export-content pre code { background: transparent; padding: 0; color: inherit; font-size: 1em; }

.dox-export-content mark {
  background: #fde9a9;
  color: #2a2415;
  border-radius: 0.2em;
  padding: 0 0.1em;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}

.dox-export-content hr {
  border: none;
  border-top: 1px solid var(--line);
  margin: 2em 0;
}

/* Task lists are authored by TipTap as ul[data-type="taskList"]. */
.dox-export-content ul[data-type="taskList"] {
  list-style: none;
  padding-left: 0.25em;
  margin: 0.5em 0;
}
.dox-export-content ul[data-type="taskList"] > li {
  display: flex;
  gap: 0.6em;
  align-items: flex-start;
  margin: 0.18em 0;
}
.dox-export-content ul[data-type="taskList"] > li > label {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  height: 1.78em;
  margin: 0;
  user-select: none;
}
.dox-export-content ul[data-type="taskList"] > li > div {
  flex: 1 1 auto;
  min-width: 0;
}
.dox-export-content ul[data-type="taskList"] > li > div > p { margin: 0; }
.dox-export-content ul[data-type="taskList"] > li > div > ul,
.dox-export-content ul[data-type="taskList"] > li > div > ol {
  padding-left: 1.35em;
}
.dox-export-content ul[data-type="taskList"] input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 1.02em;
  height: 1.02em;
  margin: 0;
  border: 1.5px solid rgba(28, 26, 21, 0.36);
  border-radius: 0.28em;
  background-color: #ffffff;
  background-position: center;
  background-repeat: no-repeat;
  background-size: 72% 72%;
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}
.dox-export-content ul[data-type="taskList"] input[type="checkbox"]:checked {
  background-color: var(--ink);
  border-color: var(--ink);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3 8.5l3.1 3L13 4.5' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
}
.dox-export-content [data-checked] > div {
  text-decoration: line-through;
  color: var(--muted);
}

.dox-export-content table {
  border-collapse: collapse;
  table-layout: fixed;
  width: 100%;
  margin: 1.2em 0;
  overflow: hidden;
  border-radius: 0.6rem;
  font-size: 0.94em;
  break-inside: avoid;
  page-break-inside: avoid;
}
.dox-export-content th,
.dox-export-content td {
  border: 1px solid var(--line);
  padding: 0.55em 0.75em;
  vertical-align: top;
  position: relative;
}
.dox-export-content th {
  background: var(--surface-2);
  font-weight: 650;
  text-align: left;
  font-family: "Inter", sans-serif;
  font-size: 0.88em;
  letter-spacing: 0.01em;
}
.dox-export-content td p,
.dox-export-content th p { margin: 0; }
.dox-export-content tr { break-inside: avoid; }

.dox-export-content img {
  max-width: 100%;
  height: auto;
  border-radius: 0.75rem;
  border: 1px solid var(--line);
  margin: 1em 0;
  break-inside: avoid;
  page-break-inside: avoid;
}
.dox-export-content img[data-align="center"] { display: block; margin-left: auto; margin-right: auto; }
.dox-export-content img[data-align="left"] { display: block; margin-left: 0; margin-right: auto; }
.dox-export-content img[data-align="right"] { display: block; margin-left: auto; margin-right: 0; }
.dox-export-content img[data-rotation] { transform-origin: center; }
.dox-export-content img[data-border="shadow"] { box-shadow: 0 16px 36px -16px rgba(20,18,12,0.55); }
.dox-export-content img[data-border="thick"] { border: 4px solid rgba(28,26,21,0.34); }
.dox-export-content img[data-border="medium"] { border: 2px solid rgba(28,26,21,0.28); }
.dox-export-content img[data-border="none"] { border: none; }

.dox-export-content [data-shape] {
  break-inside: avoid;
  page-break-inside: avoid;
}
.dox-export-content [data-shape] > div { background-size: 100% 100%; background-repeat: no-repeat; }

.dox-export-content .dox-page-break {
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  break-after: page;
  page-break-after: always;
}

${forPdf ? `
@page { size: 900px 900px; margin: ${mt}px ${mr}px ${mb}px ${ml}px; }
.dox-export-page, .dox-export-content { margin: 0 !important; padding: 0 !important; width: auto !important; box-shadow: none !important; }
.dox-export-chrome { display: none !important; }
` : `
@media print {
  @page { size: 900px 900px; margin: ${mt}px ${mr}px ${mb}px ${ml}px; }
  html, body { background: #ffffff; }
  .dox-export-page {
    width: auto;
    max-width: none;
    margin: 0;
    padding: 0;
    min-height: 0;
    border-radius: 0;
    box-shadow: none;
  }
  .dox-export-chrome { display: none !important; }
  .dox-export-content .dox-page-break { height: 0; margin: 0; background: none; }
}
`}
`;
}

/**
 * A self-contained HTML file that keeps the document's actual editor styling.
 * The body intentionally starts with the document content: the title lives in
 * the file metadata instead of being injected as an extra heading.
 */
export function buildStandaloneHtml(
  title: string,
  content: string,
  options: ExportHtmlOptions = {},
): string {
  const setup = options.pageSetup ?? DEFAULT_PAGE_SETUP;
  const forPdf = Boolean(options.forPdf);
  const body = contentJsonToHtml(content);
  const header =
    setup.showHeader && !forPdf
      ? `<header class="dox-export-chrome" style="display:flex;align-items:flex-end;border-bottom:1px solid var(--line);padding-bottom:8px;margin-bottom:26px;font-family:'Inter',sans-serif;font-size:9px;text-transform:uppercase;letter-spacing:0.16em;color:var(--muted);min-height:24px;">${escapeHtml(setup.header)}</header>`
      : "";
  const footer =
    setup.showFooter && !forPdf
      ? `<footer class="dox-export-chrome" style="display:flex;align-items:flex-start;border-top:1px solid var(--line);padding-top:8px;margin-top:24px;font-family:'Inter',sans-serif;font-size:9px;color:var(--muted);min-height:24px;">${escapeHtml(setup.footer)}</footer>`
      : "";
  const pageNumber =
    setup.pageNumbers && !forPdf
      ? `<div class="dox-export-chrome" style="display:flex;justify-content:flex-end;margin-top:10px;font-family:'Inter',sans-serif;font-size:9px;color:var(--muted);">Page 1</div>`
      : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>${exportCss(setup, forPdf)}</style>
</head>
<body>
<main class="dox-export-page">
${header}
<article class="dox-export-content">${body}</article>
${footer}
${pageNumber}
</main>
</body>
</html>`;
}

/** Safe base name shared by every export format. */
export function exportFileBaseName(title: string): string {
  return (
    title
      .replace(/[^\x20-\x7E]/g, "")
      .trim()
      .replace(/["\\/:*?<>|]+/g, "-")
      .slice(0, 60) || "document"
  );
}
