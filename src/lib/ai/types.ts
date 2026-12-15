export type AiOp = {
  /** start top-level block index (inclusive) */
  from: number;
  /** end top-level block index (exclusive). from === to means insert. */
  to: number;
  /** replacement html, or null to delete the range */
  html: string | null;
};

export type AiEngineId = "openai" | "gemini" | "groq" | "claude";

export type AiEngineInfo = {
  engine: AiEngineId | null;
  label: string;
  model?: string;
};

export type AiDocumentResult = AiEngineInfo & {
  mode: "document";
  ops: AiOp[];
  summary: string;
  steps: string[];
  message?: string;
};

export type AiSelectionResult = AiEngineInfo & {
  mode: "selection";
  replacement: string;
  summary: string;
  steps: string[];
  message?: string;
};

export type AiResult = AiDocumentResult | AiSelectionResult;
