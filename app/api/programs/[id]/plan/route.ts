import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  createSignedCloudinaryRawDownloadUrl,
  isTrustedCloudinaryUrl,
} from "@/lib/cloudinary";
import { readProgramById } from "@/lib/store/catalog";

function slugifyFilename(title: string): string {
  const cleaned = title
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned ? `Scholarlink-${cleaned}-Plan.pdf` : "Scholarlink-Program-Plan.pdf";
}

function normalizeExternalPdfUrl(rawUrl: string, preview: boolean): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.toLowerCase() === "drive.google.com") {
      const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return preview
          ? `https://drive.google.com/file/d/${match[1]}/preview`
          : `https://drive.google.com/uc?export=download&id=${match[1]}`;
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const programId = id?.trim();
    if (!programId) {
      return NextResponse.json({ error: "Program id is required." }, { status: 400 });
    }

    const program = await readProgramById(programId);
    if (!program || !program.planPdfUrl?.trim()) {
      return NextResponse.json(
        { error: "No downloadable PDF plan is attached to this program yet." },
        { status: 404 }
      );
    }

    const preview = request.nextUrl.searchParams.get("preview") === "1";
    const filename = slugifyFilename(program.title);
    const disposition = `${preview ? "inline" : "attachment"}; filename="${filename}"`;
    const pdfUrl = program.planPdfUrl.trim();

    // 1. Local public/assets/* PDF file
    if (pdfUrl.startsWith("/assets/") && !pdfUrl.includes("..")) {
      const publicRoot = path.resolve(process.cwd(), "public");
      const targetPath = path.resolve(publicRoot, pdfUrl.replace(/^\/+/, ""));
      if (!targetPath.startsWith(path.join(publicRoot, "assets"))) {
        return NextResponse.json({ error: "Invalid PDF path." }, { status: 400 });
      }
      const bytes = await readFile(targetPath);
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": disposition,
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    // 2. Trusted Cloudinary raw/PDF upload — stream with clean branded filename
    if (isTrustedCloudinaryUrl(pdfUrl)) {
      let upstream = await fetch(pdfUrl, { cache: "no-store" });

      if (!upstream.ok && program.planPdfPublicId) {
        const signedDownloadUrl = createSignedCloudinaryRawDownloadUrl(
          program.planPdfPublicId
        );
        if (signedDownloadUrl) {
          upstream = await fetch(signedDownloadUrl, { cache: "no-store" });
        }
      }

      if (!upstream.ok) {
        return NextResponse.json(
          { error: "Unable to retrieve the PDF plan right now." },
          { status: 502 }
        );
      }

      const arrayBuffer = await upstream.arrayBuffer();
      return new NextResponse(arrayBuffer, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": disposition,
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    // 3. External HTTPS URL (e.g. Google Drive) — safe redirect (no SSRF)
    if (pdfUrl.startsWith("https://")) {
      return NextResponse.redirect(normalizeExternalPdfUrl(pdfUrl, preview), 302);
    }

    return NextResponse.json({ error: "Unsupported PDF URL." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load program PDF plan.",
      },
      { status: 500 }
    );
  }
}
