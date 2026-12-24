import { beforeEach, describe, expect, test, vi } from 'vitest';

import OnboardingPage from '@/app/onboarding/page';

const { getSession, listUserOrganizations } = vi.hoisted(() => ({
  getSession: vi.fn(),
  listUserOrganizations: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
vi.mock('@/lib/session', () => ({ getSession }));
vi.mock('@/lib/organization-memberships', () => ({ listUserOrganizations }));
vi.mock('@/app/onboarding/_components/onboarding-form', () => ({ OnboardingForm: () => null }));

const CHECKOUT = '/api/stripe/checkout?tier=Pro';
const user = { email: 'ada@example.com', id: 'user_1' };
const open = async (from?: string): Promise<unknown> =>
  OnboardingPage({ searchParams: Promise.resolve({ from }) });

beforeEach(() => {
  getSession.mockResolvedValue({ organizationId: 'org_1', user });
  listUserOrganizations.mockResolvedValue([{ id: 'org_1' }]);
});

describe('onboarding', () => {
  test('passes a user with an organization on to the page asked for', async () => {
    await expect(open(CHECKOUT)).rejects.toThrow(`redirect ${CHECKOUT}`);
    await expect(open()).rejects.toThrow('redirect /dashboard');
  });

  test('cannot loop with a page that wants an organization in the session', async () => {
    getSession.mockResolvedValue({ user });
    await expect(open(CHECKOUT)).rejects.toThrow('redirect /dashboard');
  });

  test('keeps the page when the session is gone', async () => {
    getSession.mockResolvedValue(null);
    await expect(open(CHECKOUT)).rejects.toThrow(
      `redirect /login?from=${encodeURIComponent(CHECKOUT)}`,
    );
  });

  test('gives the form a page on this site only', async () => {
    listUserOrganizations.mockResolvedValue([]);
    expect(JSON.stringify(await open(CHECKOUT))).toContain(`"returnPath":"${CHECKOUT}"`);
    expect(JSON.stringify(await open('//evil.example'))).toContain('"returnPath":"/dashboard"');
  });

  test('does not offer a second organization while WorkOS is down', async () => {
    listUserOrganizations.mockRejectedValue(new Error('down'));
    await expect(open()).rejects.toThrow('down');
  });
});
