import { diffBlocks } from "./diff";
import {
  escapeHtml,
  parseBlocks,
  sanitizeHtml,
  unwrapSingleDiv,
} from "./html";
import type { AiDocumentResult, AiEngineInfo, AiSelectionResult } from "./types";
import type { AiProviderId } from "./providers";

const DEFAULT_MODEL = "gpt-4o-mini";
const REQUEST_TIMEOUT_MS = 55_000;

export type RemoteProviderId = Exclude<AiProviderId, "local"> | "compatible";

export type LlmConfig = {
  provider: RemoteProviderId;
  label: string;
  model: string;
  apiKey: string;
  baseUrl?: string;
  temperature: number;
};

export type AiRuntimeConfig =
  | { kind: "unconfigured" }
  | { kind: "remote"; llm: LlmConfig };

function envValue(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return "";
}

export function envTemperature() {
  const value = Number(envValue("DOX_AI_TEMPERATURE") || "0.2");
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 1.5) : 0.2;
}

function cleanUrl(url: string) {
  return url.replace(/\/+$/, "");
}

function isDefaultOpenAiUrl(url?: string) {
  return !url || /api\.openai\.com/i.test(url);
}

/**
 * Configuration from environment variables, kept for backwards compatibility
 * with the OpenAI-compatible endpoint setup (OpenAI, Ollama, llama.cpp, etc.).
 */
export function envLlmConfig(): LlmConfig | null {
  const apiKey = envValue("DOX_AI_API_KEY", "OPENAI_API_KEY");
  const configuredBase = envValue("DOX_AI_BASE_URL", "OPENAI_BASE_URL");
  // A local llama.cpp / Ollama / LM Studio endpoint does not need an API key.
  if (!apiKey && !configuredBase) return null;

  const baseUrl = cleanUrl(configuredBase || "https://api.openai.com/v1");
  const model = envValue("DOX_AI_MODEL", "OPENAI_MODEL") || DEFAULT_MODEL;
  const explicit = envValue("DOX_AI_PROVIDER");
  const lowerExplicit = explicit.toLowerCase();

  let provider: RemoteProviderId = "compatible";
  let detected = explicit || "OpenAI";

  if (lowerExplicit.includes("groq")) {
    provider = "groq";
    detected = explicit;
  } else if (lowerExplicit.includes("gemini") || lowerExplicit.includes("google")) {
    provider = "gemini";
    detected = explicit;
  } else if (lowerExplicit.includes("claude") || lowerExplicit.includes("anthropic")) {
    provider = "claude";
    detected = explicit;
  } else if (lowerExplicit.includes("openai")) {
    provider = "openai";
    detected = explicit;
  } else if (explicit) {
    provider = "compatible";
    detected = explicit;
  } else if (/api\.groq\.com/i.test(baseUrl)) {
    provider = "groq";
    detected = "Groq";
  } else if (/api\.openai\.com/i.test(baseUrl)) {
    provider = "openai";
    detected = "OpenAI";
  } else if (/localhost|127\.0\.0\.1|0\.0\.0\.0|\.local\b/i.test(baseUrl)) {
    detected = "Local model";
  } else {
    detected = "AI";
  }

  return {
    provider,
    label: `${detected} · ${model}`,
    model,
    apiKey,
    baseUrl,
    temperature: envTemperature(),
  };
}

function baseUrlFor(config: LlmConfig) {
  if (config.provider === "groq") {
    return cleanUrl(
      !isDefaultOpenAiUrl(config.baseUrl) && config.baseUrl
        ? config.baseUrl
        : "https://api.groq.com/openai/v1",
    );
  }
  if (config.provider === "gemini" || config.provider === "claude") {
    return cleanUrl(
      !isDefaultOpenAiUrl(config.baseUrl) && config.baseUrl
        ? config.baseUrl
        : config.provider === "claude"
          ? "https://api.anthropic.com/v1"
          : "https://generativelanguage.googleapis.com/v1beta",
    );
  }
  return cleanUrl(
    config.baseUrl ||
      (config.provider === "openai"
        ? "https://api.openai.com/v1"
        : "https://api.openai.com/v1"),
  );
}

async function completeOpenAi(
  config: LlmConfig,
  system: string,
  user: string,
): Promise<string | null> {
  const base = baseUrlFor(config);
  const body = {
    model: config.model,
    temperature: config.temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" as const },
  };

  const call = async (payload: unknown) =>
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  try {
    let response = await call(body);
    if (!response.ok) {
      const fallbackBody = { ...body, response_format: undefined };
      response = await call(fallbackBody);
    }
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

async function completeGemini(
  config: LlmConfig,
  system: string,
  user: string,
): Promise<string | null> {
  const base = baseUrlFor(config);
  const url = `${base}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
  const makeBody = (jsonMode: boolean) => ({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: {
      temperature: Math.min(config.temperature, 2),
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  });

  const call = async (jsonMode: boolean) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeBody(jsonMode)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  try {
    let response = await call(true);
    if (!response.ok) response = await call(false);
    if (!response.ok) return null;
    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .map((part) => part.text ?? "")
      .join("")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

async function completeClaude(
  config: LlmConfig,
  system: string,
  user: string,
): Promise<string | null> {
  const base = baseUrlFor(config);
  const body = {
    model: config.model,
    max_tokens: 8192,
    temperature: Math.min(config.temperature, 1),
    system,
    messages: [{ role: "user", content: user }],
  };

  try {
    const response = await fetch(`${base}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = (data.content ?? [])
      .filter((part) => part.type === "text")
      .map((part) => part.text ?? "")
      .join("")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

async function complete(
  config: LlmConfig,
  system: string,
  user: string,
): Promise<string | null> {
  switch (config.provider) {
    case "gemini":
      return completeGemini(config, system, user);
    case "claude":
      return completeClaude(config, system, user);
    case "openai":
    case "groq":
    case "compatible":
    default:
      return completeOpenAi(config, system, user);
  }
}

function parseJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function engineBase(config: LlmConfig): AiEngineInfo {
  return {
    engine: config.provider === "compatible" ? "openai" : config.provider,
    label: config.label,
    model: config.model,
  };
}

function normalizeDocumentHtml(html: string): string {
  const sanitized = sanitizeHtml(unwrapSingleDiv(html));
  // Drop empty paragraphs that models sometimes leave at the edges.
  const blocks = parseBlocks(sanitized);
  return blocks
    .map((block) => block.outerHTML)
    .join("")
    .trim();
}

export async function runLlmDocumentEdit(
  config: LlmConfig,
  input: {
    html: string;
    title: string;
    instruction: string;
  },
): Promise<AiDocumentResult | null> {
  if (input.html.length > 90_000) return null;

  const system = [
    "You are Dox AI, a precise and tasteful document editor inside a word processor.",
    "You edit the document the user is working on. Return ONLY a JSON object with a single key `html`.",
    "`html` must be the complete edited document body as clean semantic HTML.",
    "Allowed tags: h1, h2, h3, h4, p, ul, ol, li, blockquote, strong, em, u, s, code, pre, br, hr, a, table, thead, tbody, tr, th, td.",
    "Never include <html>, <body>, <div> wrappers, markdown fences, or commentary.",
    "Preserve the author's voice, facts, structure, and all unrelated text. Keep heading levels and lists intact.",
    "If the instruction is ambiguous, make the smallest sensible improvement. If no change is needed, return the document unchanged.",
  ].join(" ");

  const user = [
    `Document title: ${input.title}`,
    `Instruction: ${input.instruction}`,
    "",
    "Current document HTML:",
    input.html,
  ].join("\n");

  const raw = await complete(config, system, user);
  const parsed = parseJson(raw);
  if (!parsed || typeof parsed.html !== "string") return null;

  const nextHtml = normalizeDocumentHtml(parsed.html);
  if (!nextHtml) return null;

  const ops = diffBlocks(input.html, nextHtml);
  const editedBlocks = ops.reduce(
    (total, op) => total + Math.max(0, op.to - op.from),
    0,
  );

  return {
    ...engineBase(config),
    mode: "document",
    ops,
    summary:
      ops.length === 0
        ? "The model reviewed the document and found nothing to change."
        : `Updated ${Math.max(1, editedBlocks)} block${editedBlocks === 1 ? "" : "s"} with ${config.model}.`,
    steps: [
      "Read the document",
      "Planned the edit",
      `Applied ${Math.max(1, ops.length)} live change${ops.length === 1 ? "" : "s"}`,
    ],
  };
}

export async function runLlmSelectionEdit(
  config: LlmConfig,
  input: {
    text: string;
    instruction: string;
  },
): Promise<AiSelectionResult | null> {
  const system = [
    "You are Dox AI, a precise editor inside a word processor.",
    "Rewrite ONLY the text the user selected, following their instruction.",
    "Return ONLY a JSON object with a single key `text` containing the replacement plain text.",
    "Do not add quotation marks, labels, explanations, or markdown. Keep the same language and voice unless asked otherwise.",
  ].join(" ");

  const user = [
    `Instruction: ${input.instruction}`,
    "",
    "Selected text:",
    input.text,
  ].join("\n");

  const raw = await complete(config, system, user);
  const parsed = parseJson(raw);
  if (!parsed || typeof parsed.text !== "string" || !parsed.text.trim()) return null;

  return {
    ...engineBase(config),
    mode: "selection",
    replacement: parsed.text.trim(),
    summary: `Rewrote the selection with ${config.model}.`,
    steps: ["Read the selection", "Rewrote the selection"],
  };
}

export function escapeForPrompt(value: string) {
  return escapeHtml(value);
}
