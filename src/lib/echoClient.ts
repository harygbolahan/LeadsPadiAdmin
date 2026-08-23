import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import type { ChannelAuthorizationData } from 'pusher-js/types/src/core/auth/options';
import { getAuthToken } from '@/lib/apiClient';

// `VITE_API_URL` already ends in `/admin` (e.g. `http://127.0.0.1:8000/api/v1/admin`),
// but the broadcasting-auth route is registered at the bare `/api/v1/broadcasting/auth`
// on the backend (see CampaignHQBackend bootstrap/app.php's withBroadcasting() call).
// Strip a trailing `/admin` before appending `/broadcasting/auth`, or private-channel
// auth silently 404s for every admin.
function getBroadcastAuthUrl(): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
  const stripped = base.replace(/\/admin\/?$/, '');
  return `${stripped}/broadcasting/auth`;
}

let echoInstance: Echo<'pusher'> | null | undefined; // undefined = not yet attempted

/**
 * Lazy singleton Laravel Echo (Pusher) client, authenticated via the same
 * Sanctum bearer token used for REST calls (Echo's built-in authorizer
 * assumes cookies, so this supplies a custom one).
 *
 * Returns `null` when Pusher isn't configured — `VITE_PUSHER_APP_KEY` /
 * `VITE_PUSHER_APP_CLUSTER` are blank in this dev environment — so callers
 * degrade to polling instead of throwing on a missing key.
 */
export function getEchoClient(): Echo<'pusher'> | null {
  if (echoInstance !== undefined) return echoInstance;

  const key = import.meta.env.VITE_PUSHER_APP_KEY as string | undefined;
  const cluster = import.meta.env.VITE_PUSHER_APP_CLUSTER as string | undefined;

  if (!key || !cluster) {
    echoInstance = null;
    return echoInstance;
  }

  (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;

  echoInstance = new Echo({
    broadcaster: 'pusher',
    key,
    cluster,
    forceTLS: true,
    authorizer: (channel: { name: string }) => ({
      authorize: (socketId: string, callback: (error: Error | null, authData: ChannelAuthorizationData | null) => void) => {
        fetch(getBroadcastAuthUrl(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${getAuthToken() ?? ''}`,
          },
          body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
        })
          .then((res) => {
            if (!res.ok) throw new Error(`Broadcast auth failed: ${res.status}`);
            return res.json();
          })
          .then((data) => callback(null, data))
          .catch((err) => callback(err instanceof Error ? err : new Error(String(err)), null));
      },
    }),
  });

  return echoInstance;
}

/** Tears down the singleton — call on logout so a stale token isn't reused for auth. */
export function disconnectEchoClient(): void {
  echoInstance?.disconnect();
  echoInstance = undefined;
}
