import {
  normalizeOrganizationSelectionOptions,
  type OrganizationSelectionOption,
} from './auth-organization-selection';
import { createPendingEmailVerification } from './pending-email-verification';
import { createPendingOrganizationSelection } from './session';

/** The error bodies WorkOS documents, plus the camelCase spelling some SDK versions use. */
interface AuthenticationErrorData {
  code?: string;
  email?: string;
  email_verification_id?: string;
  error?: string;
  error_description?: string;
  message?: string;
  organizationSelections?: unknown;
  organization_selections?: unknown;
  organizations?: unknown;
  pendingAuthenticationToken?: string;
  pending_authentication_token?: string;
}

/** The SDK keeps the response body on `rawData`, whichever exception class it throws. */
function readErrorData(error: Error): AuthenticationErrorData {
  return (error as Error & { rawData?: AuthenticationErrorData }).rawData ?? {};
}

function readOrganizations(data: AuthenticationErrorData): OrganizationSelectionOption[] {
  return [data.organizations, data.organizationSelections, data.organization_selections].flatMap(
    (organizations) => normalizeOrganizationSelectionOptions(organizations),
  );
}

interface PendingStepOptions {
  readonly redirectPath: string;
  /** Known right after sign-up; otherwise looked up when a new code is requested. */
  readonly userId?: string;
}

/**
 * WorkOS refuses an authentication that needs one more step. Stores what that
 * step needs in a sealed cookie and returns its page, or null for a real failure.
 */
export async function startPendingStep(
  error: unknown,
  { redirectPath, userId }: PendingStepOptions,
): Promise<string | null> {
  if (!(error instanceof Error)) {
    return null;
  }

  const data = readErrorData(error);
  const code = data.code ?? data.error;
  const message = data.error_description ?? data.message ?? error.message;
  const pendingAuthenticationToken =
    data.pending_authentication_token ?? data.pendingAuthenticationToken;

  if (!pendingAuthenticationToken) {
    return null;
  }

  if (code === 'email_verification_required') {
    await createPendingEmailVerification({
      email: data.email ?? '',
      emailVerificationId: data.email_verification_id,
      pendingAuthenticationToken,
      redirectPath,
      sentAt: Date.now(),
      userId,
    });
    return '/verify-email';
  }

  if (
    code === 'organization_selection_required' ||
    message.toLowerCase().includes('choose an organization')
  ) {
    await createPendingOrganizationSelection({
      organizations: readOrganizations(data),
      pendingAuthenticationToken,
      redirectPath,
    });
    return '/login/select-organization';
  }

  return null;
}
