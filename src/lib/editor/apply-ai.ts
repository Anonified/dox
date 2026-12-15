import type { Editor } from "@tiptap/react";
import type { AiOp } from "@/lib/ai/types";

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function topLevelPositions(editor: Editor) {
  const positions: Array<{ from: number; to: number }> = [];
  editor.state.doc.forEach((node, offset) => {
    positions.push({ from: offset, to: offset + node.nodeSize });
  });
  return positions;
}

function flashPosition(editor: Editor, position: number) {
  try {
    let dom = editor.view.nodeDOM(position) as HTMLElement | null;
    if (!dom) {
      const at = editor.view.domAtPos(Math.min(position + 1, editor.state.doc.content.size));
      const node = at.node as Node;
      dom =
        node.nodeType === 1
          ? (node as HTMLElement)
          : (node.parentElement as HTMLElement | null);
    }
    if (!dom || dom.nodeType !== 1) return;
    dom.classList.remove("ai-flash");
    void dom.offsetWidth;
    dom.classList.add("ai-flash");
    dom.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => dom?.classList.remove("ai-flash"), 1300);
  } catch {
    // decoration is best-effort
  }
}

/** Apply block-level ops while animating each change in the editor. */
export async function applyDocumentOps(
  editor: Editor,
  ops: AiOp[],
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const sorted = [...ops].sort(
    (a, b) => b.from - a.from || b.to - a.to,
  );
  const stepDelay = sorted.length > 12 ? 35 : sorted.length > 6 ? 60 : 100;

  for (let index = 0; index < sorted.length; index++) {
    const op = sorted[index];
    const positions = topLevelPositions(editor);
    const last = positions[positions.length - 1];
    const start = positions[op.from]?.from ?? (last ? last.to : 0);
    const end =
      op.to > op.from
        ? (positions[op.to - 1]?.to ?? editor.state.doc.content.size)
        : start;

    try {
      if (op.html === null) {
        if (end > start) {
          editor.chain().deleteRange({ from: start, to: end }).run();
        }
      } else if (op.from === op.to) {
        editor
          .chain()
          .insertContentAt(start, op.html, { updateSelection: false })
          .run();
      } else if (end > start) {
        editor
          .chain()
          .insertContentAt({ from: start, to: end }, op.html, {
            updateSelection: false,
          })
          .run();
      }

      flashPosition(editor, Math.min(start, editor.state.doc.content.size));
      onProgress?.(index + 1, sorted.length);
      await sleep(stepDelay);
    } catch (error) {
      console.warn("AI block edit failed", error);
    }
  }
}

/** Type a rewritten selection into the document, character chunk by chunk. */
export async function streamSelectionReplacement(
  editor: Editor,
  replacement: string,
  range?: { from: number; to: number },
): Promise<void> {
  const docSize = editor.state.doc.content.size;
  const fallback = editor.state.selection;
  const from = Math.min(range?.from ?? fallback.from, docSize);
  const to = Math.min(range?.to ?? fallback.to, docSize);
  if (from >= to) return;

  const $from = editor.state.doc.resolve(from);
  const $to = editor.state.doc.resolve(to);
  const singleTextblock = $from.sameParent($to) && $from.parent.isTextblock;

  // A selection that spans several blocks (for example Select All) cannot be
  // streamed safely inside one textblock. Replace it in one transaction so the
  // surrounding structure stays valid.
  if (!singleTextblock) {
    editor
      .chain()
      .focus()
      .insertContentAt(
        { from, to },
        {
          type: "paragraph",
          content: replacement ? [{ type: "text", text: replacement }] : [],
        },
        { updateSelection: true },
      )
      .run();
    return;
  }

  editor.chain().focus().deleteRange({ from, to }).run();
  // Ask the editor where the collapsed caret landed: a textblock starts one
  // position after the block boundary, so `from` is not always the right spot.
  let position = editor.state.selection.from;
  const chunkSize = 5;

  for (let index = 0; index < replacement.length; index += chunkSize) {
    const chunk = replacement.slice(index, index + chunkSize);
    editor
      .chain()
      .insertContentAt(
        position,
        // Insert a text node rather than a raw string so TipTap does not parse
        // the chunk as HTML or collapse meaningful whitespace.
        { type: "text", text: chunk },
        { updateSelection: true },
      )
      .run();
    position += chunk.length;
    await sleep(10);
  }
}
