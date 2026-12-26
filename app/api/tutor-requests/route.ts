import { NextRequest, NextResponse } from "next/server";
import { createTutorRequest } from "@/lib/catalog-store";
import { findCountryByCodeOrName } from "@/lib/countries";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  COURSE_APPLICATION_TRACK,
  isCurriculumOptional,
  isValidEmail,
  isValidPhone,
} from "@/lib/tutor-request";

function clean(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, "").trim().slice(0, maxLen);
}

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "tutor-requests-submit",
    limit: 8,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Silent honeypot
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        id: "ok",
        referenceCode: "SL-0000",
      });
    }

    const studentName = clean(body.studentName, 80);
    const studentAge = clean(body.studentAge, 16) || null;
    const currentGrade = clean(body.currentGrade, 60);
    const rawCurriculum = clean(body.schoolCurriculum, 80);
    const programType = clean(body.programType, 24).toLowerCase() || null;
    const isCourseEnrollment = programType === "course";

    const targetSubjects = Array.isArray(body.targetSubjects)
      ? body.targetSubjects
          .map((item) => clean(item, 100))
          .filter(Boolean)
          .slice(0, 15)
      : [];

    const guardianName = clean(body.guardianName, 80);
    const relation = clean(body.relation, 32) || "Parent";
    const guardianPhone = clean(body.guardianPhone, 32);
    const guardianEmail = clean(body.guardianEmail, 120);
    const rawCountry = clean(body.country, 64);
    const country = findCountryByCodeOrName(rawCountry) || rawCountry;
    const timezone = clean(body.timezone, 40);
    const preferredSchedule = clean(body.preferredSchedule, 40);
    const goals = clean(body.goals, 800) || null;

    if (studentName.length < 2) {
      return NextResponse.json(
        { error: "Please enter the student's name." },
        { status: 400 }
      );
    }
    if (!currentGrade) {
      return NextResponse.json(
        { error: "Please select a grade or level." },
        { status: 400 }
      );
    }

    const curriculumOptional = isCurriculumOptional(
      currentGrade,
      isCourseEnrollment
    );
    if (!curriculumOptional && !rawCurriculum) {
      return NextResponse.json(
        { error: "Please select a curriculum or track." },
        { status: 400 }
      );
    }

    const schoolCurriculum =
      rawCurriculum && rawCurriculum !== COURSE_APPLICATION_TRACK
        ? rawCurriculum
        : null;

    if (targetSubjects.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one subject or course." },
        { status: 400 }
      );
    }
    if (guardianName.length < 2) {
      return NextResponse.json(
        { error: "Please enter a contact name." },
        { status: 400 }
      );
    }
    if (!isValidPhone(guardianPhone)) {
      return NextResponse.json(
        { error: "Please enter a valid WhatsApp or phone number." },
        { status: 400 }
      );
    }
    if (!isValidEmail(guardianEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!country) {
      return NextResponse.json(
        { error: "Please select your country." },
        { status: 400 }
      );
    }
    if (!timezone) {
      return NextResponse.json(
        { error: "Please select your timezone." },
        { status: 400 }
      );
    }
    if (!preferredSchedule) {
      return NextResponse.json(
        { error: "Please pick a preferred class schedule." },
        { status: 400 }
      );
    }

    const created = await createTutorRequest({
      studentName,
      studentAge,
      currentGrade,
      schoolCurriculum,
      targetSubjects,
      guardianName,
      relation,
      guardianPhone,
      guardianEmail,
      country,
      timezone,
      preferredSchedule,
      goals,
      source: clean(body.source, 64) || null,
      sourceCourseId: clean(body.sourceCourseId, 80) || null,
      sourceCourseTitle: clean(body.sourceCourseTitle, 120) || null,
      programType,
      preferredTutorId: clean(body.preferredTutorId, 80) || null,
      preferredTutorName: clean(body.preferredTutorName, 100) || null,
    });

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        referenceCode: created.referenceCode,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not submit your request. Please try again.",
      },
      { status: 500 }
    );
  }
}
