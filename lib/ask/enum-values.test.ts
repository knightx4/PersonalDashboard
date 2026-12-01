import { describe, expect, it } from 'vitest';
import { parseConditions } from './query';
import type { TableColumn } from './table-info';

/**
 * A connected app filtered job_search.roles by posting_status = "expired",
 * which the enum does not take (open, closed, unknown), three times in a day;
 * the database refused it with a raw "invalid input value for enum" the model
 * could not learn from (migration 0318). An enum column now carries its values
 * and query_rows refuses one it does not have, naming the ones it does. The
 * value is never remapped, since a guess in `where` changes which rows return.
 */

const columns = new Map<string, TableColumn>([
  ['posting_status', { column: 'posting_status', type: 'job_search.posting_status', nullable: false, values: ['open', 'closed', 'unknown'] }],
  ['title', { column: 'title', type: 'text', nullable: false }],
]);
const table = 'job_search.roles';

describe('parseConditions on an enum column', () => {
  it('refuses a value the enum does not have, naming the ones it does', () => {
    expect(() => parseConditions([{ column: 'posting_status', op: 'equals', value: 'expired' }], table, columns)).toThrow(
      'posting_status does not have the value "expired". It takes one of: open, closed, unknown.',
    );
  });

  it('refuses a bad value inside one_of', () => {
    expect(() =>
      parseConditions([{ column: 'posting_status', op: 'one_of', value: ['open', 'expired'] }], table, columns),
    ).toThrow('does not have the value "expired"');
  });

  it('allows a value the enum has', () => {
    expect(parseConditions([{ column: 'posting_status', op: 'equals', value: 'closed' }], table, columns)).toEqual([
      { kind: 'column', column: 'posting_status', op: 'equals', value: 'closed', type: 'job_search.posting_status' },
    ]);
  });

  it('allows a one_of of values the enum has', () => {
    expect(parseConditions([{ column: 'posting_status', op: 'one_of', value: ['open', 'closed'] }], table, columns)).toEqual([
      { kind: 'column', column: 'posting_status', op: 'one_of', value: ['open', 'closed'], type: 'job_search.posting_status' },
    ]);
  });

  it('leaves a non-enum column alone', () => {
    expect(parseConditions([{ column: 'title', op: 'contains', value: 'anything' }], table, columns)).toEqual([
      { kind: 'column', column: 'title', op: 'contains', value: 'anything', type: 'text' },
    ]);
  });

  it('does not check a value on empty, which takes none', () => {
    expect(parseConditions([{ column: 'posting_status', op: 'empty' }], table, columns)).toEqual([
      { kind: 'column', column: 'posting_status', op: 'empty', value: null, type: 'job_search.posting_status' },
    ]);
  });
});
