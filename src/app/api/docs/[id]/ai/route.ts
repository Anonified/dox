import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocument, saveVersion, updateDocument } from "@/lib/docs";
import { contentJsonToHtml } from "@/lib/ai/editor-html";
import {
  AiRequestError,
  aiStatus,
  generateDocumentEdit,
  generateSelectionEdit,
  resolveAiConfig,
} from "@/lib/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json(await aiStatus(user?.id));
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { id: docId } = await context.params;

  let body: {
    instruction?: string;
    content?: string;
    title?: string;
    selection?: { from?: number; to?: number; text?: string } | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const instruction = (body.instruction ?? "").trim();
  if (instruction.length < 2) {
    return NextResponse.json(
      { error: "Tell Dox what to change first." },
      { status: 400 },
    );
  }
  if (instruction.length > 600) {
    return NextResponse.json(
      { error: "That instruction is a little too long." },
      { status: 400 },
    );
  }

  const doc = await getDocument(user.id, docId);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const content =
    typeof body.content === "string" && body.content.length < 2_000_000
      ? body.content
      : doc.content;
  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : doc.title;
  const html = contentJsonToHtml(content);

  const selectionText = body.selection?.text?.trim();
  const hasSelection =
    Boolean(selectionText) && selectionText!.length > 0 && selectionText!.length < 20_000;

  try {
    const aiConfig = await resolveAiConfig(user.id);
    let result;
    if (hasSelection) {
      result = await generateSelectionEdit(
        {
          text: selectionText!,
          instruction,
        },
        aiConfig,
      );
    } else {
      result = await generateDocumentEdit({ html, title, instruction }, aiConfig);
    }

    const hasChanges =
      result.mode === "document"
        ? result.ops.length > 0
        : result.replacement.trim() !== selectionText!.trim();

    let version = null;
    if (hasChanges) {
      version = await saveVersion(
        user.id,
        docId,
        `Before AI · ${instruction.slice(0, 70)}`,
      );
      await updateDocument(user.id, docId, {
        aiEdits: doc.aiEdits + (result.mode === "document" ? 1 : 0),
      });
    }

    return NextResponse.json({
      ...result,
      savedVersionId: version?.id ?? null,
    });
  } catch (error) {
    if (error instanceof AiRequestError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("AI edit failed", error);
    return NextResponse.json(
      { error: "The AI editor hit an unexpected snag. Please try again." },
      { status: 500 },
    );
  }
}
