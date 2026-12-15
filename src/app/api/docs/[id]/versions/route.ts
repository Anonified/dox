import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listVersions, saveVersion } from "@/lib/docs";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;
  const versions = await listVersions(user.id, id);
  if (!versions) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  return NextResponse.json({ versions });
}

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;
  let body: { label?: string } = {};
  try {
    body = await request.json();
  } catch {
    // label is optional
  }
  const version = await saveVersion(
    user.id,
    id,
    (body.label ?? "Manual snapshot").slice(0, 80),
  );
  if (!version) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  return NextResponse.json({
    version: {
      id: version.id,
      title: version.title,
      content: version.content,
      label: version.label,
      createdAt: version.created_at,
    },
  });
}
