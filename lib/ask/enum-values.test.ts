import { describe, expect, it } from 'vitest';
import { parseConditions } from './query';
import type { TableColumn } from './table-info';

/**
 * A connected app filtered job_search.roles by posting_status = "expired",
 * which the enum does not take (open, closed, unknown), three times in a day;
 * the database refused it with a raw "invalid input value for enum" the model
 * could not learn from (migration 0318). An enum column now carries its values:
 * query_rows refuses a value the column does not have, naming the ones it does,
 * except a named synonym (ENUM_VALUE_ALIASES), which it reads as the one value
 * it means — "expired", "removed" and the like are the posting_status value
 * closed, the way a column alias is one real column. A guess that is neither a
 * value nor a synonym is still refused.
 */

const columns = new Map<string, TableColumn>([
  ['posting_status', { column: 'posting_status', type: 'job_search.posting_status', nullable: false, values: ['open', 'closed', 'unknown'] }],
  ['title', { column: 'title', type: 'text', nullable: false }],
]);
const table = 'job_search.roles';

describe('parseConditions on an enum column', () => {
  it('reads a named synonym as the value it means', () => {
    expect(parseConditions([{ column: 'posting_status', op: 'equals', value: 'expired' }], table, columns)).toEqual([
      { kind: 'column', column: 'posting_status', op: 'equals', value: 'closed', type: 'job_search.posting_status' },
    ]);
  });

  it('reads a synonym inside one_of and dedupes it against the value it means', () => {
    expect(
      parseConditions([{ column: 'posting_status', op: 'one_of', value: ['closed', 'expired', 'removed'] }], table, columns),
    ).toEqual([{ kind: 'column', column: 'posting_status', op: 'one_of', value: ['closed'], type: 'job_search.posting_status' }]);
  });

  it('refuses a value that is neither a value nor a synonym, naming the ones it does have', () => {
    expect(() => parseConditions([{ column: 'posting_status', op: 'equals', value: 'pending' }], table, columns)).toThrow(
      'posting_status does not have the value "pending". It takes one of: open, closed, unknown.',
    );
  });

  it('refuses a bad value inside one_of', () => {
    expect(() =>
      parseConditions([{ column: 'posting_status', op: 'one_of', value: ['open', 'pending'] }], table, columns),
    ).toThrow('does not have the value "pending"');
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
