"use client";

import { useEffect, useState, type FormEvent } from "react";
import { EventFormModal } from "@/src/components/EventFormModal";
import { deleteEvent, getEvents } from "@/src/lib/api";
import {
  EVENT_STATUS_STYLE,
  formatEventDate,
  formatRupiah,
} from "@/src/lib/utils";
import {
  EVENT_STATUS_LABEL,
  type Event,
  type EventStatus,
  type GetEventsQuery,
} from "@/src/types/event";

export default function HomePage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryInput, setCategoryInput] = useState("");
  const [appliedCategory, setAppliedCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "0" | "1" | "2">("");
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const query: GetEventsQuery = {};
    if (appliedCategory.trim()) query.category = appliedCategory.trim();
    if (statusFilter !== "") query.status = Number(statusFilter) as EventStatus;

    getEvents(query)
      .then((data) => {
        if (active) {
          setEvents(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data event."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedCategory, statusFilter, reloadTick]);

  function refresh() {
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  }

  function handleFilterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setAppliedCategory(categoryInput.trim());
    setReloadTick((prev) => prev + 1);
  }

  function handleResetFilter() {
    setCategoryInput("");
    setAppliedCategory("");
    setStatusFilter("");
    setLoading(true);
    setReloadTick((prev) => prev + 1);
  }

  function handleOpenCreate() {
    setEditingEvent(null);
    setModalOpen(true);
  }

  function handleOpenEdit(event: Event) {
    setEditingEvent(event);
    setModalOpen(true);
  }

  function handleSaved() {
    setModalOpen(false);
    setEditingEvent(null);
    refresh();
  }

  async function handleDelete(event: Event) {
    const confirmed = window.confirm(
      `Hapus event "${event.title}"? Data akan di-soft-delete di database.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(event.id);
      await deleteEvent(event.id);
      refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus event."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const hasActiveFilter = appliedCategory !== "" || statusFilter !== "";

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Manajemen Event Nuanu
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Terhubung ke API Go Fiber{" "}
              <span className="font-mono text-xs text-slate-600">
                /api/v1/events
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
          >
            + Tambah Event
          </button>
        </header>

        {/* Filter Bar */}
        <form
          onSubmit={handleFilterSubmit}
          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            placeholder="Filter category (exact, mis. Wellness)"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value as "" | "0" | "1" | "2");
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          >
            <option value="">Semua Status</option>
            <option value="0">Draft</option>
            <option value="1">Published</option>
            <option value="2">Cancelled</option>
          </select>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Terapkan
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        </form>

        {/* Error Alert */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Table Card */}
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
                  : "Klik tombol \"+ Tambah Event\" untuk membuat event pertama."}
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
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className="transition-colors hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {event.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {event.category}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {event.zone}
                      </td>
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
                            onClick={() => handleOpenEdit(event)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(event)}
                            disabled={deletingId === event.id}
                            className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            {deletingId === event.id ? "Hapus..." : "Hapus"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {modalOpen && (
        <EventFormModal
          key={editingEvent?.id ?? "create"}
          initialEvent={editingEvent}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </main>
  );
}