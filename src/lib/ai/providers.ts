export type AiProviderId = "openai" | "gemini" | "groq" | "claude";

export const AI_PROVIDER_IDS: AiProviderId[] = [
  "openai",
  "gemini",
  "groq",
  "claude",
];

export type AiProviderMeta = {
  id: AiProviderId;
  name: string;
  tagline: string;
  defaultModel: string;
  keyPlaceholder: string;
  keyHint: string;
  docsUrl: string;
  accent: string;
};

export const AI_PROVIDERS: AiProviderMeta[] = [
  {
    id: "openai",
    name: "OpenAI",
    tagline: "GPT models for nuanced whole-document and selection rewrites.",
    defaultModel: "gpt-4o-mini",
    keyPlaceholder: "sk-...",
    keyHint: "Create a key at platform.openai.com",
    docsUrl: "https://platform.openai.com/api-keys",
    accent: "#10a37f",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    tagline: "Fast, capable Gemini models through Google AI Studio.",
    defaultModel: "gemini-2.0-flash",
    keyPlaceholder: "AIza...",
    keyHint: "Create a key at aistudio.google.com",
    docsUrl: "https://aistudio.google.com/apikey",
    accent: "#4285f4",
  },
  {
    id: "groq",
    name: "Groq",
    tagline: "Ultra-low-latency hosted open models for snappy edits.",
    defaultModel: "llama-3.3-70b-versatile",
    keyPlaceholder: "gsk_...",
    keyHint: "Create a key at console.groq.com",
    docsUrl: "https://console.groq.com/keys",
    accent: "#f55036",
  },
  {
    id: "claude",
    name: "Anthropic Claude",
    tagline: "Long-context Claude models with careful, tasteful prose.",
    defaultModel: "claude-sonnet-4-20250514",
    keyPlaceholder: "sk-ant-...",
    keyHint: "Create a key at console.anthropic.com",
    docsUrl: "https://console.anthropic.com/settings/keys",
    accent: "#d97757",
  },
];

export function isAiProviderId(value: unknown): value is AiProviderId {
  return typeof value === "string" && AI_PROVIDER_IDS.includes(value as AiProviderId);
}

export function aiProviderMeta(id: AiProviderId): AiProviderMeta {
  return AI_PROVIDERS.find((provider) => provider.id === id) ?? AI_PROVIDERS[0];
}

export function providerName(id: AiProviderId): string {
  return aiProviderMeta(id).name;
}

export function defaultModelFor(id: AiProviderId): string {
  return aiProviderMeta(id).defaultModel || "gpt-4o-mini";
}
