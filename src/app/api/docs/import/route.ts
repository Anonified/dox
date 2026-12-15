import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { getCurrentUser } from "@/lib/auth";
import { createDocument } from "@/lib/docs";
import { htmlToContentJson } from "@/lib/ai/editor-html";

export const runtime = "nodejs";

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a .docx file to import." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".docx")) {
    return NextResponse.json(
      { error: "Dox imports Word documents in .docx format." },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "That file is larger than 15 MB." },
      { status: 413 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await mammoth.convertToHtml({ buffer });
    const content = htmlToContentJson(result.value);
    if (!content) {
      return NextResponse.json(
        { error: "Dox could not read that document." },
        { status: 400 },
      );
    }

    const title = file.name
      .replace(/\.docx$/i, "")
      .replace(/[_-]+/g, " ")
      .trim();

    const doc = await createDocument(user.id, {
      title: title || "Imported document",
      content,
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    console.error("Import failed", error);
    return NextResponse.json(
      { error: "Dox could not read that .docx file." },
      { status: 400 },
    );
  }
}
