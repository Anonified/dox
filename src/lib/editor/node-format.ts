import { Extension } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";

const BLOCK_TYPES = ["paragraph", "heading"] as const;
export const INDENT_STEP_EM = 2;
export const MAX_INDENT = 8;

export const LINE_HEIGHTS = [
  { value: "1", label: "Single" },
  { value: "1.15", label: "1.15" },
  { value: "1.5", label: "1.5" },
  { value: "1.75", label: "1.75" },
  { value: "2", label: "Double" },
  { value: "2.5", label: "2.5" },
] as const;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    nodeFormat: {
      indent: () => ReturnType;
      outdent: () => ReturnType;
      setLineHeight: (lineHeight: string | null) => ReturnType;
    };
  }
}

function findBlock(state: EditorState) {
  const parent = state.selection.$from.parent;
  if (parent.type.name === "paragraph" || parent.type.name === "heading") {
    return parent;
  }
  return null;
}

/**
 * Paragraph-level formatting that lives on the node instead of the text:
 * indentation (Google Docs style) and line spacing.
 */
export const NodeFormat = Extension.create({
  name: "nodeFormat",

  addOptions() {
    return { types: [...BLOCK_TYPES] as string[] };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element: HTMLElement) => {
              const raw = element.getAttribute("data-indent");
              if (raw === null) return 0;
              const value = Number.parseInt(raw, 10);
              return Number.isFinite(value)
                ? Math.min(MAX_INDENT, Math.max(0, value))
                : 0;
            },
            renderHTML: (attributes: Record<string, unknown>) => {
              const indent = Number(attributes.indent ?? 0);
              if (!indent) return {};
              return {
                "data-indent": String(indent),
                style: `margin-left: ${indent * INDENT_STEP_EM}em`,
              };
            },
          },
          lineHeight: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              element.getAttribute("data-line-height") ||
              element.style.lineHeight ||
              null,
            renderHTML: (attributes: Record<string, unknown>) => {
              if (!attributes.lineHeight) return {};
              return {
                "data-line-height": String(attributes.lineHeight),
                style: `line-height: ${attributes.lineHeight as string}`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      indent:
        () =>
        ({ state, commands }) => {
          const block = findBlock(state);
          if (!block) return false;
          const current = Number(block.attrs.indent ?? 0);
          if (current >= MAX_INDENT) return false;
          return commands.updateAttributes(block.type.name, { indent: current + 1 });
        },
      outdent:
        () =>
        ({ state, commands }) => {
          const block = findBlock(state);
          if (!block) return false;
          const current = Number(block.attrs.indent ?? 0);
          if (current <= 0) return false;
          return commands.updateAttributes(block.type.name, { indent: current - 1 });
        },
      setLineHeight:
        (lineHeight) =>
        ({ state, commands }) => {
          const block = findBlock(state);
          if (!block) return false;
          return commands.updateAttributes(block.type.name, {
            lineHeight: lineHeight || null,
          });
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-]": () => this.editor.commands.indent(),
      "Mod-[": () => this.editor.commands.outdent(),
    };
  },
});
