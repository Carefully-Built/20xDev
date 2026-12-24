import { describe, expect, test } from 'vitest';

import {
  getSuperAdminAllowedEmails,
  isSuperAdminEmailAllowed,
  SUPER_ADMIN_EMAILS_ENV,
} from '../../src/lib/super-admin-access';

describe('super admin access', () => {
  test('uses SUPER_ADMIN_EMAILS as the shared allowlist env name', () => {
    expect(SUPER_ADMIN_EMAILS_ENV).toBe('SUPER_ADMIN_EMAILS');
  });

  test('normalizes comma-separated allowed emails', () => {
    expect(getSuperAdminAllowedEmails(' Owner@Example.com, , admin@example.com ')).toEqual([
      'owner@example.com',
      'admin@example.com',
    ]);
  });

  test('allows only emails present in the allowlist', () => {
    expect(
      isSuperAdminEmailAllowed('Owner@Example.com', ' owner@example.com ')
    ).toBe(true);
    expect(isSuperAdminEmailAllowed('someone@example.com', 'owner@example.com')).toBe(
      false
    );
    expect(isSuperAdminEmailAllowed(undefined, 'owner@example.com')).toBe(false);
  });
});
