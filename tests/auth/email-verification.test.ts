import { GenericServerException, UnprocessableEntityException } from '@workos-inc/node';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { cookieJar, stubWorkOSEnv } from './helpers';

import { signIn, signUp } from '@/app/(auth)/actions';
import { resendVerificationCode, verifyEmailCode } from '@/app/(auth)/verify-email/actions';

const { convexAction, userManagement } = vi.hoisted(() => ({
  convexAction: vi.fn(),
  userManagement: {
    authenticateWithRefreshToken: vi.fn(),
    authenticateWithEmailVerification: vi.fn(),
    authenticateWithPassword: vi.fn(),
    createUser: vi.fn(),
    getEmailVerification: vi.fn(),
    sendVerificationEmail: vi.fn(),
    verifyEmail: vi.fn(),
  },
}));

vi.mock('@/lib/workos', () => ({
  WORKOS_CLIENT_ID: 'client_test',
  WORKOS_COOKIE_PASSWORD: 'a-test-password-of-at-least-32-characters',
  WORKOS_REDIRECT_URI: 'https://app.example.com/api/auth/callback',
  workos: { userManagement },
}));
vi.mock('@/lib/convex-server', () => ({ syncWorkOSUserToConvex: convexAction }));
vi.mock('next/headers', async () => ({ cookies: (await import('./helpers')).cookies }));

const PENDING = 'pending_email_verification';
const TOKEN = 'pending-token-123';
const EMAIL = 'new.user@example.com';

const authenticated = {
  accessToken: 'access',
  refreshToken: 'refresh',
  user: { email: EMAIL, emailVerified: true, id: 'user_1' },
};

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) {
    data.append(name, value);
  }
  return data;
}

const credentials = (): FormData => form({ email: EMAIL, password: 'a-long-password' });

/** What the SDK throws for the documented 403 body: the body is on `rawData`. */
function verificationRequired(): GenericServerException {
  const body = {
    code: 'email_verification_required',
    email: EMAIL,
    email_verification_id: 'email_verification_1',
    message: 'Email ownership must be verified before authentication.',
    pending_authentication_token: TOKEN,
  };
  return new GenericServerException(403, body.message, body, 'request_1');
}

function refusedCode(code: string): UnprocessableEntityException {
  return new UnprocessableEntityException({ code, message: code, requestID: 'request_2' });
}

async function startSignUp(): Promise<void> {
  userManagement.createUser.mockResolvedValue({ id: 'user_1' });
  userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());
  await signUp(credentials());
}

beforeEach(() => {
  cookieJar.clear();
  vi.resetAllMocks();
  vi.useRealTimers();
  stubWorkOSEnv();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('sign-up', () => {
  test('does not claim the address is verified, and opens no session', async () => {
    userManagement.createUser.mockResolvedValue({ id: 'user_1' });
    userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());

    const result = await signUp(credentials());

    expect(userManagement.createUser).toHaveBeenCalledWith({
      email: EMAIL,
      password: 'a-long-password',
    });
    expect(result).toMatchObject({ nextPath: '/verify-email', success: false });
    expect(cookieJar.has('session')).toBe(false);
  });

  test('keeps the pending token out of the result and readable by the server only', async () => {
    userManagement.createUser.mockResolvedValue({ id: 'user_1' });
    userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());

    const result = await signUp(credentials());
    const cookie = cookieJar.get(PENDING);

    expect(JSON.stringify(result)).not.toContain(TOKEN);
    expect(cookie?.value).not.toContain(TOKEN);
    expect(cookie?.options).toMatchObject({ httpOnly: true, maxAge: 600, sameSite: 'lax' });
  });
});

describe('with email verification turned off in WorkOS', () => {
  const unverified = { ...authenticated, user: { ...authenticated.user, emailVerified: false } };

  async function signUpUnverified(): Promise<unknown> {
    userManagement.createUser.mockResolvedValue({ id: 'user_1' });
    userManagement.authenticateWithPassword.mockResolvedValue(unverified);
    return signUp(credentials());
  }

  test('sign-up sends a code and opens no session', async () => {
    expect(await signUpUnverified()).toMatchObject({ nextPath: '/verify-email', success: false });
    expect(userManagement.sendVerificationEmail).toHaveBeenCalledWith({ userId: 'user_1' });
    expect(cookieJar.has('session')).toBe(false);
    expect(cookieJar.get(PENDING)?.value).not.toContain('refresh');
  });

  test('the code verifies the address, then the held sign-in continues', async () => {
    await signUpUnverified();
    userManagement.verifyEmail.mockResolvedValue({ user: authenticated.user });
    userManagement.authenticateWithRefreshToken.mockResolvedValue(unverified);

    expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({ nextPath: '/dashboard' });
    expect(userManagement.verifyEmail).toHaveBeenCalledWith({ code: '123456', userId: 'user_1' });
    expect(cookieJar.has('session')).toBe(true);
    expect(cookieJar.has(PENDING)).toBe(false);
  });

  test('a wrong code opens no session', async () => {
    await signUpUnverified();
    userManagement.verifyEmail.mockRejectedValue(refusedCode('wrong'));

    const result = await verifyEmailCode(form({ code: '000000' }));

    expect(result.error).toContain('wrong or has expired');
    expect(userManagement.authenticateWithRefreshToken).not.toHaveBeenCalled();
    expect(cookieJar.has('session')).toBe(false);
  });

  test('goes to the login form when the held sign-in is too old', async () => {
    await signUpUnverified();
    userManagement.verifyEmail.mockResolvedValue({ user: authenticated.user });
    userManagement.authenticateWithRefreshToken.mockRejectedValue(new Error('expired'));

    expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({ nextPath: '/login/email' });
    expect(cookieJar.has(PENDING)).toBe(false);
  });

  test('offers a new code at once when the first email could not be sent', async () => {
    userManagement.sendVerificationEmail.mockRejectedValueOnce(new Error('down'));
    await signUpUnverified();

    expect(await resendVerificationCode()).toEqual({ retryAfterSeconds: 60 });
    expect(userManagement.sendVerificationEmail).toHaveBeenCalledTimes(2);
  });
});

describe('sign-in', () => {
  test('sends an unverified user to the code step', async () => {
    userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());

    expect(await signIn(credentials())).toMatchObject({
      nextPath: '/verify-email',
      success: false,
    });
    expect(cookieJar.has('session')).toBe(false);
  });

  test('signs a verified user in without the code step', async () => {
    userManagement.authenticateWithPassword.mockResolvedValue(authenticated);

    expect(await signIn(credentials())).toEqual({ success: true });
    expect(cookieJar.has('session')).toBe(true);
    expect(cookieJar.has(PENDING)).toBe(false);
  });

  test('still reports a wrong password as an error', async () => {
    userManagement.authenticateWithPassword.mockRejectedValue(refusedCode('invalid_credentials'));

    const result = await signIn(credentials());

    expect(result.success).toBe(false);
    expect(result.nextPath).toBeUndefined();
    expect(cookieJar.has(PENDING)).toBe(false);
  });
});

describe('code entry', () => {
  test('a failed Convex sync does not strand the user after the code is spent', async () => {
    await startSignUp();
    userManagement.authenticateWithEmailVerification.mockResolvedValue(authenticated);
    convexAction.mockRejectedValue(new Error('Unauthorized'));

    expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({ nextPath: '/dashboard' });
    expect(cookieJar.has('session')).toBe(true);
    expect(cookieJar.has(PENDING)).toBe(false);
  });

  test('a correct code opens the session and clears the pending step', async () => {
    await startSignUp();
    userManagement.authenticateWithEmailVerification.mockResolvedValue(authenticated);

    expect(await verifyEmailCode(form({ code: ' 123 456 ' }))).toEqual({ nextPath: '/dashboard' });
    expect(userManagement.authenticateWithEmailVerification).toHaveBeenCalledWith({
      clientId: 'client_test',
      code: '123456',
      pendingAuthenticationToken: TOKEN,
    });
    expect(cookieJar.has('session')).toBe(true);
    expect(cookieJar.has(PENDING)).toBe(false);
  });

  test.each(['wrong', 'expired'])('a %s code opens no session and can be retried', async (kind) => {
    await startSignUp();
    userManagement.authenticateWithEmailVerification.mockRejectedValue(refusedCode(kind));

    const result = await verifyEmailCode(form({ code: '000000' }));

    expect(result.error).toContain('wrong or has expired');
    expect(result.nextPath).toBeUndefined();
    expect(cookieJar.has('session')).toBe(false);
    expect(cookieJar.has(PENDING)).toBe(true);
  });

  test('a malformed code never reaches WorkOS', async () => {
    await startSignUp();

    expect((await verifyEmailCode(form({ code: '12ab' }))).error).toContain('6-digit');
    expect(userManagement.authenticateWithEmailVerification).not.toHaveBeenCalled();
  });

  test('without a pending step, asks to sign in again', async () => {
    expect((await verifyEmailCode(form({ code: '123456' }))).error).toContain('Sign in again');
    expect(userManagement.authenticateWithEmailVerification).not.toHaveBeenCalled();
  });

  test('the pending step expires after ten minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await startSignUp();
    vi.setSystemTime(Date.now() + 12 * 60 * 1000);

    expect((await verifyEmailCode(form({ code: '123456' }))).error).toContain('Sign in again');
  });
});

describe('resend', () => {
  test('is refused during the cooldown, then sends one email and starts it again', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await startSignUp();

    expect((await resendVerificationCode()).retryAfterSeconds).toBe(60);
    expect(userManagement.sendVerificationEmail).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + 61_000);

    expect(await resendVerificationCode()).toEqual({ retryAfterSeconds: 60 });
    expect(await resendVerificationCode()).toEqual({ retryAfterSeconds: 60 });
    expect(userManagement.sendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(userManagement.sendVerificationEmail).toHaveBeenCalledWith({ userId: 'user_1' });
  });

  test('looks the user up after a sign-in, and reports a failed send', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());
    await signIn(credentials());
    vi.setSystemTime(Date.now() + 61_000);
    userManagement.getEmailVerification.mockResolvedValue({ userId: 'user_9' });
    userManagement.sendVerificationEmail.mockRejectedValueOnce(new Error('down'));

    expect((await resendVerificationCode()).error).toContain('could not be sent');
    expect((await resendVerificationCode()).error).toBeUndefined();
    expect(userManagement.sendVerificationEmail).toHaveBeenLastCalledWith({ userId: 'user_9' });
  });
});

describe('the page asked for before signing in', () => {
  const CHECKOUT = '/api/stripe/checkout?tier=Pro';
  const from = (path: string): FormData =>
    form({ email: EMAIL, from: path, password: 'a-long-password' });

  test('opens after an email login', async () => {
    userManagement.authenticateWithPassword.mockResolvedValue({
      ...authenticated,
      organizationId: 'org_1',
    });
    expect(await signIn(from(CHECKOUT))).toMatchObject({ nextPath: CHECKOUT });
    expect(cookieJar.has('session')).toBe(true);
  });

  test('survives sign-up and its code, then waits for the first organization', async () => {
    userManagement.createUser.mockResolvedValue({ id: 'user_1' });
    userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());
    userManagement.authenticateWithEmailVerification.mockResolvedValue(authenticated);

    expect(await signUp(from(CHECKOUT))).toMatchObject({ nextPath: '/verify-email' });
    expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({
      nextPath: `/onboarding?from=${encodeURIComponent(CHECKOUT)}`,
    });
  });

  test('survives when the app sends the code itself, even if a new login is needed', async () => {
    userManagement.createUser.mockResolvedValue({ id: 'user_1' });
    userManagement.authenticateWithPassword.mockResolvedValue({
      ...authenticated,
      user: { ...authenticated.user, emailVerified: false },
    });
    userManagement.verifyEmail.mockResolvedValue({ user: authenticated.user });
    userManagement.authenticateWithRefreshToken.mockRejectedValue(new Error('expired'));

    await signUp(from(CHECKOUT));
    expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({
      nextPath: `/login/email?from=${encodeURIComponent(CHECKOUT)}`,
    });
  });

  test.each(['https://evil.example/', '//evil.example', '/\\evil.example', '/.//evil.example'])(
    'is replaced by the dashboard when it is %j',
    async (path) => {
      userManagement.authenticateWithPassword.mockResolvedValue(authenticated);
      expect(await signIn(from(path))).toEqual({ success: true });

      userManagement.createUser.mockResolvedValue({ id: 'user_1' });
      userManagement.authenticateWithPassword.mockRejectedValue(verificationRequired());
      userManagement.authenticateWithEmailVerification.mockResolvedValue(authenticated);
      await signUp(from(path));
      expect(await verifyEmailCode(form({ code: '123456' }))).toEqual({ nextPath: '/dashboard' });
    },
  );
});
