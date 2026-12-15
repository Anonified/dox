import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDocument, listDocuments, type DocView } from "@/lib/docs";
import { htmlToContentJson } from "@/lib/ai/editor-html";

export const runtime = "nodejs";

function validView(value: string | null): DocView {
  if (value === "starred" || value === "trash") return value;
  return "all";
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const view = validView(new URL(request.url).searchParams.get("view"));
  return NextResponse.json({ documents: await listDocuments(user.id, view) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let body: {
    title?: string;
    templateId?: string;
    sourceId?: string;
    content?: string;
    html?: string;
  };
  try {
    const raw = await request.text();
    body = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let content: string | undefined;
  if (typeof body.html === "string" && body.html.length > 0) {
    content = htmlToContentJson(body.html) ?? undefined;
  } else if (typeof body.content === "string" && body.content.length > 0) {
    try {
      const parsed = JSON.parse(body.content);
      if (parsed?.type !== "doc") throw new Error("bad document");
      content = body.content;
    } catch {
      return NextResponse.json(
        { error: "That document content is not valid." },
        { status: 400 },
      );
    }
  }

  const doc = await createDocument(user.id, {
    title: typeof body.title === "string" ? body.title : undefined,
    templateId: typeof body.templateId === "string" ? body.templateId : undefined,
    sourceId: typeof body.sourceId === "string" ? body.sourceId : undefined,
    content,
  });

  return NextResponse.json({ document: doc }, { status: 201 });
}
