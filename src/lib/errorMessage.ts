import { ApiError } from '@/lib/apiClient';

// Pulls a user-facing message out of a thrown error. ApiError already carries
// the server's message (falling back to the HTTP status text) — reuse it
// instead of showing a generic toast whenever we have something more useful.
// When the server responded with field-level validation errors, surface the
// first one instead of the generic "The given data was invalid" message.
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    if (error.errors) {
      const firstField = Object.values(error.errors)[0];
      if (firstField && firstField.length > 0) return firstField[0];
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
