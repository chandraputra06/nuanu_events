"use client";

import {
  EVENT_STATUS_STYLE,
  formatEventDate,
  formatRupiah,
  resolveAssetUrl,
} from "@src/lib/utils";
import { EVENT_STATUS_LABEL, type Event } from "@src/types/event";

interface EventTableProps {
  events: Event[];
  loading: boolean;
  hasActiveFilter: boolean;
  deletingId: string | null;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
}

export function EventTable({
  events,
  loading,
  hasActiveFilter,
  deletingId,
  onEdit,
  onDelete,
}: EventTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
          Daftar Event
        </p>
        <span className="text-xs font-medium text-slate-500">
          {loading ? "Memuat..." : `${events.length} event`}
        </span>
      </div>

      {loading ? (
        <div className="px-6 py-14 text-center text-sm text-slate-500">
          Mengambil data dari server...
        </div>
      ) : events.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada event yang cocok.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasActiveFilter
              ? "Coba reset filter atau gunakan category lain."
              : 'Klik tombol "+ Tambah Event" untuk membuat event pertama.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Zone</th>
                <th className="px-5 py-3">Jadwal</th>
                <th className="px-5 py-3 text-right">Harga</th>
                <th className="px-5 py-3 text-right">Kapasitas</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => {
                const thumbnailUrl = resolveAssetUrl(event.image_url);

                return (
                  <tr
                    key={event.id}
                    className="transition-colors hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnailUrl}
                            alt={event.title}
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] font-semibold tracking-wider text-slate-400">
                            IMG
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">
                            {event.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {event.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{event.zone}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatEventDate(event.event_date)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-800">
                      {formatRupiah(event.price)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-600">
                      {event.capacity}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${EVENT_STATUS_STYLE[event.status]}`}
                      >
                        {EVENT_STATUS_LABEL[event.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(event)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(event)}
                          disabled={deletingId === event.id}
                          className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          {deletingId === event.id ? "Hapus..." : "Hapus"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
