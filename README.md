# 20xdev: AI SaaS Toolkit, B2B SaaS Starter, Next.js SaaS Boilerplate

<p>
  <img src="./public/images/banner.png" alt="20xdev banner" style="width: 100%; border-radius: 18px;" />
</p>

20xdev is the current name of this project. This README reflects the repo as it exists today: what is already working, what is partially wired, and what still needs to be configured or built next.

## Current Status

The project already has a working foundation for:

- Marketing site and public pages
- Email/password auth with WorkOS AuthKit
- Multi-organization flows with WorkOS widgets
- Convex-backed app data
- Protected dashboard area
- Contacts, notes, calendar and files flows
- Blog backed by Sanity content
- Basic internationalization plumbing with General Translation

The project does **not** yet have real application code for several technologies that are still mentioned in the website stack showcase or older docs. The logo checklist below is the source of truth.

## Technology Status

### Core and frontend

| Done | Logo | Technology | Status | Notes |
|---|---|---|---|---|
| [x] | <img src="public/images/stack/next-js.svg" alt="Next.js" width="22" /> | Next.js 16 | Implemented | App Router foundation is in place |
| [x] | <img src="public/images/stack/vercel.svg" alt="Vercel" width="22" /> | Vercel | Implemented | `vercel.json` is present for deployment configuration |
| [x] | <img src="public/images/stack/typescript.png" alt="TypeScript" width="22" /> | TypeScript 5 | Implemented | Main app is typed |
| [x] | <img src="public/images/stack/bun.svg" alt="Bun" width="22" /> | Bun | Implemented | Package manager and scripts |
| [x] | <img src="public/images/stack/tailwind.png" alt="Tailwind CSS" width="22" /> | Tailwind CSS 4 | Implemented | Styling foundation |
| [x] | <img src="public/images/stack/shadcn.png" alt="shadcn/ui" width="22" /> | shadcn/ui | Implemented | Core component layer |
| [ ] | <img src="public/images/stack/animate-ui.ico" alt="Animate UI" width="22" /> | Animate UI | Not implemented | Mentioned in website stack, not wired in app code |

### Data, auth, and app infrastructure

| Done | Logo | Technology | Status | Notes |
|---|---|---|---|---|
| [x] | <img src="public/images/stack/convex.webp" alt="Convex" width="22" /> | Convex | Implemented | Schema, tables, queries, mutations, auth component |
| [x] | <img src="public/images/stack/zod.webp" alt="Zod" width="22" /> | Zod | Implemented | Validation schemas present |
| [x] | <img src="public/images/stack/workos.png" alt="WorkOS" width="22" /> | WorkOS | Implemented | Auth, organizations, widgets |
| [x] | <img src="public/images/stack/tanstack.png" alt="TanStack Query" width="22" /> | TanStack Query | Implemented | Query provider present |
| [x] | <img src="public/images/stack/nuqs.jpg" alt="nuqs" width="22" /> | nuqs | Implemented | URL state integration present |

### Content, analytics, and localization

| Done | Logo | Technology | Status | Notes |
|---|---|---|---|---|
| [x] | <img src="public/images/stack/sanity.png" alt="Sanity" width="22" /> | Sanity | Implemented | Blog and webhook route; host the Studio as its own project |
| [ ] | <img src="public/images/stack/posthog.png" alt="PostHog" width="22" /> | PostHog | Not implemented | Variable names are reserved; no code reads them |
| [ ] | <img src="public/images/stack/gt.svg" alt="General Translation" width="22" /> | General Translation | Partial | Package and locale config exist, app-wide localization is incomplete |
| [ ] | <img src="public/images/stack/datafast.png" alt="DataFast" width="22" /> | DataFast | Not implemented | Mentioned only |
| [ ] | <img src="public/images/stack/indexnow.png" alt="IndexNow" width="22" /> | IndexNow | Not implemented | Mentioned only |
| [x] | <img src="public/images/stack/cal.png" alt="Cal.com" width="22" /> | Cal.com | Implemented | Discovery call link is connected in the contact flow |

### Revenue, onboarding, AI, and support

| Done | Logo | Technology | Status | Notes |
|---|---|---|---|---|
| [ ] | <img src="public/images/stack/sripe.png" alt="Stripe" width="22" /> | Stripe | Not implemented | Planned via `@convex-dev/stripe` |
| [ ] | <img src="public/images/stack/resend.webp" alt="Resend" width="22" /> | Resend | Not implemented | Planned via `@convex-dev/resend` |
| [ ] | <img src="public/images/stack/openai.webp" alt="OpenAI" width="22" /> | OpenAI | Not implemented | Requested for command/chat page |
| [ ] | <img src="public/images/stack/elevenlabs.svg" alt="ElevenLabs" width="22" /> | ElevenLabs | Not implemented | Planned via `convex-elevenlabs` |
| [ ] | <img src="public/images/stack/featurebase.png" alt="Featurebase" width="22" /> | Featurebase | Not implemented | Roadmap/changelog/docs still to set up |
| [ ] | <img src="public/images/stack/onboarda.png" alt="Onboarda" width="22" /> | Onboarda | Not implemented | Requested onboarding setup |
| [ ] | <img src="public/images/stack/affiliatebase.png" alt="AffiliateBase" width="22" /> | AffiliateBase | Not implemented | Requested affiliate/revenue setup |

### Code quality

| Done | Logo | Technology | Status | Notes |
|---|---|---|---|---|
| [x] | <img src="public/images/stack/knip.svg" alt="Knip" width="22" /> | Knip | Partial | Installed but not scripted or enforced |
| [x] | <img src="public/images/stack/coderabbit.png" alt="CodeRabbit" width="22" /> | CodeRabbit | Not implemented | Mentioned in docs, not configured in repo |
| [x] | <img src="public/images/stack/prettier.png" alt="Prettier" width="22" /> | Prettier | Implemented | Formatter configured |

## Features Already Built

- Public landing pages: home, pricing, about, contact, blog, privacy, terms, cookies
- Auth routes: login, signup, forgot password, update password
- Dashboard shell and protected layout
- Organization create, switch, update, and delete flows
- Convex tables for users, organizations, contacts, activities, notes, and files
- File upload UI and file listing flows
- Blog category pages and post detail pages
- Sanity revalidation endpoint at `/api/revalidate`
- WorkOS token endpoints for widgets

## Environment Variables In Use

These variables are referenced by the current codebase or scripts:

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | Yes | Convex client URL used by the app |
| `CONVEX_DEPLOY_KEY` | On Vercel | A `prod:` key in Production, a `dev:` key in Preview. Never one key for both |
| `WORKOS_API_KEY` | Yes | WorkOS server SDK |
| `WORKOS_CLIENT_ID` | Yes | WorkOS AuthKit / OAuth flows |
| `WORKOS_COOKIE_PASSWORD` | Yes | Session encryption |
| `WORKOS_REDIRECT_URI` | Yes | WorkOS callback URL |
| `NEXT_PUBLIC_APP_URL` | Recommended | Canonical app URL, used in blog metadata |
| `NEXT_PUBLIC_CAL_DISCOVERY_CALL_URL` | Optional | Contact page booking link |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Yes for Sanity | Sanity client; the blog is empty without it |
| `NEXT_PUBLIC_SANITY_DATASET` | Yes for Sanity | Sanity dataset |
| `SANITY_REVALIDATE_SECRET` | Needed for webhook revalidation | Validates Sanity webhook requests |
| `NEXT_PUBLIC_POSTHOG_KEY` | Optional | Reserved for PostHog, not read yet |
| `NEXT_PUBLIC_POSTHOG_HOST` | Optional | Reserved for PostHog, not read yet |
| `NEXT_PUBLIC_POSTHOG_DEV` | Optional | Reserved for PostHog, not read yet |

## Product And Setup Checklist

Use this as the current operational checklist for the project and the requested product roadmap.

### Core setup

- [x] Next.js 16 app router foundation
- [x] TypeScript and Bun setup
- [x] Tailwind CSS 4 and shadcn/ui
- [x] Convex schema and generated API
- [x] WorkOS auth flows in app code
- [x] Sanity-backed blog
- [x] Dashboard, contacts, calendar, notes, and files sections
- [x] General Translation package installed and locale config present

### Environment and deployment

- [ ] Move all real secrets out of tracked/local shared files as needed and rotate any exposed credentials
- [ ] Confirm production `NEXT_PUBLIC_APP_URL`
- [ ] Confirm production `WORKOS_REDIRECT_URI`
- [ ] Confirm production `NEXT_PUBLIC_CONVEX_URL`
- [ ] Confirm `CONVEX_DEPLOY_KEY` is set for production deploys

### WorkOS

- [x] Email/password auth flow
- [x] Callback route
- [x] Organization create/list/switch flows
- [x] WorkOS widget token endpoints
- [ ] Verify final production WorkOS application settings
- [ ] Verify production redirect/callback domain configuration

### Billing and plans with Stripe

The requested implementation is Stripe with free trial and multiple plans, using the official Convex Stripe component. Convex’s official docs support installing the component from npm and mounting it through `convex/convex.config.ts`. Verified sources:
[Stripe component](https://www.convex.dev/components/stripe), [Using Components](https://docs.convex.dev/components/using-components)

- [ ] Install `@convex-dev/stripe`
- [ ] Add the Stripe component in `convex/convex.config.ts`
- [ ] Run `npx convex dev` to generate component bindings
- [ ] Define billing model:
- [ ] Free plan
- [ ] Pro plan
- [ ] Team or Enterprise plan
- [ ] Configure free trial duration and trial eligibility rules
- [ ] Create Stripe products and prices
- [ ] Add required Stripe environment variables and secrets
- [ ] Create Convex actions/mutations for checkout and subscription lifecycle
- [ ] Handle subscription sync between Stripe and Convex
- [ ] Add billing UI in dashboard settings
- [ ] Add pricing page connection to real Stripe checkout
- [ ] Define upgrade, downgrade, cancel, and trial-expired flows
- [ ] Verify webhook handling and subscription state reconciliation

### Email and lifecycle messaging with Resend

The requested implementation is Resend through the official Convex Resend component. Convex’s official docs support the component model and Convex’s component directory includes the Resend integration. Verified sources:
[Resend component](https://www.convex.dev/components/resend), [Using Components](https://docs.convex.dev/components/using-components)

- [ ] Install `@convex-dev/resend`
- [ ] Add the Resend component in `convex/convex.config.ts`
- [ ] Run `npx convex dev` to generate component bindings
- [ ] Add Resend API credentials to environment management
- [ ] Build transactional email helpers in Convex actions
- [ ] Send welcome email after successful signup
- [ ] Send trial-start email
- [ ] Send trial-ending reminder email
- [ ] Send payment success / subscription updated email
- [ ] Send password reset email only through the chosen final flow if needed
- [ ] Add email templates and basic delivery/error logging

### Onboarding and activation

- [ ] Set up Onboarda or decide on an in-house onboarding alternative
- [x] Create first-run onboarding flow after signup
- [ ] Add checklist for core activation steps
- [ ] Add organization setup guidance
- [ ] Add empty states and guided next actions in dashboard
- [ ] Track onboarding completion milestones

### Affiliates and referrals

- [ ] Set up affiliate/revenue sharing platform
- [ ] Create public affiliate page
- [ ] Define commission structure and payout rules
- [ ] Add affiliate application / signup flow
- [ ] Add affiliate attribution and conversion tracking
- [ ] Add dashboard or back office view for affiliate performance

### Roadmap, changelog, and documentation hub

- [ ] Set up Featurebase or chosen roadmap platform
- [ ] Add public roadmap page
- [ ] Add changelog page
- [ ] Add feedback board / feature request intake
- [ ] Add documentation/help center link in app and marketing site
- [ ] Decide where product docs live and connect nav/footer links

### Search indexing and SEO operations

- [ ] Set up IndexNow if it remains in scope
- [ ] Verify sitemap and robots strategy
- [ ] Verify metadata for marketing pages and blog
- [ ] Decide whether blog publishing should trigger indexing pings
- [ ] Verify canonical URLs and production domain consistency

### Convex

- [x] Users table
- [x] Organizations table
- [x] Files table
- [x] Convex auth integration with WorkOS
- [ ] Confirm production deployment wiring end to end

### Sanity

- [x] Sanity client
- [x] Blog queries
- [x] Revalidation route
- [ ] Add `SANITY_REVALIDATE_SECRET`
- [ ] Configure the Sanity webhook to call `/api/revalidate`

### PostHog

- [ ] Add the frontend PostHog provider
- [ ] Add `NEXT_PUBLIC_POSTHOG_KEY`
- [ ] Add `NEXT_PUBLIC_POSTHOG_HOST` if needed
- [ ] Decide whether tracking should run in development via `NEXT_PUBLIC_POSTHOG_DEV`
- [ ] Verify pageview/session/error tracking in a real PostHog project

### Internationalization

- [x] `gt-next` installed
- [x] `en` and `it` locales configured
- [ ] Finish applying translations consistently across the app
- [ ] Verify language switching and untranslated states

### Calendar and agenda

- [ ] Create agenda page
- [ ] Decide whether agenda is read-only calendar sync or full scheduler
- [ ] Connect Google Calendar API
- [ ] Define OAuth scopes and token storage strategy
- [ ] Sync events into Convex or fetch directly depending on product needs
- [ ] Add event error handling and reconnect flow
- [ ] Decide whether agenda should also expose booking or availability controls

### AI command/chat page

- [ ] Create command page / chat page
- [ ] Decide provider: Grok, OpenAI, or both
- [ ] Add provider API key configuration
- [ ] Define conversation storage model
- [ ] Add streaming response UX
- [ ] Add rate limiting and usage controls
- [ ] Add error states for provider/API failures
- [ ] Decide whether chat is per-user, per-organization, or shared workspace

### Voice and audio with ElevenLabs

The requested implementation is ElevenLabs via the Convex component. Reference:
[Convex ElevenLabs component](https://www.convex.dev/components/convex-elevenlabs)

- [ ] Install `convex-elevenlabs`
- [ ] Add the ElevenLabs component in `convex/convex.config.ts`
- [ ] Run `npx convex dev` to generate component bindings
- [ ] Add ElevenLabs API credentials to environment management
- [ ] Decide the first voice use case:
- [ ] Text-to-speech
- [ ] Voice responses inside chat
- [ ] Audio generation for onboarding or docs
- [ ] Add storage and playback strategy for generated audio
- [ ] Add error handling and usage limits for voice generation

### CSV import and inline editing

- [ ] Build CSV import flow
- [ ] Support dynamic column mapping
- [ ] Validate rows before import
- [ ] Add import error management with row-level feedback
- [ ] Add partial success handling
- [ ] Persist import audit results or summary logs
- [ ] Build single-page inline editing experience for imported records
- [ ] Add optimistic updates or explicit save states
- [ ] Add validation and conflict handling for inline edits

### Code quality and CI

- [x] ESLint
- [x] Prettier
- [x] Vitest
- [ ] Add a `knip` script to `package.json`
- [ ] Decide whether to run Knip in CI
- [ ] Decide whether CodeRabbit should actually be configured or removed from project messaging

### Mentioned in docs or marketing but not implemented yet

- [ ] Stripe implementation
- [ ] Resend implementation
- [ ] OpenAI
- [ ] ElevenLabs
- [ ] DataFast
- [ ] Featurebase
- [ ] IndexNow
- [ ] Onboarda
- [ ] AffiliateBase

These may still be part of the intended roadmap, but they are not configured as active runtime integrations in the current codebase.

## Local Development

This repo uses Bun.

```bash
bun install
npx convex dev
bun dev
```

Useful commands:

```bash
bun run dev
bun run build
bun run start
bun run lint
bun run typecheck
bun run test
bun run check
bun run format
```

Notes:

- On Vercel, `scripts/vercel-build.sh` deploys Convex with the app: production builds use the production deployment, `develop` uses the development one, and other branches only build the app. It stops the build when the key belongs to the other deployment, or when a production app has no key.
- `bun.lock` is the only lockfile.

## Convex Environment

Each Convex deployment (development and production) needs its own variables. Without them it refuses to start.

| Variable | Value |
|---|---|
| `WORKOS_CLIENT_ID` | Same as the app that uses the deployment |
| `WORKOS_API_KEY` | Same as the app that uses the deployment |
| `WORKOS_WEBHOOK_SECRET` | Signing secret of the webhook below |

1. In WorkOS, add a webhook to `https://<deployment>.convex.site/workos/webhook` with the events `user.created`, `user.updated` and `user.deleted`.
2. Set the three variables: `npx convex env set WORKOS_WEBHOOK_SECRET <secret>`, and so on. Add `--prod` for production.
3. Run `npx convex dev`, or deploy.

## Access Model

- **Routes are private by default.** `src/middleware.ts` lists the public paths; anything else needs a session. Pages redirect to `/login` and API routes answer 401. Add a new public page or a self-authenticated endpoint (a webhook, for example) to `PUBLIC_PREFIXES`.
- **Convex functions check the caller's organization** with `requireOrganizationUser` or `getOrganizationUser` from `convex/lib/organization_user.ts`.
- **New accounts start unverified.** Sign-up never passes `emailVerified: true`. WorkOS emails a 6-digit code, and `/verify-email` finishes the sign-in; the pending token stays in a sealed, httpOnly cookie for ten minutes. A new code can be requested once a minute. `createSession` refuses an unverified user. If email verification is off in WorkOS, the app sends the code itself. Keep the verification emails on: without them no code arrives.
- **Sign-ins that leave the app start at `/api/auth/authorize`.** It ties the request to the browser with a random, single-use state; the callback refuses any other. In WorkOS, set the application's "Initiate login URI" to this URL, so that impersonation and identity-provider logins start here too.
- **Logging out ends the WorkOS session.** Once its access token has expired, `getSession` asks WorkOS whether the session is still active, so a copied cookie stops working within minutes.
- **Roles belong to the app, not to WorkOS.** `users.role` holds a person's role in one organization. Whoever creates the organization in the app is its first `admin`; everyone else starts as `member`, and no sync changes a role afterwards. Check permissions with `canManageOrganization` or `requireOrganizationManager` from `convex/lib/organization_user.ts`, never with the WorkOS membership role. An organization created in WorkOS has no creator here: give someone the role with `bunx convex run functions/users/mutations:setRole '{"workosId":"user_…","organizationId":"org_…","role":"admin"}'` after their first visit. The template has no screen for this yet.
- **Sign-in returns to the page that asked for it.** Link to `/login?from=<path>` or `/signup?from=<path>`; the path survives the email code, Google and onboarding. `getReturnPath` in `src/lib/return-path.ts` accepts paths on this site only.
- **A user without an organization goes to `/onboarding`** to create one before the dashboard opens.
- **A storage id from a client is not proof of ownership.** Call `claimUpload` from `convex/lib/uploads.ts` before saving one, and `deleteUpload` to remove it.
- **Private notes and activities** are visible to their author; activities also to the assignee and participants.
- **User rows are written by the server only:** by the WorkOS webhook and by the sign-in sync, which is signed with `WORKOS_API_KEY`. Set the same key on the app and on the Convex deployment.

## Project Structure

```text
src/
  app/                 Next.js App Router pages, layouts, and route handlers
  components/          Shared UI and layout components
  config/              Site-wide config
  hooks/               Custom React hooks
  lib/                 Utilities and integration helpers
  providers/           App providers
  sanity/              Sanity client and queries
  types/               Shared TypeScript types

convex/
  functions/           Queries, mutations and actions
  tables/              Table definitions
  schema.ts            Combined Convex schema
  auth.ts              Convex auth integration
```

## Recommended Next Steps

1. Complete the Environment and deployment checklist first.
2. Implement Stripe plans/trials and Resend welcome email flows through Convex Components.
3. Decide the product owner choices that affect architecture: Google Calendar sync model, chat provider, affiliate platform, and roadmap/docs platform.
4. Build the new product surfaces in this order: billing, onboarding, docs/roadmap, agenda, chat, CSV import with inline editing.
5. Remove any marketing claims that are still not backed by implementation.

## License

MIT
