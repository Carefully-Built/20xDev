import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import vercelConfig from '../../vercel.json';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DEPLOY = 'npx convex deploy --cmd bun run build';
const BUILD = 'bun run build';

let bin: string;

beforeAll(() => {
  bin = mkdtempSync(path.join(tmpdir(), 'vercel-build-'));
  for (const name of ['npx', 'bun']) {
    writeFileSync(path.join(bin, name), `#!/bin/sh\necho "${name} $*"\n`);
    chmodSync(path.join(bin, name), 0o755);
  }
});

afterAll(() => {
  rmSync(bin, { force: true, recursive: true });
});

/** Runs the real build command with stubs in place of `npx` and `bun`. */
function run(environment: string, branch: string, key = '', extra = {}): [number | null, string] {
  const { status, stdout } = spawnSync('bash', ['-c', vercelConfig.buildCommand], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      NODE_ENV: 'test',
      PATH: `${bin}:/usr/bin:/bin`,
      CONVEX_DEPLOY_KEY: key,
      VERCEL_ENV: environment,
      VERCEL_GIT_COMMIT_REF: branch,
      ...extra,
    },
  });
  return [status, stdout.trim()];
}

describe('deploys Convex with the app', () => {
  test.each([
    ['production', 'main', 'prod:app|x'],
    ['production', 'release', 'prod:app|x'],
    ['preview', 'develop', 'dev:app|x'],
  ])('%s build of %s', (environment, branch, key) => {
    expect(run(environment, branch, key)).toEqual([0, DEPLOY]);
  });
});

describe('refuses the key of another deployment', () => {
  test.each([
    ['preview', 'develop', 'prod:app|x'],
    ['preview', 'feature/a', 'prod:app|x'],
    ['production', 'main', 'dev:app|x'],
    ['production', 'main', 'preview:team:app|x'],
    ['preview', 'develop', 'app|x'],
    ['production', 'develop', 'prod:app|x'],
  ])('%s build of %s with %s', (environment, branch, key) => {
    expect(run(environment, branch, key)).toEqual([1, '']);
  });
});

describe('without a key', () => {
  test.each([{ NEXT_PUBLIC_CONVEX_URL: 'https://app.convex.cloud' }, { WORKOS_API_KEY: 'sk' }])(
    'a production app with a backend does not build (%o)',
    (extra) => {
      expect(run('production', 'main', '', extra)).toEqual([1, '']);
    },
  );

  test.each([
    ['production', 'main'],
    ['preview', 'develop'],
    ['preview', 'feature/a'],
  ])('a %s build of %s only builds the app', (environment, branch) => {
    expect(run(environment, branch)).toEqual([0, BUILD]);
  });
});

test('a feature branch never deploys Convex', () => {
  expect(run('preview', 'feature/a', 'dev:app|x')).toEqual([0, BUILD]);
});
