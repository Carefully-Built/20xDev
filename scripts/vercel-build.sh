#!/usr/bin/env bash
# Vercel build: deploys Convex together with the app when the branch owns a
# deployment, and refuses a key that belongs to the other one.
#
#   production build  -> production Convex, needs a `prod:` key
#   develop           -> development Convex, needs a `dev:` key
#   any other branch  -> app only
#
# Set CONVEX_DEPLOY_KEY once per Vercel environment, never one value for all.
set -euo pipefail

key="${CONVEX_DEPLOY_KEY:-}"
branch="${VERCEL_GIT_COMMIT_REF:-}"

fail() {
  echo "ERROR: $1" >&2
  exit 1
}

deploy_with_convex() {
  exec npx convex deploy --cmd 'bun run build'
}

if [ "${VERCEL_ENV:-}" = "production" ]; then
  [ "$branch" != "develop" ] ||
    fail "develop is Vercel's production branch. Set the production branch to main."

  case "$key" in
    prod:*) deploy_with_convex ;;
    "")
      # A demo without any backend may build. An app that has one must not go
      # live against functions nobody deployed.
      [ -z "${NEXT_PUBLIC_CONVEX_URL:-}${WORKOS_API_KEY:-}" ] ||
        fail "CONVEX_DEPLOY_KEY is missing in Vercel's Production environment."
      echo "WARNING: no backend is configured. Building the app without Convex." >&2
      ;;
    *) fail "CONVEX_DEPLOY_KEY in Vercel's Production environment is not a production key." ;;
  esac
else
  case "$key" in
    prod:*) fail "A production CONVEX_DEPLOY_KEY is exposed to a non-production build. Limit it to Production." ;;
  esac

  if [ "$branch" = "develop" ]; then
    case "$key" in
      dev:*) deploy_with_convex ;;
      "") echo "WARNING: no CONVEX_DEPLOY_KEY for develop. Convex is not deployed." >&2 ;;
      *) fail "develop needs a development CONVEX_DEPLOY_KEY (it starts with dev:)." ;;
    esac
  fi
fi

exec bun run build
