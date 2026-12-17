import { describe, expect, it } from 'vitest';
import { readVisual } from './visual';

describe('readVisual', () => {
  it('keeps symbols, signs and a caption', () => {
    const { visual, problems } = readVisual(
      {
        rows: [
          [
            { icon: 'Banknote', label: 'Cash' },
            { join: '?' },
            { icon: 'CalendarClock', label: 'Accrual' },
          ],
        ],
        caption: 'Which one decides the year?',
      },
      'C.2',
    );
    expect(problems).toEqual([]);
    expect(visual?.rows[0]).toHaveLength(3);
    expect(visual?.caption).toBe('Which one decides the year?');
  });

  it('refuses a symbol it cannot draw, an unknown sign and a long label', () => {
    const { visual, problems } = readVisual(
      {
        rows: [
          [
            { icon: 'Unicorn', label: 'Magic' },
            { join: '%%' },
            { icon: 'Tag', label: 'x'.repeat(40) },
          ],
        ],
        caption: '',
      },
      'A.1',
    );
    expect(visual).toBeNull();
    const all = problems.join('\n');
    expect(all).toMatch(/symbol Unicorn/);
    expect(all).toMatch(/joins with %%/);
    expect(all).toMatch(/label runs 40 characters/);
  });
});
