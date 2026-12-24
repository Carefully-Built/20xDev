import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test, vi } from 'vitest';

const read = (file: string): string =>
  readFileSync(path.resolve(import.meta.dirname, '../..', file), 'utf8');

const CONVEX_VARIABLES = ['WORKOS_API_KEY', 'WORKOS_CLIENT_ID', 'WORKOS_WEBHOOK_SECRET'];

/** Fails when a new version of the component needs a variable the docs do not name. */
test('the documented Convex variables are the ones the deployment needs', async () => {
  for (const name of CONVEX_VARIABLES) {
    vi.stubEnv(name, '');
  }

  const error: unknown = await import('@convex/auth.config').catch((reason: unknown) => reason);
  const names = String(error).match(/[A-Z]+(?:_[A-Z]+)+/g) ?? [];

  expect(names.sort()).toEqual(CONVEX_VARIABLES);
});

test.each(['README.md', '.env.example'])('%s explains the Convex environment', (file) => {
  const text = read(file);

  for (const name of [...CONVEX_VARIABLES, '/workos/webhook']) {
    expect(text).toContain(name);
  }
});

test('the rebranding guide names files that exist', () => {
  const files = read('docs/rebranding.md').match(/`(?:src|convex|scripts)\/[\w()./[\]-]+\.\w+`/g);

  expect(files?.length).toBeGreaterThan(0);
  for (const file of files ?? []) {
    expect(() => read(file.replaceAll('`', ''))).not.toThrow();
  }
});
