import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteDocumentPermanently,
  getDocument,
  touchDocument,
  updateDocument,
} from "@/lib/docs";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;
  const doc = await getDocument(user.id, id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  await touchDocument(user.id, id);
  return NextResponse.json({ document: doc });
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;

  let body: {
    title?: string;
    content?: string;
    starred?: boolean;
    trashed?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.content === "string") {
    if (body.content.length > 2_000_000) {
      return NextResponse.json(
        { error: "This document is too large to save." },
        { status: 413 },
      );
    }
    try {
      const parsed = JSON.parse(body.content);
      if (parsed?.type !== "doc") throw new Error("bad document");
    } catch {
      return NextResponse.json(
        { error: "That document content is not valid." },
        { status: 400 },
      );
    }
  }

  const doc = await updateDocument(user.id, id, {
    title: typeof body.title === "string" ? body.title : undefined,
    content: typeof body.content === "string" ? body.content : undefined,
    starred: typeof body.starred === "boolean" ? body.starred : undefined,
    trashed: typeof body.trashed === "boolean" ? body.trashed : undefined,
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  return NextResponse.json({ document: doc });
}

export async function DELETE(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;
  const permanent = new URL(request.url).searchParams.get("permanent") === "true";
  const doc = await getDocument(user.id, id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  if (permanent) {
    await deleteDocumentPermanently(user.id, id);
  } else {
    await updateDocument(user.id, id, { trashed: true });
  }
  return NextResponse.json({ ok: true });
}
