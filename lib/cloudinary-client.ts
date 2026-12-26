"use client";

export interface CloudinarySignedParams {
  uploadUrl?: string;
  cloudName?: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType?: "image" | "video" | "raw";
}

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  bytes?: number;
}

function resolveUploadUrl(signed: CloudinarySignedParams): string {
  if (signed.uploadUrl) {
    return signed.uploadUrl;
  }
  if (!signed.cloudName) {
    throw new Error("Missing Cloudinary upload endpoint.");
  }
  const resource = signed.resourceType ?? "image";
  return `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resource}/upload`;
}

/**
 * Uploads a File directly to Cloudinary using server-minted signature params.
 * Uses XHR when an `onProgress` callback is provided, otherwise standard fetch.
 */
export async function uploadToCloudinary(
  file: File,
  signed: CloudinarySignedParams,
  options?: { onProgress?: (percent: number) => void }
): Promise<CloudinaryUploadResult> {
  const uploadUrl = resolveUploadUrl(signed);
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  formData.append("folder", signed.folder);

  if (options?.onProgress) {
    const onProgress = options.onProgress;
    return new Promise<CloudinaryUploadResult>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", uploadUrl);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.min(98, Math.round((event.loaded / event.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            secure_url?: string;
            public_id?: string;
            bytes?: number;
            error?: { message?: string };
          };
          if (
            xhr.status >= 200 &&
            xhr.status < 300 &&
            parsed.secure_url &&
            parsed.public_id
          ) {
            onProgress(100);
            resolve({
              secureUrl: parsed.secure_url,
              publicId: parsed.public_id,
              bytes: parsed.bytes,
            });
          } else {
            reject(
              new Error(parsed.error?.message || "Cloudinary upload failed.")
            );
          }
        } catch {
          reject(new Error("Unexpected response from upload service."));
        }
      };

      xhr.onerror = () => {
        reject(new Error("Network error while uploading file."));
      };

      xhr.send(formData);
    });
  }

  const res = await fetch(uploadUrl, {
    method: "POST",
    body: formData,
  });
  const parsed = (await res.json().catch(() => null)) as {
    secure_url?: string;
    public_id?: string;
    bytes?: number;
    error?: { message?: string };
  } | null;

  if (!res.ok || !parsed?.secure_url) {
    throw new Error(parsed?.error?.message || "Cloudinary upload failed.");
  }

  return {
    secureUrl: parsed.secure_url,
    publicId: parsed.public_id ?? "",
    bytes: parsed.bytes,
  };
}
