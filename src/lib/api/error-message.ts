import type { AxiosError } from 'axios';

type ApiErrorBody = {
  message?: string | string[];
  errors?: string[];
};

/** Turn axios/API failures into text staff can act on (not "status code 400"). */
export function apiErrorMessage(error: unknown, fallback = 'Request failed'): string {
  if (error instanceof Error && error.message && !error.message.startsWith('Request failed with status')) {
    return error.message;
  }
  const axiosErr = error as AxiosError<ApiErrorBody> | undefined;
  const data = axiosErr?.response?.data;
  if (!data) {
    return error instanceof Error ? error.message || fallback : fallback;
  }
  if (Array.isArray(data.message) && data.message.length > 0) {
    return data.message.join(', ');
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (Array.isArray(data.errors) && data.errors[0]) {
    return data.errors[0];
  }
  return fallback;
}