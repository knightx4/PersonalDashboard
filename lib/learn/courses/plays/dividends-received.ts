import { CORPORATE, usd, type Play, type Values } from './types';

const DIVIDEND = 20_000;
const FULL = DIVIDEND * 0.5;
const LOW = -25_000;
const HIGH = 25_000;
const STEP = 1_000;

export function deduction({ operations }: Values) {
  const before = DIVIDEND + operations;
  // Section 246(b)(2): no limit when the full deduction makes or adds to a loss.
  const lifted = before - FULL < 0;
  const allowed = lifted ? FULL : Math.min(FULL, 0.5 * before);
  return { before, lifted, allowed, after: before - allowed };
}

export const dividendsReceived: Play = {
  title: 'The deduction that comes back when you earn less',
  sections: [
    {
      title: 'Ledgerline’s $20,000 dividend',
      intro: 'Slide the year from good to bad. The deduction shrinks, then jumps back.',
      presets: [
        { label: 'Thin year', values: { operations: -5_000 } },
        { label: 'Worse year', values: { operations: -12_000 } },
      ],
      controls: [
        {
          kind: 'slider',
          id: 'operations',
          label: 'Profit or loss from operations',
          min: LOW,
          max: HIGH,
          step: STEP,
          start: -5_000,
          unit: 'usd',
        },
      ],
      view: ({ operations }) => {
        const at = deduction({ operations });
        const run = Array.from(
          { length: (HIGH - LOW) / STEP + 1 },
          (_, index) => deduction({ operations: LOW + index * STEP }).allowed / FULL,
        );
        return {
          headline: { label: 'Deduction', value: usd(at.allowed) },
          figures: [
            {
              kind: 'run',
              label: 'The deduction at each level of profit',
              from: `${usd(-LOW)} loss`,
              to: `${usd(HIGH)} profit`,
              shares: run,
              at: (operations - LOW) / STEP,
            },
            {
              kind: 'rows',
              total: true,
              rows: [
                { label: 'Income before the deduction', value: usd(at.before) },
                { label: 'Deduction', value: usd(-at.allowed) },
                {
                  label: at.after < 0 ? 'Loss to carry forward' : 'Taxable income',
                  value: usd(at.after),
                },
              ],
            },
          ],
          say: at.lifted
            ? `The full ${usd(FULL)} would leave a loss, so the limit is lifted and all of it is allowed.`
            : at.allowed < FULL
              ? `The full ${usd(FULL)} would leave income rather than a loss, so the deduction is held to half of ${usd(at.before)}. That costs ${usd((FULL - at.allowed) * CORPORATE)} of tax.`
              : `Income is high enough that half of it is at least ${usd(FULL)}, so the whole deduction is allowed.`,
        };
      },
    },
  ],
  leftOut:
    'Ledgerline owns under 20% of the bank, so the rate is 50%, and it has held the shares long enough. No other deductions.',
};
