"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { uploadImage } from "@src/lib/api";
import { formatFileSize, resolveAssetUrl } from "@src/lib/utils";
import type { UploadImageResult } from "@src/types/event";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ImageUploadFieldProps {
  value: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
}

export function ImageUploadField({
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [status, setStatus] = useState<
    "idle" | "uploading" | "success" | "error"
  >(value ? "success" : "idle");
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<UploadImageResult | null>(
    null,
  );
  const [isDragging, setIsDragging] = useState(false);

  // Bersihkan blob URL preview dari memori saat unmount atau diganti
  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  function validateFile(file: File): string | null {
    if (file.size === 0) {
      return "File gambar tidak boleh kosong.";
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return "Format tidak didukung. Pilih file JPG, PNG, atau WEBP.";
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return `Ukuran file terlalu besar (${formatFileSize(file.size)}). Maksimal 2 MB.`;
    }
    return null;
  }

  async function processFile(file: File) {
    setErrorMsg(null);

    // validate di sisi client
    const validationError = validateFile(file);
    if (validationError) {
      setStatus("error");
      setErrorMsg(validationError);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    // create preview lokal & mulai upload
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    setProgress(0);
    setStatus("uploading");
    onUploadingChange?.(true);

    try {
      const result = await uploadImage(file, (pct) => setProgress(pct));
      setUploadResult(result);
      setStatus("success");
      onChange(result.url);
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengunggah gambar.",
      );
      setLocalPreview(null);
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      onUploadingChange?.(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDragEnter(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && status !== "uploading") setIsDragging(true);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && status !== "uploading") {
      e.dataTransfer.dropEffect = "copy";
      if (!isDragging) setIsDragging(true);
    }
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    // Hanya matikan status dragging jika kursor benar-benar keluar dari kotak
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || status === "uploading") return;

    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  function handleRemove() {
    setLocalPreview(null);
    setUploadResult(null);
    setProgress(0);
    setErrorMsg(null);
    setStatus("idle");
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const displayImage = localPreview ?? resolveAssetUrl(value);
  const isUploading = status === "uploading";

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium uppercase tracking-wide text-slate-600">
        Poster Event (Opsional)
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        className="hidden"
      />

      {/* State 1: Belum ada gambar & tidak sedang upload */}
      {!displayImage && !isUploading && (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition 
            ${isDragging ? "border-slate-400 bg-slate-50 hover:border-slate-500 hover:bg-slate-100" : "border-slate-300 bg-slate-50/70 hover:border-slate-500 hover:bg-slate-50"}
            ${disabled ? "pointer-events-none opacity-50" : ""}`}
        >
          <span className="pointer-events-none text-sm font-medium text-slate-700">
            {isDragging
              ? "Lepas gambar di sini"
              : "Klik untuk pilih atau tarik gambar ke sini"}
          </span>
          <span className="pointer-events-none mt-1 text-xs text-slate-500">
            JPG, PNG, atau WEBP — Maksimal 2 MB
          </span>
        </div>
      )}

      {/* State 2: Sedang upload (Progress Bar) */}
      {isUploading && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center gap-3">
            {displayImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayImage}
                alt="Preview upload"
                className="h-12 w-12 rounded-lg object-cover opacity-70"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>Mengunggah poster...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* State 3: Result (bisa klik Ganti atau langsung drag-and-drop untuk menimpa) */}
      {displayImage && !isUploading && (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative flex items-center gap-3.5 rounded-xl border p-3 transition ${
            isDragging
              ? "border-dashed border-slate-900 bg-slate-100"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayImage}
            alt="Poster event"
            className="pointer-events-none h-16 w-16 shrink-0 rounded-lg border border-slate-100 object-cover"
          />

          <div className="pointer-events-none min-w-0 flex-1">
            {isDragging ? (
              <p className="text-sm font-medium text-slate-800">
                Lepas di sini untuk mengganti poster
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    {uploadResult ? "Upload berhasil" : "Poster tersimpan"}
                  </span>
                  {uploadResult && (
                    <span className="text-xs text-slate-500">
                      {formatFileSize(uploadResult.size)}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate font-mono text-xs text-slate-600">
                  {uploadResult?.filename ?? value}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Tarik gambar baru ke sini atau klik Ganti
                </p>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Ganti
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled}
              className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              Hapus
            </button>
          </div>
        </div>
      )}

      {/* State Error Validasi / Upload */}
      {errorMsg && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
