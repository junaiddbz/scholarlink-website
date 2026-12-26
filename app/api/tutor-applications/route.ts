import { NextRequest, NextResponse } from "next/server";
import { verifyGoogleUserToken } from "@/lib/admin-auth";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  createTutorApplication,
  findLatestApplicationByEmail,
  findTutorByAccountEmail,
  getTutorHiringConfig,
} from "@/lib/catalog-store";
import { isTrustedCloudinaryUrl } from "@/lib/cloudinary";
import type { TutorGender } from "@/lib/tutors";

function cleanString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLen);
}

function cleanList(value: unknown, maxItems = 12, maxLen = 60): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const cleaned = entry.trim().slice(0, maxLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanHttpsUrl(value: unknown): string | null {
  const raw = cleanString(value, 500);
  if (!raw) {
    return null;
  }
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (!parsed.hostname.includes(".")) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function countDigits(raw: string): number {
  return raw.replace(/[^\d]/g, "").length;
}

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await verifyGoogleUserToken(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const normalizedEmail = user.email.trim().toLowerCase();
    const [existingApplication, existingTutor] = await Promise.all([
      findLatestApplicationByEmail(normalizedEmail),
      findTutorByAccountEmail(normalizedEmail),
    ]);

    return NextResponse.json({
      email: normalizedEmail,
      isAlreadyTutor: Boolean(existingTutor),
      existingApplication: existingApplication
        ? {
            id: existingApplication.id,
            status: existingApplication.status,
            fullName: existingApplication.fullName,
            submittedAt: existingApplication.submittedAt,
          }
        : null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to check application status." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "tutor-applications",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  let user;
  try {
    user = await verifyGoogleUserToken(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const normalizedEmail = user.email.trim().toLowerCase();

    const [hiringConfig, existingTutor, existing] = await Promise.all([
      getTutorHiringConfig().catch(() => ({ isHiring: true })),
      findTutorByAccountEmail(normalizedEmail),
      findLatestApplicationByEmail(normalizedEmail),
    ]);

    if (!hiringConfig.isHiring) {
      return NextResponse.json(
        {
          error:
            "Tutor applications are currently paused. Please check back soon or reach out to our academic desk.",
        },
        { status: 403 }
      );
    }

    if (existingTutor) {
      return NextResponse.json(
        {
          error:
            "This Google account is already registered as a Scholarlink tutor. Please use the Tutor Portal instead.",
        },
        { status: 409 }
      );
    }

    if (
      existing &&
      (existing.status === "new" ||
        existing.status === "shortlisted" ||
        existing.status === "interviewed" ||
        existing.status === "hired")
    ) {
      return NextResponse.json(
        {
          error:
            existing.status === "hired"
              ? "Your application has already been approved! Please check WhatsApp or sign in to the Tutor Portal."
              : "We already have an active tutor application under this Google account. Our academic team will contact you on WhatsApp soon.",
        },
        { status: 409 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;

    const fullName = cleanString(body.fullName, 100);
    const whatsapp = cleanString(body.whatsapp, 40);
    const degree = cleanString(body.degree, 140);
    const bio = cleanString(body.bio, 1200);
    const subjects = cleanList(body.subjects, 12, 60);
    const languages = cleanList(body.languages, 8, 40);

    if (!fullName || !whatsapp || !degree || !bio || subjects.length === 0) {
      return NextResponse.json(
        {
          error:
            "Full name, WhatsApp number, qualification, at least one subject, and a short teaching bio are required.",
        },
        { status: 400 }
      );
    }

    if (countDigits(whatsapp) < 8) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid WhatsApp number including country code (at least 8 digits).",
        },
        { status: 400 }
      );
    }

    if (bio.length < 30) {
      return NextResponse.json(
        {
          error:
            "Please write at least 30 characters about your teaching background and approach.",
        },
        { status: 400 }
      );
    }

    if (languages.length === 0) {
      return NextResponse.json(
        { error: "Please enter at least one teaching language (e.g., English, Urdu)." },
        { status: 400 }
      );
    }

    const resumeRaw = cleanString(body.resumeUrl, 500);
    const resumeUrl = resumeRaw ? cleanHttpsUrl(resumeRaw) : null;
    if (!resumeUrl) {
      return NextResponse.json(
        {
          error:
            "A CV / Resume document upload or valid CV / LinkedIn link is required to apply.",
        },
        { status: 400 }
      );
    }

    const isUploadedCv = isTrustedCloudinaryUrl(resumeUrl);
    const resumeFileName = isUploadedCv ? cleanString(body.resumeFileName, 140) : null;
    const resumePublicId = isUploadedCv ? cleanString(body.resumePublicId, 240) : null;
    const resumeResourceType: "raw" | "image" | null = isUploadedCv
      ? body.resumeResourceType === "image"
        ? "image"
        : "raw"
      : null;

    const demoVideoRaw = cleanString(body.demoVideoUrl, 500);
    const demoVideoUrl = demoVideoRaw ? cleanHttpsUrl(demoVideoRaw) : null;
    if (demoVideoRaw && !demoVideoUrl) {
      return NextResponse.json(
        { error: "Demo video link must be a valid URL (e.g., youtube.com/...)." },
        { status: 400 }
      );
    }

    const rawExp = body.experienceYears;
    const experienceYears =
      typeof rawExp === "number" && Number.isFinite(rawExp) && rawExp >= 0 && rawExp <= 60
        ? Math.round(rawExp)
        : null;

    const gender: TutorGender = body.gender === "male" ? "male" : "female";

    const created = await createTutorApplication({
      applicantUid: user.uid,
      googleEmail: normalizedEmail,
      fullName,
      whatsapp,
      cityCountry: cleanString(body.cityCountry, 100),
      timezone: cleanString(body.timezone, 60),
      gender,
      degree,
      experienceYears,
      subjects,
      curricula: [],
      languages,
      availability: cleanString(body.availability, 160),
      bio,
      demoVideoUrl,
      resumeUrl,
      resumeFileName,
      resumePublicId,
      resumeResourceType,
      referredBy: cleanString(body.referredBy, 100),
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit application." },
      { status: 500 }
    );
  }
}
