import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models';

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as Partial<ApiError> | undefined;
    if (body?.message) return body.message;
    if (err.status === 0) return 'Cannot reach the server. Is the backend running?';
    if (err.status === 401) return 'Your session has expired. Please log in again.';
    if (err.status === 403) return 'You do not have permission to do that.';
    if (err.status === 404) return 'Not found.';
    if (err.status === 429) return 'Rate limit or plan quota exceeded.';
  }
  return fallback;
}
