import { Extension, Node, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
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
import CharacterCount from "@tiptap/extension-character-count";
import Placeholder from "@tiptap/extension-placeholder";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { common, createLowlight } from "lowlight";
import { ImageNodeView } from "@/components/editor/image-node-view";
import { NodeFormat } from "./node-format";
import { FontSize } from "./font-size";
import { Pagination } from "./pagination";
import { cellBackgroundAttribute } from "./table-cells";
import { ShapeNode } from "./shapes";
import { ShapeNodeView } from "@/components/editor/shape-node-view";

const lowlight = createLowlight(common);

const EditableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("width") || element.style.width || null,
        renderHTML: (attributes: Record<string, unknown>) => {
          if (!attributes.width) return {};
          return { width: attributes.width as string, style: `width: ${attributes.width as string}` };
        },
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
  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
});

const EditableTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: cellBackgroundAttribute,
    };
  },
});

const EditableTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: cellBackgroundAttribute,
    };
  },
});

const EditableShape = ShapeNode.extend({
  addNodeView() {
    return ReactNodeViewRenderer(ShapeNodeView);
  },
});


declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
  }
}

/**
 * An atomic block that marks where a printed page should end. It renders as a
 * dashed divider in the editor and a real page break when printing / exporting
 * to PDF.
 */
export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }];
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

  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ chain }) =>
          chain().insertContent({ type: this.name }).run(),
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => this.editor.commands.setPageBreak(),
    };
  },
});

/**
 * Inside a code block, Ctrl/Cmd+A should select the code block's contents
 * first (matching most code editors) instead of the whole document.
 * Pressing it a second time falls through to the normal "select all" so the
 * whole document can still be selected.
 */
const CodeBlockSelectAll = Extension.create({
  name: "codeBlockSelectAll",

  addKeyboardShortcuts() {
    return {
      "Mod-a": () => {
        const { state } = this.editor;
        const { $from, from, to } = state.selection;

        for (let depth = $from.depth; depth > 0; depth -= 1) {
          const node = $from.node(depth);
          if (node.type.name !== "codeBlock") continue;

          const start = $from.before(depth) + 1;
          const end = $from.after(depth) - 1;
          if (start === end) return false;
          if (from === start && to === end) return false;

          this.editor.commands.setTextSelection({ from: start, to: end });
          return true;
        }

        return false;
      },
    };
  },
});


export function createEditorExtensions(placeholder: string) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4] },
      horizontalRule: {},
      codeBlock: false,
      dropcursor: { color: "var(--accent)", width: 2 },
    }),
    CodeBlockLowlight.configure({ lowlight }),
    CodeBlockSelectAll,
    PageBreak,
    Underline,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    NodeFormat,
    Pagination,
    TextStyle,
    FontFamily,
    Color,
    FontSize,
    Highlight.configure({ multicolor: true }),
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      HTMLAttributes: { rel: "noopener noreferrer nofollow" },
    }),
    EditableImage.configure({ inline: false, allowBase64: true }),
    Table.configure({ resizable: true, lastColumnResizable: false }),
    TableRow,
    EditableTableHeader,
    EditableTableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    EditableShape,
    CharacterCount.configure({ limit: 200_000 }),
    Placeholder.configure({
      placeholder,
      emptyEditorClass: "is-editor-empty",
    }),
  ];
}
