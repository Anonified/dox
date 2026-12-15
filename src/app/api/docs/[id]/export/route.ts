import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocument } from "@/lib/docs";
import { buildDocx } from "@/lib/docx-export";
import {
  buildStandaloneHtml,
  contentToPlainText,
  exportFileBaseName,
} from "@/lib/export-formats";
import { pageSetupFromSearchParams } from "@/lib/editor/page-setup";
import { buildPdf } from "@/lib/pdf-export";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

type ExportFormat = "docx" | "pdf" | "json" | "html" | "txt";

function fileHeaders(
  baseName: string,
  extension: string,
  contentType: string,
  disposition: "attachment" | "inline" = "attachment",
) {
  const utfName = encodeURIComponent(`${baseName}.${extension}`);
  return {
    "Content-Type": contentType,
    "Content-Disposition": `${disposition}; filename="${baseName}.${extension}"; filename*=UTF-8''${utfName}`,
    "Cache-Control": "no-store",
  };
}

export async function GET(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { id } = await params;
  const doc = await getDocument(user.id, id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const formatParam = new URL(request.url).searchParams.get("format");
  const format: ExportFormat = (
    ["docx", "pdf", "json", "html", "txt"].includes(formatParam ?? "")
      ? formatParam
      : "docx"
  ) as ExportFormat;
  const pageSetup = pageSetupFromSearchParams(
    new URL(request.url).searchParams,
  );
  const baseName = exportFileBaseName(doc.title);

  if (format === "json") {
    let json = doc.content;
    try {
      json = JSON.stringify(JSON.parse(doc.content), null, 2);
    } catch {
      /* keep the stored string if it is not valid JSON */
    }
    return new NextResponse(json, {
      headers: fileHeaders(baseName, "json", "application/json"),
    });
  }

  if (format === "txt") {
    return new NextResponse(contentToPlainText(doc.content), {
      headers: fileHeaders(baseName, "txt", "text/plain; charset=utf-8"),
    });
  }

  if (format === "html" || format === "pdf") {
    if (format === "pdf") {
      const pdf = await buildPdf(doc.title, doc.content, pageSetup);
      return new NextResponse(new Uint8Array(pdf), {
        headers: fileHeaders(baseName, "pdf", "application/pdf"),
      });
    }
    const html = buildStandaloneHtml(doc.title, doc.content, { pageSetup });
    return new NextResponse(html, {
      headers: fileHeaders(baseName, "html", "text/html; charset=utf-8"),
    });
  }

  const buffer = await buildDocx(doc.title, doc.content, pageSetup);
  return new NextResponse(new Uint8Array(buffer), {
    headers: fileHeaders(
      baseName,
      "docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ),
  });
}
