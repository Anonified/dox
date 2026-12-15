import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";

export type PaginationConfig = {
  pageHeight: number;
  gap: number;
};

type PaginationState = {
  config: PaginationConfig;
  decorations: DecorationSet;
  signature: string;
};

type Gap = { pos: number; height: number };

export const paginationPluginKey = new PluginKey<PaginationState>("doxPagination");

const DEFAULT_CONFIG: PaginationConfig = { pageHeight: 900, gap: 26 };

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pagination: {
      setPagination: (config: Partial<PaginationConfig>) => ReturnType;
      refreshPagination: () => ReturnType;
    };
  }
}

function spacerElement(height: number) {
  const element = document.createElement("div");
  element.setAttribute("data-dox-page-gap", "true");
  element.setAttribute("aria-hidden", "true");
  element.style.height = `${Math.max(0, Math.round(height))}px`;
  return element;
}

/**
 * Measure the document with every gap hidden, then work out which blocks need
 * to start on a fresh sheet. Hiding the gaps first means the measurement is
 * always based on the natural layout, so repeated passes stay stable.
 */
function computePagination(view: EditorView, config: PaginationConfig) {
  const root = view.dom as HTMLElement;
  const stack = root.closest(".dox-page-stack") as HTMLElement | null;
  const styles = window.getComputedStyle(stack ?? root);
  const paddingTop = parseFloat(styles.paddingTop) || 0;
  const paddingBottom = parseFloat(styles.paddingBottom) || 0;
  const contentHeight = Math.max(180, config.pageHeight - paddingTop - paddingBottom);
  const stride = config.pageHeight + config.gap;

  const existing = Array.from(
    root.querySelectorAll<HTMLElement>("[data-dox-page-gap]"),
  );
  const previousDisplay = existing.map((element) => element.style.display);
  existing.forEach((element) => {
    element.style.display = "none";
  });
  // Force a synchronous layout with the gaps removed.
  void root.offsetHeight;

  const elements = Array.from(root.children).filter(
    (child) => !(child as HTMLElement).hasAttribute("data-dox-page-gap"),
  ) as HTMLElement[];
  const nodes: Array<{ pos: number; node: PMNode }> = [];
  view.state.doc.forEach((node, offset) => {
    nodes.push({ pos: offset, node });
  });

  const blocks = nodes.map((entry, index) => {
    const element = elements[index];
    return {
      ...entry,
      top: element ? element.offsetTop : 0,
      height: element ? element.offsetHeight : 0,
    };
  });

  existing.forEach((element, index) => {
    element.style.display = previousDisplay[index] || "";
  });

  let page = 0;
  let added = 0;
  let forceNext = false;
  const gaps: Gap[] = [];

  for (const block of blocks) {
    const isPageBreak = block.node.type.name === "pageBreak";
    let actualTop = block.top + added;
    let pageTop = page * stride;
    let pageBottom = pageTop + contentHeight;

    if (forceNext) {
      forceNext = false;
      page += 1;
      pageTop = page * stride;
      pageBottom = pageTop + contentHeight;
      const padding = Math.max(0, pageTop - actualTop);
      if (padding > 0) {
        gaps.push({ pos: block.pos, height: padding });
        added += padding;
        actualTop += padding;
      }
    } else if (
      block.height > 0 &&
      actualTop > pageTop + 1 &&
      actualTop + block.height > pageBottom + 1
    ) {
      // The block would straddle the page boundary, so move it as a unit.
      page += 1;
      pageTop = page * stride;
      pageBottom = pageTop + contentHeight;
      const padding = Math.max(0, pageTop - actualTop);
      if (padding > 0) {
        gaps.push({ pos: block.pos, height: padding });
        added += padding;
        actualTop += padding;
      }
    }

    if (isPageBreak) {
      // Sit the break divider at the foot of the page it closes.
      const room = pageBottom - actualTop - block.height;
      if (room > 1) {
        gaps.push({ pos: block.pos, height: room });
        added += room;
        actualTop += room;
      }
      forceNext = true;
    }
  }

  // A trailing page break should leave an empty sheet behind it.
  const totalPages = Math.max(1, page + 1 + (forceNext ? 1 : 0));

  const decorations = gaps.map((gap) =>
    Decoration.widget(gap.pos, () => spacerElement(gap.height), {
      side: -1,
      key: `dox-gap-${gap.pos}-${Math.round(gap.height)}`,
      ignoreSelection: true,
    }),
  );

  const signature = `${totalPages}#${gaps
    .map((gap) => `${gap.pos}:${Math.round(gap.height)}`)
    .join("|")}`;

  return {
    decorations: DecorationSet.create(view.state.doc, decorations),
    signature,
    totalPages,
    stride,
  };
}

/**
 * Automatic, Google-Docs style page separation. Content stays one continuous
 * document, but invisible spacers push each block onto the next sheet whenever
 * it would overflow the current page. Explicit page-break nodes force a sheet.
 */
export const Pagination = Extension.create({
  name: "pagination",

  addCommands() {
    return {
      setPagination:
        (config) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(paginationPluginKey, { config });
          }
          return true;
        },
      refreshPagination:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(paginationPluginKey, { refresh: true });
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<PaginationState>({
        key: paginationPluginKey,
        state: {
          init: () => ({
            config: DEFAULT_CONFIG,
            decorations: DecorationSet.empty,
            signature: "",
          }),
          apply: (tr, value) => {
            const meta = tr.getMeta(paginationPluginKey) as
              | {
                  config?: Partial<PaginationConfig>;
                  decorations?: DecorationSet;
                  signature?: string;
                }
              | undefined;
            if (!meta) return value;
            let next = value;
            if (meta.config) {
              next = {
                ...next,
                config: { ...next.config, ...meta.config },
                signature: "",
              };
            }
            if (meta.decorations) {
              next = {
                ...next,
                decorations: meta.decorations,
                signature: meta.signature ?? next.signature,
              };
            }
            return next;
          },
        },
        props: {
          decorations(state) {
            return paginationPluginKey.getState(state)?.decorations;
          },
        },
        view: (view) => {
          let frame = 0;

          const run = () => {
            frame = 0;
            const state = paginationPluginKey.getState(view.state);
            if (!state) return;
            const result = computePagination(view, state.config);

            const root = view.dom as HTMLElement;
            const previousCount = root.dataset.pageCount;
            const previousStride = root.dataset.pageStride;
            root.dataset.pageCount = String(result.totalPages);
            root.dataset.pageStride = String(result.stride);
            if (
              previousCount !== root.dataset.pageCount ||
              previousStride !== root.dataset.pageStride
            ) {
              root.dispatchEvent(
                new CustomEvent("dox-pages", {
                  bubbles: true,
                  detail: { total: result.totalPages, stride: result.stride },
                }),
              );
            }

            if (result.signature === state.signature) return;
            view.dispatch(
              view.state.tr
                .setMeta(paginationPluginKey, {
                  decorations: result.decorations,
                  signature: result.signature,
                })
                .setMeta("addToHistory", false),
            );
          };

          const schedule = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(run);
          };

          const observer = new ResizeObserver(schedule);
          observer.observe(view.dom);

          const onResize = () => schedule();
          window.addEventListener("resize", onResize);

          if (document.fonts?.ready) {
            document.fonts.ready.then(schedule).catch(() => undefined);
          }
          schedule();

          return {
            update(innerView, previousState) {
              const current = paginationPluginKey.getState(innerView.state);
              const previous = paginationPluginKey.getState(previousState);
              if (
                innerView.state.doc !== previousState.doc ||
                current?.config !== previous?.config
              ) {
                schedule();
              }
            },
            destroy() {
              if (frame) window.cancelAnimationFrame(frame);
              observer.disconnect();
              window.removeEventListener("resize", onResize);
            },
          };
        },
      }),
    ];
  },
});
