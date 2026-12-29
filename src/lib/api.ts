import type {
  ErrorResponse,
  Event,
  EventRequest,
  GetEventsQuery,
  SuccessResponse,
  UploadImageResult,
} from "@src/types/event";

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
} from "@src/types/auth";
import {
  clearTokens,
  emitAuthLogout,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setTokens,
} from "@src/lib/auth-storage";

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1"
).replace(/\/+$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await authFetch(`${BASE_URL}${path}`, {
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

// Lock agar beberapa request 401 bersamaan hanya memicu 1 kali /auth/refresh
let refreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearTokens();
      emitAuthLogout("Sesi berakhir. Silakan login kembali.");
      throw new Error("Refresh token tidak ditemukan.");
    }

    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const json = (await res.json().catch(() => null)) as {
        data?: RefreshTokenResponse;
        message?: string;
      } | null;

      if (!res.ok || !json?.data?.accessToken) {
        throw new Error(json?.message || "Refresh token kedaluwarsa.");
      }

      setAccessToken(json.data.accessToken);
      return json.data.accessToken;
    } catch (err) {
      clearTokens();
      emitAuthLogout("Sesi telah berakhir. Silakan login kembali.");
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 Pengganti fetch() untuk seluruh endpoint terproteksi JWT.
 Otomatis attach Bearer token -> refresh saat 401 -> retry request awal.
 */
async function authFetch(
  input: string,
  init: RequestInit = {},
  isRetry = false
): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(input, { ...init, headers });

  if (response.status === 401 && !isRetry) {
    try {
      const newAccessToken = await refreshAccessToken();
      headers.set("Authorization", `Bearer ${newAccessToken}`);
      return authFetch(input, { ...init, headers }, true);
    } catch {
      return response;
    }
  }

  return response;
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = (await res.json().catch(() => null)) as {
    data?: LoginResponse;
    message?: string;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.message || json?.error || "Login gagal.");
  }

  setTokens(json.data.accessToken, json.data.refreshToken);
  return json.data;
}

export async function logoutApi(): Promise<void> {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await fetch(`${BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearTokens();
  }
}

export async function getMe(): Promise<AuthUser> {
  const res = await authFetch(`${BASE_URL}/auth/me`);
  const json = (await res.json().catch(() => null)) as {
    data?: AuthUser;
    message?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.message || "Gagal memuat profil pengguna.");
  }

  return json.data;
}

function sendUploadXHR(
  file: File,
  accessToken: string | null,
  onProgress?: (percent: number) => void
): Promise<{ status: number; data?: UploadImageResult; message?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("image", file);

    xhr.open("POST", `${BASE_URL}/uploads/image`);
    if (accessToken) {
      xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let json: {
        data?: UploadImageResult;
        message?: string;
        error?: string;
      } | null = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }

      resolve({
        status: xhr.status,
        data: json?.data,
        message: json?.message || json?.error,
      });
    };

    xhr.onerror = () => {
      reject(new Error("Gagal terhubung ke server saat mengunggah gambar."));
    };

    xhr.send(formData);
  });
}

export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadImageResult> {
  let result = await sendUploadXHR(file, getAccessToken(), onProgress);

  if (result.status === 401) {
    const newAccessToken = await refreshAccessToken();
    onProgress?.(0);
    result = await sendUploadXHR(file, newAccessToken, onProgress);
  }

  if (result.status >= 200 && result.status < 300 && result.data) {
    onProgress?.(100);
    return result.data;
  }

  throw new Error(result.message || "Gagal mengunggah gambar.");
}