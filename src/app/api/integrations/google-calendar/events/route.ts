import { createGoogleCalendarEventsGetHandler } from '@/lib/integrations/google/google-calendar-routes';
import { getGoogleCalendarAccessToken } from '@/lib/integrations/workos/workos-pipes';
import { getSession } from '@/lib/session';

export const GET = createGoogleCalendarEventsGetHandler({
  getAccessToken: getGoogleCalendarAccessToken,
  getSession,
});
