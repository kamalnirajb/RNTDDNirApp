/**
 * @module announcementApi
 * Fetches the post-login announcement from the announcements endpoint.
 *
 * The response contains a flag (`showAlert`) and a `message` string.
 * Callers should show a dismissible modal only when `showAlert` is true.
 */

/** Shape of the announcement API response. */
export interface AnnouncementResponse {
  /** When true the caller must display the modal with {@link message}. */
  showAlert: boolean;
  /** The message body to display inside the modal. */
  message: string;
}

import Config from 'react-native-config';

export const ANNOUNCEMENT_URL =
  Config.ANNOUNCEMENT_API_URL ?? 'https://api.example.com/v1/announcement';

const TIMEOUT_MS = 5_000;

/**
 * Fetches the post-login announcement.
 *
 * Uses an AbortController to enforce a {@link TIMEOUT_MS} timeout.
 * Throws on network failure, timeout, or any non-2xx HTTP status.
 */
export async function fetchAnnouncement(): Promise<AnnouncementResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(ANNOUNCEMENT_URL, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`Announcement API error: ${response.status}`);
  }

  return response.json();
}
