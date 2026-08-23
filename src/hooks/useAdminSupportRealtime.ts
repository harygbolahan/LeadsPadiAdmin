import { useEffect, useRef } from 'react';
import { getEchoClient } from '@/lib/echoClient';

export interface SupportMessagePostedPayload {
  ticket_uuid: string;
  message_id: number;
  sender_type: 'advertiser' | 'admin' | 'bot';
}

const POLL_INTERVAL_MS = 45_000;
const CHANNEL_NAME = 'admin.support';
const EVENT_NAME = '.support.message.posted';

/**
 * Subscribes to the shared `admin.support` private channel for the
 * `support.message.posted` event, and falls back to interval polling
 * regardless (Pusher may be unconfigured — blank `VITE_PUSHER_APP_KEY` in
 * this dev environment — or the socket may silently drop). `onEvent` is
 * called with the event payload when a real push arrives, or `null` on each
 * poll tick, so callers can always just refetch on any call.
 */
export function useAdminSupportRealtime(onEvent: (payload: SupportMessagePostedPayload | null) => void): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    const echo = getEchoClient();

    if (echo) {
      echo
        .private(CHANNEL_NAME)
        .listen(EVENT_NAME, (payload: SupportMessagePostedPayload) => onEventRef.current(payload));
    }

    const interval = window.setInterval(() => onEventRef.current(null), POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
      if (echo) echo.leave(CHANNEL_NAME);
    };
  }, []);
}
