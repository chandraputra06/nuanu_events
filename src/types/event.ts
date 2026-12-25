export type EventStatus = 0 | 1 | 2;

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  0: "Draft",
  1: "Published",
  2: "Cancelled",
};

export interface Event {
  id: string;
  title: string;
  category: string;
  zone: string;
  price: number;
  capacity: number;
  status: EventStatus;
  image_url: string | null;
  event_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventRequest {
  title: string;
  category: string;
  zone: string;
  price?: number;
  capacity: number;
  status?: EventStatus;
  image_url?: string | null;
  event_date?: string | null;
}

export interface GetEventsQuery {
  category?: string;
  status?: EventStatus;
}

export interface SuccessResponse<T> {
  data: T;
}

export interface UploadImageResult {
  url: string;
  filename: string;
  size: number;
}

export interface ErrorResponse {
  error: string;
  message: string;
}

