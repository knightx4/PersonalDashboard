import { OWNER, usd, type Play, type Values } from './types';

const PAID = 500_000;
const SHARE = 0.4;
const BASIS = 35_000;

export function layers({ current, accumulated }: Values) {
  const fromCurrent = Math.min(PAID, current);
  const fromAccumulated = Math.min(PAID - fromCurrent, Math.max(accumulated, 0));
  const left = (PAID - fromCurrent - fromAccumulated) * SHARE;
  const basis = Math.min(left, BASIS);
  return {
    current: fromCurrent * SHARE,
    accumulated: fromAccumulated * SHARE,
    basis,
    gain: left - basis,
  };
}

export const distribution: Play = {
  title: 'Follow Founder A’s $200,000 down the layers',
  sections: [
    {
      title: 'A $500,000 distribution',
      intro: 'Press Next to fill each layer in order. Then change the E&P and see where it lands.',
      controls: [
        {
          kind: 'steps',
          id: 'step',
          labels: ['current E&P', 'past years’ E&P', 'her basis', 'whatever is left'],
        },
        {
          kind: 'slider',
          id: 'current',
          label: 'Current E&P',
          min: 0,
          max: 600_000,
          step: 50_000,
          start: 300_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'accumulated',
          label: 'E&P from past years',
          min: -400_000,
          max: 400_000,
          step: 50_000,
          start: -400_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const { step, accumulated } = values;
        const at = layers(values);
        const placed = {
          current: at.current,
          accumulated: step >= 1 ? at.accumulated : 0,
          basis: step >= 2 ? at.basis : 0,
          gain: step >= 3 ? at.gain : 0,
        };
        const sum = placed.current + placed.accumulated + placed.basis + placed.gain;
        const tax = (placed.current + placed.accumulated + placed.gain) * OWNER;
        const say = [
          at.current > 0
            ? `Current E&P comes first. Her 40% share of it makes ${usd(at.current)} of her money a dividend, whatever happened in earlier years.`
            : 'There is no current E&P this year, so nothing is a dividend yet.',
          at.accumulated > 0
            ? `Past years’ E&P comes next, and makes another ${usd(at.accumulated)} a dividend.`
            : accumulated < 0
              ? 'Past years are a deficit. It adds no dividend, and it does not cancel the current year’s either.'
              : 'Nothing more is a dividend: either the current year covered it all or past years left nothing.',
          at.basis > 0
            ? `With no E&P left, ${usd(at.basis)} is her own ${usd(BASIS)} basis coming back, tax-free. Her basis falls to ${usd(BASIS - at.basis)}.`
            : 'E&P covered all of it, so her basis is untouched.',
          at.gain > 0
            ? `Her basis is used up, so the last ${usd(at.gain)} is capital gain.`
            : 'Nothing is left over, so there is no capital gain.',
        ][step];
        return {
          headline: { label: step === 3 ? 'Her tax' : 'Her tax so far', value: usd(tax) },
          figures: [
            {
              kind: 'bar',
              max: PAID * SHARE,
              parts: [
                { label: 'Dividend, from current E&P', value: placed.current, tone: 'tax' },
                { label: 'Dividend, from past E&P', value: placed.accumulated, tone: 'tax2' },
                { label: 'Her basis back, tax-free', value: placed.basis, tone: 'basis' },
                { label: 'Capital gain', value: placed.gain, tone: 'gain' },
                { label: 'Not placed yet', value: PAID * SHARE - sum, tone: 'rest' },
              ],
            },
          ],
          say,
        };
      },
    },
  ],
  leftOut:
    'Paid to every owner in proportion. Dividends and long-term gain are both taxed at 23.8%, so what changes her tax is how much comes back as basis.',
};
