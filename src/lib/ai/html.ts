import { parse, type HTMLElement, type Node } from "node-html-parser";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function parseBlocks(html: string): HTMLElement[] {
  const root = parse(`<div data-dox-root="true">${html}</div>`, {
    lowerCaseTagName: false,
  });
  const container = root.querySelector("[data-dox-root]");
  if (!container) return [];
  return container.childNodes.filter(
    (node: Node) => node.nodeType === 1,
  ) as HTMLElement[];
}

export function blocksToHtml(blocks: HTMLElement[]): string {
  return blocks.map((block) => block.outerHTML).join("");
}

export function blockText(block: HTMLElement): string {
  return block.text.replace(/\s+/g, " ").trim();
}

export const TEXT_TAGS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "LI",
  "BLOCKQUOTE",
  "TD",
  "TH",
  "DIV",
]);

export function isTextBlock(block: HTMLElement): boolean {
  return TEXT_TAGS.has(block.tagName?.toUpperCase() ?? "") && blockText(block).length > 0;
}

export function walkTextNodes(
  element: HTMLElement,
  visit: (text: string, index: number) => void,
) {
  const nodes: Node[] = [];
  const collect = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) nodes.push(child);
      else if (child.nodeType === 1) collect(child);
    }
  };
  collect(element);
  nodes.forEach((node, index) => {
    const text = node.textContent ?? "";
    visit(text, index);
  });
}

/** Apply a text transformation to every text node, preserving inline marks. */
export function transformTextNodes(
  element: HTMLElement,
  transform: (text: string, opts: { first: boolean; tag: string }) => string,
) {
  const tag = element.tagName?.toUpperCase() ?? "";
  const nodes: Node[] = [];
  const collect = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) nodes.push(child);
      else if (child.nodeType === 1) collect(child);
    }
  };
  collect(element);
  nodes.forEach((node, index) => {
    const text = node.textContent ?? "";
    const next = transform(text, { first: index === 0, tag });
    if (next !== text) node.textContent = next;
  });
  return nodes.length;
}

export function appendHtml(element: HTMLElement, html: string) {
  element.insertAdjacentHTML("beforeend", html);
}

export function prependHtml(element: HTMLElement, html: string) {
  element.insertAdjacentHTML("afterbegin", html);
}

export function unwrapSingleDiv(html: string): string {
  const blocks = parseBlocks(html);
  if (blocks.length === 1 && blocks[0].tagName?.toUpperCase() === "DIV") {
    return blocks[0].innerHTML;
  }
  return html;
}

/** Remove anything that should never reach the editor from model output. */
export function sanitizeHtml(html: string): string {
  const root = parse(`<div data-dox-sanitize="true">${html}</div>`);
  const container = root.querySelector("[data-dox-sanitize]");
  if (!container) return "";
  container
    .querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button")
    .forEach((node) => node.remove());
  container.querySelectorAll("*").forEach((element) => {
    for (const attribute of Object.keys(element.attributes)) {
      if (/^on/i.test(attribute) || attribute === "srcdoc") {
        element.removeAttribute(attribute);
        continue;
      }
      if (attribute === "href" || attribute === "src" || attribute === "xlink:href") {
        const value = element.getAttribute(attribute) ?? "";
        if (/^\s*(javascript|data:text\/html)/i.test(value)) {
          element.removeAttribute(attribute);
        }
      }
    }
  });
  return container.innerHTML;
}
