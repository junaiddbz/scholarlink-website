import crypto from "node:crypto";
import type { ReviewMediaType } from "@/lib/reviews";

export const REVIEW_UPLOAD_FOLDER = "scholarlink/reviews";
export const TUTOR_UPLOAD_FOLDER = "scholarlink/tutors";
export const TUTOR_CV_UPLOAD_FOLDER = "scholarlink/tutor-cvs";
export const COURSE_PLAN_UPLOAD_FOLDER = "scholarlink/course-plans";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB

function getCloudinaryCredentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";
  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(cloudName && apiKey && apiSecret);
}

function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string) {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${serialized}${apiSecret}`)
    .digest("hex");
}

export function createSignedReviewUpload(
  resourceType: "image" | "video",
  folder: string = REVIEW_UPLOAD_FOLDER
) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary media upload is not configured yet.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };

  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    maxBytes: resourceType === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES,
  };
}

export function createSignedTutorCvUpload(
  resourceType: "raw" | "image" = "raw",
  folder: string = TUTOR_CV_UPLOAD_FOLDER
) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary document upload is not configured yet.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };

  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    maxBytes: resourceType === "raw" ? MAX_PDF_BYTES : MAX_PHOTO_BYTES,
  };
}

export function createSignedCoursePlanUpload(
  folder: string = COURSE_PLAN_UPLOAD_FOLDER
) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary media upload is not configured yet.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };

  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType: "raw" as const,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
    maxBytes: MAX_PDF_BYTES,
  };
}

export function createSignedCloudinaryRawDownloadUrl(publicId: string): string | null {
  const trimmed = publicId.trim();
  if (!trimmed) {
    return null;
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const expiresAt = timestamp + 300;
  const paramsToSign: Record<string, string | number> = {
    expires_at: expiresAt,
    public_id: trimmed,
    timestamp,
    type: "upload",
  };
  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  const query = new URLSearchParams({
    api_key: apiKey,
    expires_at: String(expiresAt),
    public_id: trimmed,
    signature,
    timestamp: String(timestamp),
    type: "upload",
  });

  return `https://api.cloudinary.com/v1_1/${cloudName}/raw/download?${query.toString()}`;
}

export async function destroyCloudinaryAsset(
  publicId?: string | null,
  mediaType?: ReviewMediaType
) {
  if (!publicId || !mediaType || mediaType === "none") {
    return false;
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }

  const resourceType = mediaType === "video" ? "video" : "image";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    apiSecret
  );

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );
    return response.ok;
  } catch {
    return false;
  }
}

export async function destroyCloudinaryRawAsset(publicId?: string | null) {
  if (!publicId?.trim()) {
    return false;
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId.trim(), timestamp },
    apiSecret
  );

  const form = new URLSearchParams({
    public_id: publicId.trim(),
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/raw/destroy`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );
    return response.ok;
  } catch {
    return false;
  }
}

export function isTrustedCloudinaryUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") {
      return false;
    }
    const { cloudName } = getCloudinaryCredentials();
    if (cloudName && !parsed.pathname.startsWith(`/${cloudName}/`)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isAllowedCoursePlanUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  if (trimmed.startsWith("/assets/")) {
    return !trimmed.includes("..");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidYouTubeUrl(value: string) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "youtu.be" ||
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    );
  } catch {
    return false;
  }
}

export function isAllowedReviewMediaUrl(value: string, mediaType: ReviewMediaType) {
  if (mediaType === "none") {
    return true;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") {
      return false;
    }

    if (isTrustedCloudinaryUrl(value)) {
      return true;
    }

    // Allow YouTube/Shorts for video testimonials
    if (mediaType === "video" && isValidYouTubeUrl(value)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}
