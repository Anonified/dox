import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAiProviderId, providerName } from "@/lib/ai/providers";
import {
  getUserAiSettings,
  saveUserAiSettings,
  toPublicAiSettings,
} from "@/lib/settings";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const settings = await getUserAiSettings(user.id);
  return NextResponse.json({ settings: toPublicAiSettings(settings) });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let body: {
    provider?: string;
    apiKey?: string;
    model?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!isAiProviderId(body.provider)) {
    return NextResponse.json(
      { error: "Choose a valid AI provider." },
      { status: 400 },
    );
  }
  const provider = body.provider;
  const existing = await getUserAiSettings(user.id);

  const provided = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  let apiKey = "";
  if (provided) {
    if (provided.length > 500) {
      return NextResponse.json(
        { error: "That API key looks too long." },
        { status: 400 },
      );
    }
    apiKey = provided;
  } else if (existing && existing.provider === provider && existing.apiKey) {
    // Leave the key input blank to keep the saved key.
    apiKey = existing.apiKey;
  }
  if (!apiKey) {
    return NextResponse.json(
      {
        error: `Add your ${providerName(provider)} API key to connect this provider.`,
      },
      { status: 400 },
    );
  }

  const saved = await saveUserAiSettings(user.id, {
    provider,
    apiKey,
    model: typeof body.model === "string" ? body.model : "",
  });

  return NextResponse.json({
    settings: toPublicAiSettings(saved),
    message: `${providerName(provider)} is connected.`,
  });
}
