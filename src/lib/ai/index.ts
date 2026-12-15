import {
  envLlmConfig,
  runLlmDocumentEdit,
  runLlmSelectionEdit,
  type AiRuntimeConfig,
} from "./llm";
import {
  defaultModelFor,
  isAiProviderId,
  providerName,
} from "./providers";
import { getUserAiSettings } from "../settings";
import type { AiDocumentResult, AiEngineInfo, AiSelectionResult } from "./types";

export { AI_PROVIDERS, AI_PROVIDER_IDS, isAiProviderId } from "./providers";
export type { AiProviderId } from "./providers";
export type { AiDocumentResult, AiEngineInfo, AiOp, AiSelectionResult } from "./types";
export type { AiRuntimeConfig } from "./llm";

export class AiRequestError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
  }
}

/**
 * Resolve which provider a request should use. A saved per-user choice wins;
 * otherwise fall back to environment configuration. If neither exists, the
 * request is unconfigured and the user is directed to Settings.
 */
export async function resolveAiConfig(
  userId?: string | null,
): Promise<AiRuntimeConfig> {
  if (userId) {
    const settings = await getUserAiSettings(userId);
    if (settings && isAiProviderId(settings.provider) && settings.apiKey) {
      const model = settings.model || defaultModelFor(settings.provider);
      return {
        kind: "remote",
        llm: {
          provider: settings.provider,
          label: `${providerName(settings.provider)} · ${model}`,
          model,
          apiKey: settings.apiKey,
          temperature: Number(process.env.DOX_AI_TEMPERATURE || "0.2") || 0.2,
        },
      };
    }
  }

  const env = envLlmConfig();
  return env ? { kind: "remote", llm: env } : { kind: "unconfigured" };
}

export function engineInfo(config: AiRuntimeConfig): AiEngineInfo {
  if (config.kind === "remote") {
    return {
      engine: config.llm.provider === "compatible" ? "openai" : config.llm.provider,
      label: config.llm.label,
      model: config.llm.model,
    };
  }
  return {
    engine: null,
    label: "No AI provider connected",
    model: "Add a key in Settings",
  };
}

export async function aiStatus(userId?: string | null): Promise<AiEngineInfo> {
  return engineInfo(await resolveAiConfig(userId));
}

export async function generateDocumentEdit(
  input: {
    html: string;
    title: string;
    instruction: string;
  },
  config: AiRuntimeConfig = { kind: "unconfigured" },
): Promise<AiDocumentResult> {
  if (config.kind !== "remote") {
    throw new AiRequestError(
      "Connect an AI provider in Settings before using Dox AI.",
      400,
    );
  }
  const remote = await runLlmDocumentEdit(config.llm, input);
  if (!remote) {
    throw new AiRequestError(
      `${config.llm.label} did not respond. Check your API key and model in Settings, then try again.`,
      502,
    );
  }
  return remote;
}

export async function generateSelectionEdit(
  input: {
    text: string;
    instruction: string;
  },
  config: AiRuntimeConfig = { kind: "unconfigured" },
): Promise<AiSelectionResult> {
  if (config.kind !== "remote") {
    throw new AiRequestError(
      "Connect an AI provider in Settings before using Dox AI.",
      400,
    );
  }
  const remote = await runLlmSelectionEdit(config.llm, input);
  if (!remote) {
    throw new AiRequestError(
      `${config.llm.label} did not respond. Check your API key and model in Settings, then try again.`,
      502,
    );
  }
  return remote;
}
