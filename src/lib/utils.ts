import type { EventStatus } from "@src/types/event";

export const EVENT_STATUS_STYLE: Record<EventStatus, string> = {
  0: "bg-slate-100 text-slate-700 border-slate-200",
  1: "bg-emerald-50 text-emerald-700 border-emerald-200",
  2: "bg-rose-50 text-rose-700 border-rose-200",
};

export function formatRupiah(amount: number): string {
  if (amount === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEventDate(iso: string | null): string {
  if (!iso) return "Belum dijadwalkan";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Mengubah RFC3339 dari Go ke format YYYY-MM-DDTHH:mm (waktu lokal browser)
export function toDateTimeLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Mengubah nilai input datetime-local kembali ke RFC3339 (atau null jika kosong)
export function toRFC3339OrNull(localValue: string): string | null {
  if (!localValue) return null;
  const d = new Date(localValue);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

//menggabungkan file "/uploads/" dari go dengan origin backend.
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;

  const origin = new URL(API_BASE_URL).origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

// ngubah ukuran byte menjadi format yang mudah dibaca (B, KB, MB)
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}