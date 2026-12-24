/**
 * Convex Functions API
 *
 * Central namespace for all Convex database functions.
 *
 * Usage:
 *   import { users, contacts } from '@/convex/functions';
 *
 *   users.listByOrganization()
 *   contacts.create()
 *
 * @module convex/functions
 */

export * as users from './users/index';
export * as activities from './activities/index';
export * as files from './files/index';
export * as contacts from './contacts/index';
export * as organizations from './organizations/index';
export * as notes from './notes/index';
export * as notifications from './notifications/index';
