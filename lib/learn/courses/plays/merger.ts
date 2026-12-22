import { OWNER, usd, type Play, type Values } from './types';

// Founder A's 24% of a $100,000,000 merger, as the concept's worked example gives it.
const RECEIVED = 24_000_000;
const BASIS = 35_000;
/** Gain already there when Ledgerline was formed, which section 1202 never excludes. */
const OLD_GAIN = 795_000;
const CAP = 10_000_000;

export function merge({ stock, exclusion }: Values) {
  const taxFree = stock >= 0.8;
  const gain = RECEIVED - BASIS;
  const cash = RECEIVED * (1 - stock);
  const recognized = taxFree ? Math.min(gain, cash) : gain;
  const excluded = exclusion ? Math.min(CAP, recognized, gain - OLD_GAIN) : 0;
  return {
    taxFree,
    cash,
    recognized,
    excluded,
    waiting: gain - recognized,
    tax: (recognized - excluded) * OWNER,
  };
}

export const merger: Play = {
  title: 'How much of the price has to be stock?',
  sections: [
    {
      title: 'The buyer’s offer to Founder A',
      intro: 'Swap stock for cash and watch what happens at 80%.',
      controls: [
        {
          kind: 'switch',
          id: 'exclusion',
          label: 'Her stock qualifies for the section 1202 exclusion',
          start: 1,
        },
        {
          kind: 'slider',
          id: 'stock',
          label: 'Paid in the buyer’s voting stock',
          min: 0,
          max: 1,
          step: 0.05,
          start: 0.85,
          unit: 'percent',
        },
      ],
      view: (values) => {
        const at = merge(values);
        return {
          headline: { label: 'Her federal tax now', value: usd(at.tax) },
          figures: [
            {
              kind: 'line',
              label: 'Paid in stock',
              share: values.stock,
              mark: 0.8,
              markLabel: 'The line is 80% voting stock.',
              ok: at.taxFree,
            },
            {
              kind: 'bar',
              max: RECEIVED,
              parts: [
                { label: 'Gain taxed now', value: at.recognized - at.excluded, tone: 'tax' },
                { label: 'Gain excluded', value: at.excluded, tone: 'free' },
                { label: 'Gain waiting in the new stock', value: at.waiting, tone: 'gain' },
                { label: 'Her basis', value: BASIS, tone: 'basis' },
              ],
            },
          ],
          say: at.taxFree
            ? at.cash > 0
              ? `A tax-free reorganization. Only her ${usd(at.cash)} of cash counts as gain now${at.excluded >= at.recognized ? ', and the exclusion covers it' : ''}. The rest waits until she sells the buyer’s stock.`
              : 'All stock, so no gain counts now. All of it waits until she sells the buyer’s stock.'
            : `Below 80% it is an ordinary sale. The whole ${usd(at.recognized)} gain counts now, even the part paid in stock she has not sold.`,
        };
      },
    },
  ],
  leftOut:
    'A reverse triangular merger that meets the other rules, with every shareholder paid in the same mix. Gain waiting in the new stock can still use what is left of her $10,000,000 cap later. No state tax.',
};
