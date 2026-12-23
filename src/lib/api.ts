import type { ApiResponse, CreateItemPayload, Item, ItemStatus } from '../types';
import { normalizeItem } from './utils';

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';

export const isApiConfigured = Boolean(API_URL);

export class ApiError extends Error {
  isNetwork: boolean;
  isAborted: boolean;

  constructor(message: string, options?: { isNetwork?: boolean; isAborted?: boolean }) {
    super(message);
    this.name = 'ApiError';
    this.isNetwork = Boolean(options?.isNetwork);
    this.isAborted = Boolean(options?.isAborted);
  }
}

async function postApi(payload: Record<string, unknown>, signal?: AbortSignal): Promise<ApiResponse> {
  if (!API_URL) {
    throw new ApiError('API URL is not configured. Set VITE_API_URL in your environment.');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('You appear to be offline. Check your connection and try again.', {
      isNetwork: true,
    });
  }

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        // text/plain avoids CORS preflight on Google Apps Script Web Apps
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request cancelled.', { isAborted: true });
    }
    throw new ApiError('Could not reach the server. Check your connection and try again.', {
      isNetwork: true,
    });
  }

  if (!res.ok) {
    throw new ApiError(`Server responded with an error (${res.status}). Please try again.`);
  }

  let data: ApiResponse;
  try {
    data = (await res.json()) as ApiResponse;
  } catch {
    throw new ApiError('Received an unexpected response from the server. Check VITE_API_URL deployment.');
  }

  if (!data || typeof data !== 'object') {
    throw new ApiError('Invalid response received from the server.');
  }

  if (!data.ok) {
    throw new ApiError(data.error || 'Something went wrong. Please try again.');
  }

  return data;
}

export async function loginStudent(studentId: string): Promise<{ isAdmin: boolean }> {
  const data = await postApi({ action: 'login', studentId });
  return { isAdmin: Boolean(data.isAdmin) };
}

export async function fetchItems(studentId: string, signal?: AbortSignal): Promise<Item[]> {
  const data = await postApi({ action: 'list', studentId }, signal);
  return Array.isArray(data.items) ? data.items.map(normalizeItem) : [];
}

export async function createItem(studentId: string, payload: CreateItemPayload): Promise<void> {
  await postApi({
    action: 'create',
    studentId,
    ...payload,
  });
}

export async function toggleLike(studentId: string, id: string): Promise<void> {
  await postApi({ action: 'like', studentId, id });
}

export async function addComment(
  studentId: string,
  id: string,
  name: string,
  text: string
): Promise<void> {
  await postApi({ action: 'comment', studentId, id, name, text });
}

export async function reportItem(studentId: string, id: string): Promise<void> {
  await postApi({ action: 'report', studentId, id });
}

export async function resolveItem(studentId: string, id: string, pin: string): Promise<void> {
  await postApi({ action: 'resolve', studentId, id, pin });
}

export async function notifyPoster(
  studentId: string,
  id: string,
  name: string,
  email: string,
  text: string
): Promise<void> {
  await postApi({ action: 'notify', studentId, id, name, email, text });
}

export async function adminFetchItems(key: string, signal?: AbortSignal): Promise<Item[]> {
  const data = await postApi({ action: 'adminList', key }, signal);
  return Array.isArray(data.items) ? data.items.map(normalizeItem) : [];
}

export async function adminUpdateStatus(key: string, id: string, status: ItemStatus): Promise<void> {
  await postApi({ action: 'adminStatus', key, id, status });
}

export async function adminDeleteItem(key: string, id: string): Promise<void> {
  await postApi({ action: 'adminDelete', key, id });
}

export async function adminDeleteComment(key: string, id: string): Promise<void> {
  await postApi({ action: 'adminDeleteComment', key, id });
}
