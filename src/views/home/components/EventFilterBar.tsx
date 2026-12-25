"use client";

import type { FormEvent } from "react";

export type StatusFilterValue = "" | "0" | "1" | "2";

interface EventFilterBarProps {
  categoryInput: string;
  statusFilter: StatusFilterValue;
  hasActiveFilter: boolean;
  onCategoryInputChange: (value: string) => void;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}

export function EventFilterBar({
  categoryInput,
  statusFilter,
  hasActiveFilter,
  onCategoryInputChange,
  onStatusFilterChange,
  onSubmit,
  onReset,
}: EventFilterBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
    >
      <input
        type="text"
        value={categoryInput}
        onChange={(e) => onCategoryInputChange(e.target.value)}
        placeholder="Filter category (exact, mis. Wellness)"
        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
      />

      <select
        value={statusFilter}
        onChange={(e) =>
          onStatusFilterChange(e.target.value as StatusFilterValue)
        }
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
            onClick={onReset}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </div>
    </form>
  );
}
