import { generateJSON } from "@tiptap/html";
import { Node, getSchema, mergeAttributes, type Extensions } from "@tiptap/core";
import { DOMSerializer, Node as ProseMirrorNode } from "@tiptap/pm/model";
import { createHTMLDocument } from "zeed-dom";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import FontFamily from "@tiptap/extension-font-family";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { NodeFormat } from "@/lib/editor/node-format";
import { FontSize } from "@/lib/editor/font-size";
import { cellBackgroundAttribute } from "@/lib/editor/table-cells";
import { ShapeNode } from "@/lib/editor/shapes";

const ServerTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: cellBackgroundAttribute,
    };
  },
});

const ServerTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: cellBackgroundAttribute,
    };
  },
});

const ServerImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("width") || element.style.width || null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.width ? { width: attributes.width as string } : {},
      },
      align: {
        default: "center",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-align") || "center",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-align": attributes.align as string,
        }),
      },
      rotation: {
        default: 0,
        parseHTML: (element: HTMLElement) =>
          Number(element.getAttribute("data-rotation") ?? 0) || 0,
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-rotation": String(attributes.rotation ?? 0),
        }),
      },
      border: {
        default: "none",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-border") || "none",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-border": (attributes.border as string) || "none",
        }),
      },
      wrap: {
        default: "inline",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-wrap") || "inline",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-wrap": (attributes.wrap as string) || "inline",
        }),
      },
      offsetX: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-offset-x") !== null
            ? Number(element.getAttribute("data-offset-x"))
            : null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.offsetX === null || attributes.offsetX === undefined
            ? {}
            : { "data-offset-x": String(attributes.offsetX) },
      },
      offsetY: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-offset-y") !== null
            ? Number(element.getAttribute("data-offset-y"))
            : null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.offsetY === null || attributes.offsetY === undefined
            ? {}
            : { "data-offset-y": String(attributes.offsetY) },
      },
    };
  },
  renderHTML({ HTMLAttributes, node }) {
    const attrs = node.attrs as {
      width?: string | null;
      align?: string;
      rotation?: number;
      border?: string;
      wrap?: string;
      offsetX?: number | null;
      offsetY?: number | null;
    };
    const wrap = attrs.wrap ?? "inline";
    const width = attrs.width || null;
    const styles: string[] = [];
    styles.push("max-width:100%", "height:auto", "border-radius:0.75rem");
    if (width) styles.push(`width:${width}`);
    if (attrs.rotation) styles.push(`transform:rotate(${attrs.rotation}deg)`);
    if (wrap === "left" || wrap === "right") {
      styles.push(`float:${wrap}`, `width:${width || "48%"}`);
      styles.push(
        wrap === "left"
          ? "margin:0.35em 1.5em 0.9em 0"
          : "margin:0.35em 0 0.9em 1.5em",
      );
    } else if (wrap === "front" || wrap === "behind") {
      styles.push(
        "position:absolute",
        `left:${Number(attrs.offsetX ?? 0)}px`,
        `top:${Number(attrs.offsetY ?? 0)}px`,
        `z-index:${wrap === "front" ? 3 : -1}`,
        `width:${width || "48%"}`,
      );
    } else {
      styles.push("display:block");
      if (attrs.align === "left") styles.push("margin-left:0", "margin-right:auto");
      else if (attrs.align === "right") styles.push("margin-left:auto", "margin-right:0");
      else styles.push("margin-left:auto", "margin-right:auto");
    }
    return [
      "img",
      mergeAttributes(HTMLAttributes, {
        "data-wrap": wrap,
        "data-align": attrs.align || "center",
        "data-border": attrs.border || "none",
        "data-rotation": String(attrs.rotation ?? 0),
        style: styles.join(";"),
      }),
    ];
  },
});

/**
 * A schema-compatible extension list for server-side HTML rendering.
 * Keep this in sync with the editor extensions.
 */
const ServerPageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-page-break": "true",
        class: "dox-page-break",
      }),
    ];
  },
});

export const serverExtensions = [
  StarterKit.configure({}),
  Underline,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  NodeFormat,
  FontSize,
  TextStyle,
  FontFamily,
  Color,
  Highlight.configure({ multicolor: true }),
  Link.configure({ openOnClick: false, autolink: true }),
  ServerImage,
  Table.configure({ resizable: true }),
  TableRow,
  ServerTableHeader,
  ServerTableCell,
  TaskList,
  TaskItem.configure({ nested: true }),
  ShapeNode,
  ServerPageBreak,
];

/**
 * Serialize a ProseMirror document with zeed-dom. We avoid `generateHTML` from
 * @tiptap/html because zeed-dom exposes a `style` object whose `cssText`
 * setter silently drops declarations, which strips inline colours, fonts,
 * sizes and alignment from exported HTML and PDFs.
 */
function generateHtml(json: Record<string, unknown>, extensions: Extensions): string {
  const schema = getSchema(extensions);
  const node = ProseMirrorNode.fromJSON(schema, json);
  const document = createHTMLDocument();
  const createElement = document.createElement.bind(document);
  document.createElement = ((tagName: string) => {
    const element = createElement(tagName);
    Object.defineProperty(element, "style", {
      value: undefined,
      configurable: true,
    });
    return element;
  }) as typeof document.createElement;
  const fragment = DOMSerializer.fromSchema(schema).serializeFragment(
    node.content,
    { document: document as unknown as Document },
  );
  return (fragment as unknown as { render(): string }).render();
}

export function contentJsonToHtml(content: string): string {
  try {
    const json = JSON.parse(content);
    if (!json || json.type !== "doc") return "";
    return generateHtml(json, serverExtensions);
  } catch {
    return "";
  }
}

export function htmlToContentJson(html: string): string | null {
  try {
    const json = generateJSON(html, serverExtensions);
    if (!json || json.type !== "doc") return null;
    return JSON.stringify(json);
  } catch {
    return null;
  }
}
