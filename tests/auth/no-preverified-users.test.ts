import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');

/** Test-only endpoints may create verified fixtures. Do not add product code here. */
const EXEMPT = 'src/app/api/e2e/';

const PREVERIFIED = /\b(?:emailVerified|email_verified)\b['"]?\s*:\s*true\b/;

function sourceFiles(directory: string): string[] {
  return readdirSync(path.join(ROOT, directory), { recursive: true, encoding: 'utf8' })
    .map((file) => path.posix.join(directory, file.replaceAll('\\', '/')))
    .filter((file) => /\.(?:ts|tsx|js|mjs)$/.test(file) && !/\.test\.tsx?$/.test(file));
}

test('the pattern catches the ways to write the flag', () => {
  expect(PREVERIFIED.test('createUser({ email, emailVerified: true })')).toBe(true);
  expect(PREVERIFIED.test('{ "email_verified": true }')).toBe(true);
  expect(PREVERIFIED.test('emailVerified: user.emailVerified')).toBe(false);
});

test('no product code marks an email address as verified', () => {
  const offenders = [...sourceFiles('src'), ...sourceFiles('convex')].filter(
    (file) =>
      !file.startsWith(EXEMPT) && PREVERIFIED.test(readFileSync(path.join(ROOT, file), 'utf8')),
  );

  expect(offenders).toEqual([]);
});
