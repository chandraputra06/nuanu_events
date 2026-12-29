"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@src/context/AuthContext";
import { deleteEvent, getEvents } from "@src/lib/api";
import type { Event, EventStatus, GetEventsQuery } from "@src/types/event";
import { ErrorAlert } from "@src/views/components/ErrorAlert";
import {
  EventFilterBar,
  type StatusFilterValue,
} from "@src/views/home/components/EventFilterBar";
import { EventFormModal } from "@src/views/home/components/EventFormModal";
import { EventTable } from "@src/views/home/components/EventTable";

export function HomeView() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryInput, setCategoryInput] = useState("");
  const [appliedCategory, setAppliedCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("");
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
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
  }, [user, appliedCategory, statusFilter, reloadTick]);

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

  function handleStatusFilterChange(value: StatusFilterValue) {
    setLoading(true);
    setStatusFilter(value);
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
      setError(err instanceof Error ? err.message : "Gagal menghapus event.");
    } finally {
      setDeletingId(null);
    }
  }

  const hasActiveFilter = appliedCategory !== "" || statusFilter !== "";

  if (authLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Memuat halaman...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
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
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">
              {user.name} ({user.role})
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
            >
              + Tambah Event
            </button>
          </div>
        </header>

        <EventFilterBar
          categoryInput={categoryInput}
          statusFilter={statusFilter}
          hasActiveFilter={hasActiveFilter}
          onCategoryInputChange={setCategoryInput}
          onStatusFilterChange={handleStatusFilterChange}
          onSubmit={handleFilterSubmit}
          onReset={handleResetFilter}
        />

        {error && <ErrorAlert message={error} />}

        <EventTable
          events={events}
          loading={loading}
          hasActiveFilter={hasActiveFilter}
          deletingId={deletingId}
          onEdit={handleOpenEdit}
          onDelete={handleDelete}
        />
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
