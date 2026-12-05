import { describe, expect, it } from 'vitest';
import { parseConditions } from './query';
import type { TableColumn } from './table-info';

/**
 * An id column takes a whole id or its first 8 characters. On 3 December 2026
 * a connected app counted job_search.contacts with id one_of ["39babf60-0000",
 * "x"], and the database's refusal of "x" came back with no reason, since a
 * count asks for no body. A value that is not an id is now refused before the
 * query runs, saying what the column takes.
 */

const columns = new Map<string, TableColumn>([
  ['id', { column: 'id', type: 'uuid', nullable: false }],
  ['company_id', { column: 'company_id', type: 'uuid', nullable: true }],
  ['name', { column: 'name', type: 'text', nullable: false }],
]);
const table = 'job_search.contacts';
const ID = '39babf60-1234-4abc-8def-0123456789ab';

describe('parseConditions on an id column', () => {
  it('takes a whole id and a prefix of one', () => {
    expect(parseConditions([{ column: 'id', op: 'one_of', value: [ID, '39babf60', '39babf60-0000'] }], table, columns)).toEqual([
      { kind: 'column', column: 'id', op: 'one_of', value: [ID, '39babf60', '39babf60-0000'], type: 'uuid' },
    ]);
  });

  it('refuses a value that is not an id, with what the column takes', () => {
    expect(() => parseConditions([{ column: 'id', op: 'one_of', value: ['39babf60-0000', 'x'] }], table, columns)).toThrow(
      'Condition 1 (one_of): id holds ids, and "x" is not one.',
    );
    expect(() => parseConditions([{ column: 'company_id', op: 'equals', value: 'middesk' }], table, columns)).toThrow(
      /company_id holds ids, and "middesk" is not one\. .*filter the name column or use search/,
    );
    expect(() => parseConditions([{ column: 'id', op: 'equals', value: 42 }], table, columns)).toThrow(/is not one/);
  });

  it('leaves other columns alone', () => {
    expect(parseConditions([{ column: 'name', op: 'equals', value: 'x' }], table, columns)).toHaveLength(1);
  });
});
