import { NextResponse } from "next/server";
import { sessionCookie, signUp } from "@/lib/auth";
import { query } from "@/lib/db";
import { createDocument, updateDocument } from "@/lib/docs";
import { starterDocuments } from "@/lib/starter-docs";

export const runtime = "nodejs";

function welcomeContent() {
  return JSON.stringify({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Your workspace · ", marks: [{ type: "italic" }] },
          { type: "text", text: "everything saves automatically" },
        ],
      },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Welcome to Dox" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "This is a living page. Click anywhere and start typing. When you are ready, select a sentence and ask " },
          { type: "text", text: "Dox AI", marks: [{ type: "bold" }] },
          { type: "text", text: " to improve it — you will see the edit happen in real time." },
        ],
      },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Three things to try" }] },
      {
        type: "orderedList",
        attrs: { start: 1 },
        content: [
          "highlight",
          "summarize this",
          "make it professional",
        ].map((label) => ({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Ask the AI panel to " },
                { type: "text", text: label, marks: [{ type: "bold" }] },
                { type: "text", text: "." },
              ],
            },
          ],
        })),
      },
      {
        type: "blockquote",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Good writing tools disappear. You should notice your ideas getting sharper, not the interface getting louder." },
            ],
          },
        ],
      },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "A calmer way to write" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Use the toolbar for fonts, headings, highlights, tables, and checklists. Open " },
          { type: "text", text: "History", marks: [{ type: "bold" }] },
          { type: "text", text: " to restore an earlier version, or export to " },
          { type: "text", text: ".docx", marks: [{ type: "bold" }] },
          { type: "text", text: " when you need to share the file." },
        ],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Delete this page whenever you like. Your real work starts with a blank one." },
        ],
      },
    ],
  });
}

export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await signUp({
    name: body.name ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const doc = await createDocument(result.user.id, {
    title: "Welcome to Dox",
    templateId: "blank",
  });
  await updateDocument(result.user.id, doc.id, { content: welcomeContent() });

  for (const starter of starterDocuments) {
    await createDocument(result.user.id, {
      title: starter.title,
      content: JSON.stringify(starter.content),
    });
  }
  await query(
    "UPDATE users SET starter_docs_seeded = TRUE WHERE id = $1",
    [result.user.id],
  );

  const response = NextResponse.json({ user: result.user });
  response.cookies.set(sessionCookie(result.token));
  return response;
}
