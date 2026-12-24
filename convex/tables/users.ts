import { defineTable } from 'convex/server';
import { v } from 'convex/values';

// ============================================================
// USERS TABLE
// ============================================================

export const usersTable = defineTable({
  // Auth (WorkOS)
  workosId: v.string(), // WorkOS user ID
  email: v.string(),

  // Profile
  name: v.optional(v.string()),
  firstName: v.optional(v.string()),
  lastName: v.optional(v.string()),
  imageUrl: v.optional(v.string()),

  // Organization
  organizationId: v.optional(v.string()), // WorkOS organization ID
  role: v.union(v.literal('admin'), v.literal('member'), v.literal('viewer')),
  integrationPreferences: v.optional(
    v.object({
      googleCalendar: v.optional(
        v.object({
          showExistingEvents: v.boolean(),
          syncDashboardEvents: v.boolean(),
        }),
      ),
    }),
  ),

  // Timestamps
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index('by_workos_id', ['workosId'])
  .index('by_workos_id_and_organization', ['workosId', 'organizationId'])
  .index('by_email', ['email'])
  .index('by_organization', ['organizationId']);

// ============================================================
// VALIDATORS (for use in functions)
// ============================================================

export const userRoleValidator = v.union(
  v.literal('admin'),
  v.literal('member'),
  v.literal('viewer')
);

export const integrationPreferencesValidator = v.object({
  googleCalendar: v.optional(
    v.object({
      showExistingEvents: v.boolean(),
      syncDashboardEvents: v.boolean(),
    }),
  ),
});

/**
 * Identity fields a sync may write. The app's `admin` role follows the admin
 * membership of the organization; without the flag the stored role is kept.
 */
export const syncedUserValidator = v.object({
  workosId: v.string(),
  email: v.string(),
  firstName: v.optional(v.string()),
  lastName: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
  organizationId: v.optional(v.string()),
  isOrganizationAdmin: v.optional(v.boolean()),
});
