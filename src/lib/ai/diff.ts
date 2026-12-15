import { blockText, blocksToHtml, parseBlocks } from "./html";
import type { AiOp } from "./types";

/**
 * Build block-level operations that turn the old document HTML into the new
 * one. Local edits already produce precise ops; this is used for LLM output
 * (and is a useful safety net).
 */
export function diffBlocks(oldHtml: string, newHtml: string): AiOp[] {
  if (oldHtml === newHtml) return [];
  const oldBlocks = parseBlocks(oldHtml);
  const newBlocks = parseBlocks(newHtml);

  if (oldBlocks.length === newBlocks.length) {
    const ops: AiOp[] = [];
    oldBlocks.forEach((block, index) => {
      const next = newBlocks[index];
      if (block.outerHTML !== next.outerHTML) {
        ops.push({ from: index, to: index + 1, html: next.outerHTML });
      }
    });
    return ops;
  }

  // When block counts differ, align on unchanged block text.
  const oldTexts = oldBlocks.map((block) => blockText(block).toLowerCase());
  const newTexts = newBlocks.map((block) => blockText(block).toLowerCase());
  const n = oldTexts.length;
  const m = newTexts.length;

  const table: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] =
        oldTexts[i] === newTexts[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const matches: Array<{ oldIndex: number; newIndex: number }> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (oldTexts[i] === newTexts[j]) {
      matches.push({ oldIndex: i, newIndex: j });
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  const ops: AiOp[] = [];
  let oldCursor = 0;
  let newCursor = 0;

  for (const match of [...matches, { oldIndex: n, newIndex: m }]) {
    if (match.oldIndex > oldCursor || match.newIndex > newCursor) {
      const replacement = blocksToHtml(
        newBlocks.slice(newCursor, match.newIndex),
      );
      ops.push({
        from: oldCursor,
        to: match.oldIndex,
        html: replacement.length > 0 ? replacement : null,
      });
    }
    oldCursor = match.oldIndex + 1;
    newCursor = match.newIndex + 1;
  }

  return ops;
}
