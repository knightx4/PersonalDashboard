import { OWNER, percent, usd, type Play, type Values } from './types';

// Founder A's half of Ledgerline, as the concept's worked example gives it.
const BASIS = 35_000;
/** Her half of what the property was worth when it went in: her basis for section 1202. */
const WORTH_AT_START = 830_000;
/** The part of a 50% or 75% exclusion left taxable: up to 28%, plus the 3.8% tax. */
const PARTIAL = 0.318;

export function exclusion({ price, held, issued }: Values) {
  const newRules = issued === 1;
  const share = newRules
    ? held >= 5
      ? 1
      : held >= 4
        ? 0.75
        : held >= 3
          ? 0.5
          : 0
    : held > 5
      ? 1
      : 0;
  const cap = Math.max(newRules ? 15_000_000 : 10_000_000, 10 * WORTH_AT_START);
  const gain = price - BASIS;
  const eligible = Math.max(price - WORTH_AT_START, 0);
  // Section 1202(b)(1) caps the gain the exclusion is worked out on, before the percentage.
  const counted = share > 0 ? Math.min(eligible, cap) : 0;
  const excluded = counted * share;
  const partial = counted - excluded;
  const tax = partial * PARTIAL + (gain - counted) * OWNER;
  return {
    share,
    cap,
    gain,
    excluded,
    capped: share > 0 && eligible > cap,
    tax,
    without: gain * OWNER,
  };
}

export const qsbs: Play = {
  title: 'How much of Founder A’s gain is tax-free?',
  sections: [
    {
      title: 'Founder A sells her shares',
      intro: 'Sell a little too early, then raise the price until the cap stops the tax-free part.',
      controls: [
        {
          kind: 'choice',
          id: 'issued',
          label: 'Her stock was issued',
          options: ['January 2025', 'After 4 July 2025'],
          start: 0,
        },
        {
          kind: 'slider',
          id: 'held',
          label: 'She has held it for',
          min: 2,
          max: 8,
          step: 0.5,
          start: 5.5,
          unit: 'years',
        },
        {
          kind: 'slider',
          id: 'price',
          label: 'She sells for',
          min: 1_000_000,
          max: 40_000_000,
          step: 500_000,
          start: 24_000_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const { price, issued } = values;
        const at = exclusion(values);
        const taxed = at.gain - at.excluded;
        const saved = at.without - at.tax;
        const wait = issued
          ? 'The first step comes at three years, when half the gain can be tax-free.'
          : 'Stock issued before 5 July 2025 needs more than five years; one day less gives nothing.';
        return {
          headline: { label: 'Federal tax', value: usd(at.tax) },
          figures: [
            {
              kind: 'bar',
              max: 40_000_000,
              parts: [
                { label: 'Tax-free gain', value: at.excluded, tone: 'free' },
                { label: 'Taxed gain', value: taxed, tone: 'gain' },
                { label: 'Her basis', value: BASIS, tone: 'basis' },
              ],
            },
          ],
          say:
            at.share === 0
              ? `Too early: nothing is excluded. ${wait}`
              : `${at.share === 1 ? 'All' : percent(at.share)} of the gain that qualifies is tax-free, which saves ${usd(saved)}. ` +
                (at.capped
                  ? `At ${usd(price)} she is over the ${usd(at.cap)} cap, so everything above it is taxed.`
                  : `She is under the ${usd(at.cap)} cap. The first ${usd(WORTH_AT_START - BASIS)} of gain is taxed whatever she does, because it was there before Ledgerline was formed.`),
        };
      },
    },
  ],
  leftOut:
    'Assumes the stock qualifies, she has used none of her cap on Ledgerline before, and the top federal rates: 23.8%, or 31.8% on the taxed part of a 50% or 75% exclusion. No state tax. The cap for later stock is the 2026 amount; it rises with inflation.',
};
