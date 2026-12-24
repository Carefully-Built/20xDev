export interface AuthResult {
  readonly success: boolean;
  readonly error?: string;
  /** Set when WorkOS needs one more step, such as the email code. No session exists yet. */
  readonly nextPath?: string;
}
