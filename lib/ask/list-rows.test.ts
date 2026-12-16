import { describe, expect, it } from 'vitest';
import { listableSource, viaSelect, viaTitle } from './list-rows';

// An application's own title column (next_action) is empty on nearly every
// row, so lookups named applications by their ids, and the "could not
// finish" fallback on 3 December listed ten bare ids (note ee175972).
describe('an application is named by its role and company', () => {
  const source = listableSource('job_search.applications');
  const via = source?.titleVia;

  it('reads the role title and the company name in one select', () => {
    expect(via).toBeDefined();
    expect(viaSelect(via!)).toBe(
      'role:roles!applications_role_id_fkey(title, company:companies!roles_company_id_fkey(name))',
    );
  });

  it('names the row "role at company"', () => {
    const row = { id: 'a1', next_action: null, role: { title: 'Credit Analyst', company: { name: 'Moody’s' } } };
    expect(viaTitle(row, via!)).toBe('Credit Analyst at Moody’s');
  });

  it('keeps what it has when the role or company is missing', () => {
    expect(viaTitle({ role: { title: 'Analyst', company: null } }, via!)).toBe('Analyst');
    expect(viaTitle({ role: [{ title: null, company: [{ name: 'Acme' }] }] }, via!)).toBe('Acme');
    expect(viaTitle({ role: null }, via!)).toBeNull();
  });

  it('leaves a one-level name as it was', () => {
    const one = { embed: 'item:catalogue_items!watch_list_item_id_fkey', column: 'title' };
    expect(viaSelect(one)).toBe('item:catalogue_items!watch_list_item_id_fkey(title)');
    expect(viaTitle({ item: { title: 'A talk' } }, one)).toBe('A talk');
  });
});
