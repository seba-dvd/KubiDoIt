import { parseAuthRedirect } from '@kubidoit/shared';

/**
 * The error from an email link (expired or already used), read once when the app loads,
 * before the router moves to another page and the address loses its `#error=…`.
 * The tokens of a valid link are handled by the Supabase client itself (`detectSessionInUrl`).
 */
const initial = typeof window === 'undefined' ? null : parseAuthRedirect(window.location.href);

let linkError = initial?.kind === 'error' ? initial.message : null;

/** The message for an expired / used email link, until a page has shown it. */
export function getAuthLinkError(): string | null {
  return linkError;
}

/** Called by the page that showed the message, so it is not shown again (e.g. after sign-out). */
export function clearAuthLinkError(): void {
  linkError = null;
}

/** Where the links from the confirmation and reset emails lead on the web. */
export function authRedirectUrl(path = ''): string {
  return `${window.location.origin}/${path}`;
}
