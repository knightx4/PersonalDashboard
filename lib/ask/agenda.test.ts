import { describe, expect, it, vi } from 'vitest';
import { unreadIn } from '@/lib/connector/calls';

/**
 * agenda names the sources it could not read (backlog item 6 of the
 * dash-quality skill): the page shows a failed source as nothing, and the
 * lookup used to drop the list, so a missing bill read as no bill.
 */

const state: { failed: string[] } = { failed: [] };

vi.mock('@/lib/todo/agenda/clients', () => ({ clientsOver: () => ({}) }));
vi.mock('@/lib/todo/agenda/load', () => ({
  loadAgenda: async () => ({
    timezone: 'America/New_York',
    failed: state.failed,
    piles: [
      {
        entries: [
          {
            kind: 'item',
            item: {
              source: 'goal-steps',
              key: 'step-1',
              ref: 'goals.steps:11111111-1111-1111-1111-111111111111',
              title: 'Book the CFA exam',
              detail: null,
              day: '2026-12-07',
              completable: true,
              link: { href: '/goals/g1', label: 'Goals' },
            },
          },
        ],
      },
    ],
  }),
}));

const { agendaLookup } = await import('./agenda');
const ctx = { userId: 'u1', db: {} } as unknown as Parameters<typeof agendaLookup>[0];

describe('agenda lookup', () => {
  it('names the sources it could not read, in the words the connector log reads as partial', async () => {
    state.failed = ['Bills and renewals', 'Deliveries'];
    const result = await agendaLookup(ctx, {});
    expect(result.ok).toBe(true);
    const note = result.ok ? result.note : undefined;
    expect(unreadIn(note)).toBe('Could not read: Bills and renewals, Deliveries.');
    expect(note).toContain('do not say there are none');
    expect(result.ok && result.rows).toHaveLength(1);
  });

  it('says nothing of the kind when every source answered', async () => {
    state.failed = [];
    const result = await agendaLookup(ctx, {});
    expect(unreadIn(result.ok ? result.note : undefined)).toBeNull();
  });
});
