import { CORPORATE, percent, usd, type Play, type Values } from './types';

/** What $1 a year for 15 years is worth today at 8%. */
const FIFTEEN_YEARS = (1 - 1.08 ** -15) / 0.08;

export function deal({ price, basis, losses }: Values) {
  const gain = price - basis;
  // Losses from after 2017 offset at most 80% of the gain.
  const used = Math.min(losses, gain * 0.8);
  const tax = (gain - used) * CORPORATE;
  const stepUp = (gain / 15) * CORPORATE * FIFTEEN_YEARS;
  return { gain, used, tax, stepUp, assets: price - tax + stepUp, stock: price };
}

export const assetOrStock: Play = {
  title: 'Sell the assets or the shares?',
  sections: [
    {
      title: 'The offer for Ledgerline',
      intro: 'Shares win at first. Give Ledgerline old losses until selling the assets catches up.',
      controls: [
        {
          kind: 'slider',
          id: 'losses',
          label: 'Old losses it can still use',
          min: 0,
          max: 90_000_000,
          step: 2_000_000,
          start: 0,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'price',
          label: 'The buyer offers',
          min: 20_000_000,
          max: 150_000_000,
          step: 5_000_000,
          start: 100_000_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'basis',
          label: 'Tax basis of the assets',
          min: 0,
          max: 20_000_000,
          step: 1_000_000,
          start: 6_000_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const at = deal(values);
        const gap = at.stock - at.assets;
        return {
          headline: {
            label: gap >= 0 ? 'Selling the shares wins by' : 'Selling the assets wins by',
            value: usd(Math.abs(gap)),
          },
          figures: [
            {
              kind: 'columns',
              max: Math.max(at.assets, at.stock),
              columns: [
                {
                  label: 'Sell the assets',
                  parts: [
                    { label: 'Most a buyer could add', value: at.stepUp, tone: 'gain' },
                    {
                      label: 'Left after Ledgerline’s tax',
                      value: values.price - at.tax,
                      tone: 'basis',
                    },
                  ],
                },
                {
                  label: 'Sell the shares',
                  parts: [
                    { label: 'Most a buyer could add', value: 0, tone: 'gain' },
                    { label: 'No tax for Ledgerline', value: at.stock, tone: 'basis' },
                  ],
                },
              ],
            },
          ],
          say:
            at.used === 0
              ? `Selling the assets costs Ledgerline ${usd(at.tax)} now. The buyer’s new deductions are worth ${usd(at.stepUp)} today, because they arrive over 15 years. That gap never closes on its own, whatever the price.`
              : `Old losses cover ${usd(at.used)} of the gain, so Ledgerline’s tax falls to ${usd(at.tax)}, against deductions worth ${usd(at.stepUp)} to the buyer. ` +
                (gap >= 0
                  ? `Selling the assets catches up once losses cover about ${percent(1 - FIFTEEN_YEARS / 15)} of the gain.`
                  : 'The buyer can now pay enough extra to cover the tax and more.'),
        };
      },
    },
  ],
  leftOut:
    'What the shareholders pay on their own gain comes after this, either way. The founders’ section 1202 exclusion is simpler in a sale of shares. Everything the buyer gets new basis in is written off over 15 years, valued at 8%, and no section 382 limit applies to the losses.',
};
