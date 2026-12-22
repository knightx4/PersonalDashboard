import { usd, type Play, type Values } from './types';

/** The long-term tax-exempt rate for December 2026 (Rev. Rul. 2026-24), as the concept states it. */
const RATE = 0.0418;
const YEARS = 20;

export function annualLimit({ value, recent, losses }: Values) {
  const base = Math.max(value - recent, 0);
  const limit = base * RATE;
  // The unused part of a year's limit carries on, so what is used by a year's end is the limits so far.
  const used = Array.from({ length: YEARS }, (_, year) => Math.min(limit * (year + 1), losses));
  return { base, limit, used, years: limit > 0 ? losses / limit : Infinity };
}

export const limit382: Play = {
  title: 'How fast can the old losses be used?',
  sections: [
    {
      title: 'After an ownership change',
      intro: 'Shrink the company’s value or grow its losses until the limit starts to bite.',
      presets: [
        {
          label: 'Ledgerline’s Series B',
          values: { value: 40_000_000, recent: 5_000_000, losses: 1_200_000 },
        },
        {
          label: 'When it bites',
          values: { value: 10_000_000, recent: 0, losses: 8_000_000 },
        },
      ],
      controls: [
        {
          kind: 'slider',
          id: 'value',
          label: 'Company’s value just before',
          min: 1_000_000,
          max: 50_000_000,
          step: 1_000_000,
          start: 40_000_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'recent',
          label: 'Put in during the last two years',
          min: 0,
          max: 10_000_000,
          step: 500_000,
          start: 5_000_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'losses',
          label: 'Old losses',
          min: 200_000,
          max: 20_000_000,
          step: 200_000,
          start: 1_200_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const { losses, recent } = values;
        const { base, limit, used, years } = annualLimit(values);
        const last = used[YEARS - 1];
        const less = recent > 0 ? `${usd(values.value)} less ${usd(recent)} of recent money, ` : '';
        return {
          headline: { label: 'Old losses usable each year', value: usd(limit) },
          figures: [
            {
              kind: 'run',
              label: 'Share of the old losses used by the end of each year',
              from: 'Year 1',
              to: `Year ${YEARS}`,
              shares: used.map((amount) => amount / losses),
            },
          ],
          say:
            limit === 0
              ? 'All of the value came from money put in during the last two years, which does not count. The limit is zero, so none of the old losses can be used.'
              : `${less || `${usd(base)} `}times 4.18% is ${usd(limit)} a year. ` +
                (years <= 1
                  ? `That is at least the ${usd(losses)} of old losses, so they can all be used in the first year and the limit does no harm.`
                  : last < losses
                    ? `After ${YEARS} years, ${usd(losses - last)} of the losses is still waiting. They don’t expire, but a deduction that far off is worth little today.`
                    : `Using all ${usd(losses)} takes about ${Math.max(2, Math.round(years))} years.`),
        };
      },
    },
  ],
  leftOut:
    'Assumes enough income each year to use the whole limit, and leaves out built-in gains, the split of the year of the change, and the separate rule that losses offset only 80% of income. If the old business stops within two years, the limit is zero.',
};
