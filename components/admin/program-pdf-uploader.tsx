"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { uploadToCloudinary } from "@/lib/cloudinary-client";
import { formatFileSize } from "@/lib/programs";

interface SignedUploadResponse {
  ok: boolean;
  data: {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
    resourceType: "raw";
    uploadUrl: string;
    maxBytes: number;
  };
}

export interface ProgramPdfState {
  planPdfUrl: string;
  planPdfPublicId: string;
  planPdfName: string;
  planPdfSizeBytes?: number;
  planPdfLabel: string;
}

interface ProgramPdfUploaderProps {
  programId: string;
  pdf: ProgramPdfState;
  onChange: (patch: Partial<ProgramPdfState>) => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

export function ProgramPdfUploader({
  programId,
  pdf,
  onChange,
  onNotifySuccess,
  onNotifyError,
}: ProgramPdfUploaderProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const hasPdf = Boolean(pdf.planPdfUrl.trim());
  const pdfSizeLabel = formatFileSize(pdf.planPdfSizeBytes);

  const handlePdfFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      onNotifyError("Please select a valid .pdf file.");
      return;
    }

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      onNotifyError("PDF plan must be 10 MB or smaller.");
      return;
    }

    setUploadingPdf(true);
    try {
      const signed = await adminFetch<SignedUploadResponse>(
        "/api/admin/sign-upload",
        {
          method: "POST",
          body: JSON.stringify({ kind: "course-plan" }),
        }
      );

      const uploaded = await uploadToCloudinary(file, {
        uploadUrl: signed.data.uploadUrl,
        apiKey: signed.data.apiKey,
        timestamp: signed.data.timestamp,
        signature: signed.data.signature,
        folder: signed.data.folder,
      });

      onChange({
        planPdfUrl: uploaded.secureUrl,
        planPdfPublicId: uploaded.publicId,
        planPdfName: file.name,
        planPdfSizeBytes: uploaded.bytes ?? file.size,
      });
      setShowUrlInput(false);
      onNotifySuccess(
        `Uploaded "${file.name}" (${formatFileSize(file.size) ?? "PDF"}).`
      );
    } catch (err) {
      onNotifyError(
        err instanceof Error ? err.message : "Failed to upload program PDF plan."
      );
    } finally {
      setUploadingPdf(false);
    }
  };

  const clearPdf = () => {
    onChange({
      planPdfUrl: "",
      planPdfPublicId: "",
      planPdfName: "",
      planPdfSizeBytes: undefined,
      planPdfLabel: "",
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-primary/15 bg-primary/5 p-4 dark:border-accent/25 dark:bg-accent/10">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
            Downloadable Program Plan (PDF)
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Attach a full syllabus or outline PDF. Visitors get a clean branded download right inside the modal.
          </p>
        </div>
      </div>

      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => void handlePdfFileSelected(e)}
        className="hidden"
      />

      {hasPdf ? (
        <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-white/10 dark:bg-[#111115]">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-primary dark:text-white">
                  {pdf.planPdfName || "Attached Program Plan PDF"}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {pdfSizeLabel ? `PDF · ${pdfSizeLabel}` : pdf.planPdfUrl}
                </p>
              </div>
            </div>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Custom PDF Headline (Optional)
            </label>
            <input
              className="form-field w-full py-2 text-xs"
              placeholder="e.g., 8-Week IELTS Syllabus & Band Rubric"
              value={pdf.planPdfLabel}
              onChange={(e) => onChange({ planPdfLabel: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={
                programId
                  ? `/api/programs/${encodeURIComponent(programId)}/plan?preview=1`
                  : pdf.planPdfUrl
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-primary dark:border-white/15 dark:text-slate-200"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Preview</span>
            </a>
            <button
              type="button"
              disabled={uploadingPdf}
              onClick={() => pdfInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-primary disabled:opacity-50 dark:border-white/15 dark:text-slate-200"
            >
              {uploadingPdf ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              <span>{uploadingPdf ? "Uploading..." : "Replace PDF"}</span>
            </button>
            <button
              type="button"
              onClick={clearPdf}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-700 dark:border-red-500/35 dark:text-red-300"
            >
              <Trash2 className="h-3 w-3" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploadingPdf}
              onClick={() => pdfInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
            >
              {uploadingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>
                {uploadingPdf ? "Uploading PDF..." : "Upload PDF Plan (Max 10 MB)"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-200"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>{showUrlInput ? "Hide URL" : "Paste PDF Link"}</span>
            </button>
          </div>

          {showUrlInput ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#111115]">
              <input
                className="form-field w-full text-xs"
                placeholder="https://drive.google.com/file/d/... or /assets/docs/..."
                value={pdf.planPdfUrl}
                onChange={(e) =>
                  onChange({
                    planPdfUrl: e.target.value,
                    planPdfPublicId: "",
                    planPdfSizeBytes: undefined,
                  })
                }
              />
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Supports Google Drive PDF share links, direct HTTPS PDFs, or local `/assets/docs/` paths.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
