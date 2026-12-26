import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { syncUserOnVisit, VISIT_SYNC_TTL_MS } from '@/lib/convex-visit-sync';

const sync = vi.hoisted(() => vi.fn());
vi.mock('@/lib/convex-user-sync', () => ({ syncAuthenticatedUser: sync }));

let person = 0;
const nextUser = (): { id: string; email: string; firstName: string } => {
  person += 1;
  return { id: `user_${String(person)}`, email: 'a@example.com', firstName: 'Ada' };
};

beforeEach(() => {
  vi.useFakeTimers();
  sync.mockResolvedValue(true);
});
afterEach(() => {
  vi.useRealTimers();
});

test('an unchanged user is sent once, then again after the time limit', async () => {
  const user = nextUser();
  await syncUserOnVisit(user, 'org_1');
  await syncUserOnVisit(user, 'org_1');
  expect(sync).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(VISIT_SYNC_TTL_MS);
  await syncUserOnVisit(user, 'org_1');
  expect(sync).toHaveBeenCalledTimes(2);
});

test('a changed organization, creator or profile is sent at once', async () => {
  const user = nextUser();
  await syncUserOnVisit(user, 'org_1');
  await syncUserOnVisit(user, 'org_2');
  await syncUserOnVisit(user, 'org_2', true);
  await syncUserOnVisit({ ...user, firstName: 'Eva' }, 'org_2', true);
  expect(sync).toHaveBeenCalledTimes(4);
});

test('a profile that changed and changed back is sent each time', async () => {
  const user = nextUser();
  await syncUserOnVisit(user, 'org_1');
  await syncUserOnVisit({ ...user, firstName: 'Eva' }, 'org_1');
  await syncUserOnVisit(user, 'org_1');
  expect(sync).toHaveBeenCalledTimes(3);
});

test('a failed sync is tried again on the next visit', async () => {
  const user = nextUser();
  sync.mockResolvedValueOnce(false);
  await syncUserOnVisit(user, 'org_1');
  await syncUserOnVisit(user, 'org_1');
  expect(sync).toHaveBeenCalledTimes(2);
});
