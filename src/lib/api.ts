import type {
  ErrorResponse,
  Event,
  EventRequest,
  GetEventsQuery,
  SuccessResponse,
} from "@src/types/event";

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1"
).replace(/\/+$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const err = json as ErrorResponse | null;
    throw new Error(
      err?.message || err?.error || `Request gagal (${res.status})`
    );
  }

  return (json as SuccessResponse<T> | null)?.data as T;
}

export async function getEvents(query?: GetEventsQuery): Promise<Event[]> {
  const params = new URLSearchParams();
  if (query?.category) params.set("category", query.category);
  // Cek !== undefined supaya status 0 (Draft) tetap terkirim ke backend
  if (query?.status !== undefined) params.set("status", String(query.status));

  const qs = params.toString();
  const data = await request<Event[] | null>(`/events${qs ? `?${qs}` : ""}`);
  return data ?? [];
}

export function getEventById(id: string): Promise<Event> {
  return request<Event>(`/events/${id}`);
}

export function createEvent(payload: EventRequest): Promise<Event> {
  return request<Event>("/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateEvent(id: string, payload: EventRequest): Promise<Event> {
  return request<Event>(`/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id: string): Promise<Event> {
  return request<Event>(`/events/${id}`, {
    method: "DELETE",
  });
}