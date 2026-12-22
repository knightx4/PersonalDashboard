import { CORPORATE, percent, usd, type Play, type Values } from './types';

const BOOK = 1_145_000;
/** Bad debt reserve not yet deductible, and start-up costs amortized for tax only. */
const RESERVE = 12_000;
const STARTUP = 4_000;

export function provide({ ahead, carryforward, never }: Values) {
  const taxable = BOOK + never + RESERVE - STARTUP - ahead - carryforward;
  const current = taxable * CORPORATE;
  const deferred = (ahead + carryforward + STARTUP - RESERVE) * CORPORATE;
  const total = current + deferred;
  return { taxable, current, deferred, total, rate: total / BOOK };
}

export const provision: Play = {
  title: 'What moves the tax expense, and what only moves its timing?',
  sections: [
    {
      title: 'Ledgerline’s 2026 provision',
      intro: 'The first two sliders only shift tax between halves. The third changes the total.',
      controls: [
        {
          kind: 'slider',
          id: 'ahead',
          label: 'Tax depreciation ahead of the books',
          min: 50_000,
          max: 500_000,
          step: 50_000,
          start: 250_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'carryforward',
          label: '2025 loss used this year',
          min: 0,
          max: 400_000,
          step: 50_000,
          start: 400_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'never',
          label: 'Costs that are never deductible, net',
          min: 0,
          max: 200_000,
          step: 10_000,
          start: 10_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const at = provide(values);
        return {
          headline: { label: 'Total tax expense', value: usd(at.total) },
          figures: [
            {
              kind: 'bar',
              max: (BOOK + 200_000) * CORPORATE,
              parts: [
                { label: 'Current: this year’s return', value: at.current, tone: 'basis' },
                { label: 'Deferred: other years’ returns', value: at.deferred, tone: 'gain' },
              ],
            },
            {
              kind: 'rows',
              rows: [
                { label: 'Taxable income on the return', value: usd(at.taxable) },
                { label: 'Effective rate on book profit', value: percent(at.rate) },
              ],
            },
          ],
          say: `Book profit is ${usd(BOOK)} whatever you do. Depreciation and the loss only move tax between this return and other years’, so the total stays the same. Costs that are never deductible add 21% of ${usd(values.never)} for good${values.never > 0 ? `, which is why the rate is ${percent(at.rate)} and not 21%` : ', and with none of them the rate is exactly 21%'}.`,
        };
      },
    },
  ],
  leftOut:
    'Federal tax only, no valuation allowance and no change in the rate. The third slider is meals and penalties less tax-exempt interest.',
};
