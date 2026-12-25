/**
 * A concept course reaches the database as a migration holding its whole
 * digest, which skips saveDigest. The digest in the file has to be the one
 * checkDigest returns, with a key on every step: a step without one has no
 * page, and Start opens "Not found".
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Digest } from './digest';

const FOLDER = new URL('../../../supabase/migrations-learn/', import.meta.url);

/** Inserted without keys, and given them by learn 0212. */
const REPAIRED = ['0206', '0207', '0208', '0209'];

const digests = readdirSync(FOLDER)
  .filter((file) => file.endsWith('.sql') && !REPAIRED.includes(file.slice(0, 4)))
  .flatMap((file) => {
    const sql = readFileSync(new URL(file, FOLDER), 'utf8');
    if (!/(insert into|update) learn\.courses\b/.test(sql)) return [];
    return [...sql.matchAll(/(\$\w+\$)(\{[\s\S]*?\})\1::jsonb/g)]
      .map((match) => JSON.parse(match[2]) as Partial<Digest>)
      .filter((value) => value.plan)
      .map((digest) => ({ file, digest: digest as Digest }));
  });

describe('course digests written by a migration', () => {
  it('finds the ones there are', () => {
    const files = digests.map(({ file }) => file);
    expect(files).toContain('0203_tax_fundamentals_concepts.sql');
    // A rewrite replaces the digest with an update, not an insert.
    expect(files).toContain('0214_partnerships_from_zero.sql');
  });

  it.each(digests)('$file has a key and minutes on every step', ({ digest }) => {
    for (const stage of digest.plan.stages) {
      const keys = stage.steps.map((step) => step.key);
      expect(keys).toEqual(stage.steps.map((_, at) => `${stage.key}.${at + 1}`));
      for (const step of stage.steps) expect(step.minutes).toBeGreaterThan(0);
      for (const key of stage.warmup?.skips ?? []) expect(keys).toContain(key);
    }
  });
});
