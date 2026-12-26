import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  createSignedCloudinaryRawDownloadUrl,
  isTrustedCloudinaryUrl,
} from "@/lib/cloudinary";
import { getTutorApplicationById } from "@/lib/catalog-store";

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 80) || "Scholarlink-Applicant-CV.pdf";
}

function guessContentType(filename: string, upstreamHeader: string | null): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".doc")) return "application/msword";
  return upstreamHeader || "application/octet-stream";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const app = await getTutorApplicationById(id?.trim() ?? "");
    if (!app || !app.resumeUrl?.trim()) {
      return NextResponse.json(
        { error: "No CV or resume is attached to this application." },
        { status: 404 }
      );
    }

    const resumeUrl = app.resumeUrl.trim();
    const download = request.nextUrl.searchParams.get("download") === "1";

    if (isTrustedCloudinaryUrl(resumeUrl)) {
      let upstream = await fetch(resumeUrl, { cache: "no-store" });
      if (!upstream.ok && app.resumePublicId && app.resumeResourceType !== "image") {
        const signedUrl = createSignedCloudinaryRawDownloadUrl(app.resumePublicId);
        if (signedUrl) {
          upstream = await fetch(signedUrl, { cache: "no-store" });
        }
      }

      if (!upstream.ok) {
        return NextResponse.json(
          { error: "Unable to retrieve the uploaded CV right now." },
          { status: 502 }
        );
      }

      const fallbackName = `${app.fullName.replace(/[^a-zA-Z0-9]+/g, "-")}-CV${
        app.resumeResourceType === "image" ? ".jpg" : ".pdf"
      }`;
      const filename = sanitizeFilename(app.resumeFileName || fallbackName);
      const contentType = guessContentType(
        filename,
        upstream.headers.get("content-type")
      );
      const isInlineable =
        contentType === "application/pdf" || contentType.startsWith("image/");
      const disposition = `${
        download || !isInlineable ? "attachment" : "inline"
      }; filename="${filename}"`;

      const arrayBuffer = await upstream.arrayBuffer();
      return new NextResponse(arrayBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": disposition,
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    if (/^https?:\/\//i.test(resumeUrl)) {
      return NextResponse.redirect(resumeUrl, 302);
    }

    return NextResponse.json({ error: "Unsupported CV URL." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load CV." },
      { status: 500 }
    );
  }
}
