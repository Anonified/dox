import type { JsonNode } from "./templates";

export function textFromContent(content: string): string {
  try {
    const parsed = JSON.parse(content) as JsonNode;
    return extract(parsed).replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

function extract(node: JsonNode): string {
  if (typeof node.text === "string") return node.text;
  if (!node.content) return "";
  const block =
    node.type === "paragraph" ||
    node.type === "heading" ||
    node.type === "listItem" ||
    node.type === "blockquote" ||
    node.type === "tableCell" ||
    node.type === "tableHeader";
  const joined = node.content.map(extract).join(" ");
  return block ? `${joined} ` : joined;
}

export function wordCountOf(text: string): number {
  return text.length === 0 ? 0 : text.trim().split(/\s+/).length;
}
