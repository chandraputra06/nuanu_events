"use client";

import { useState, type FormEvent } from "react";
import { createEvent, updateEvent } from "@src/lib/api";
import { toDateTimeLocalInput, toRFC3339OrNull } from "@src/lib/utils";
import type { Event, EventRequest, EventStatus } from "@src/types/event";
import { ErrorAlert } from "@src/views/components/ErrorAlert";
import { ImageUploadField } from "@src/views/components/ImageUploadField";

interface EventFormModalProps {
  initialEvent: Event | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EventFormModal({
  initialEvent,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEdit = initialEvent !== null;

  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [category, setCategory] = useState(initialEvent?.category ?? "");
  const [zone, setZone] = useState(initialEvent?.zone ?? "");
  const [price, setPrice] = useState(String(initialEvent?.price ?? 0));
  const [capacity, setCapacity] = useState(
    String(initialEvent?.capacity ?? 10)
  );
  const [status, setStatus] = useState<EventStatus>(initialEvent?.status ?? 0);
  const [imageUrl, setImageUrl] = useState<string | null> (initialEvent?.image_url ?? null);
  const [eventDate, setEventDate] = useState(
    toDateTimeLocalInput(initialEvent?.event_date ?? null)
  );

  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();
    const trimmedZone = zone.trim();
    const parsedPrice = price.trim() === "" ? 0 : Number(price);
    const parsedCapacity = Number(capacity);

    if (!trimmedTitle || !trimmedCategory || !trimmedZone) {
      setFormError("Title, category, dan zone wajib diisi.");
      return;
    }
    if (
      trimmedTitle.length > 150 ||
      trimmedCategory.length > 150 ||
      trimmedZone.length > 100
    ) {
      setFormError(
        "Panjang title/category maksimal 150 karakter dan zone maksimal 100 karakter."
      );
      return;
    }
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setFormError("Capacity harus bilangan bulat minimal 1.");
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setFormError("Price harus bilangan bulat dan tidak boleh negatif.");
      return;
    }

    const payload: EventRequest = {
      title: trimmedTitle,
      category: trimmedCategory,
      zone: trimmedZone,
      price: parsedPrice,
      capacity: parsedCapacity,
      status,
      image_url: imageUrl,
      event_date: toRFC3339OrNull(eventDate),
    };

    try {
      setSubmitting(true);
      if (isEdit && initialEvent) {
        await updateEvent(initialEvent.id, payload);
      } else {
        await createEvent(payload);
      }
      onSaved();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan data event."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isEdit ? "Edit Event" : "Tambah Event Baru"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || uploadingImage}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            Tutup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {formError && <ErrorAlert message={formError} compact />}

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
              placeholder="Contoh: Sunset Sound Healing"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
                Category *
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                maxLength={150}
                placeholder="Music / Wellness"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
                Zone *
              </label>
              <input
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                maxLength={100}
                placeholder="Amphitheater / Beach"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
                Price (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
                Capacity *
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(Number(e.target.value) as EventStatus)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                <option value={0}>Draft</option>
                <option value={1}>Published</option>
                <option value={2}>Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-600">
              Event Date (Opsional)
            </label>
            <input
              type="datetime-local"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
            <p className="mt-1 text-xs text-slate-400">
              Kosongkan jika belum ada jadwal (tersimpan sebagai null di DB).
            </p>
          </div>

          <ImageUploadField
            value={imageUrl}
            onChange={setImageUrl}
            onUploadingChange={setUploadingImage}
            disabled={submitting}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || uploadingImage}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {uploadingImage
                ? "Mengunggah gambar..."
                : submitting
                  ? "Menyimpan..."
                  : isEdit
                    ? "Simpan Perubahan"
                    : "Buat Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
