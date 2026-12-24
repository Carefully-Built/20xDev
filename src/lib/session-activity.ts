import { cache } from 'react';

import { workos } from './workos';

/**
 * Whether WorkOS still knows the session. Asked only once the access token has
 * expired: until then the token itself is the proof. Fails closed.
 */
export const isSessionActive = cache(
  async (userId: string, sessionId: string | undefined): Promise<boolean> => {
    if (!sessionId) {
      return false;
    }

    try {
      const sessions = await workos.userManagement.listSessions(userId, { limit: 100 });
      const all = await sessions.autoPagination();
      return all.some(({ id, status }) => id === sessionId && status === 'active');
    } catch (error) {
      console.error('Could not check the WorkOS session:', error);
      return false;
    }
  },
);
