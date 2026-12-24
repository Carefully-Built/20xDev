/**
 * The one place that turns a WorkOS membership role into the app's own `admin`
 * role. Checks elsewhere use the result, never the WorkOS role.
 */
export function isOrganizationAdmin(membershipRole: string | null | undefined): boolean {
  return ['admin', 'owner'].includes(membershipRole?.toLowerCase() ?? '');
}
