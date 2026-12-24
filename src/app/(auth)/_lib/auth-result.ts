export interface AuthResult {
  readonly success: boolean;
  readonly error?: string;
  /** The page to open: one more step, such as the email code, or the page asked for. */
  readonly nextPath?: string;
}
