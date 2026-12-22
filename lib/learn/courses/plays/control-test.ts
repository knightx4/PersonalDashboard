import { percent, usd, type Play, type Values } from './types';

const LLC_SHARES = 8_000_000;
/** $1,660,000 of value over 8,000,000 shares. */
const PER_SHARE = 0.2075;
const GAIN = 1_590_000;

export function control({ shares, cash }: Values) {
  const transferors = cash ? 1 : LLC_SHARES / (LLC_SHARES + shares);
  // Exactly 80% is enough: the test is "at least".
  const met = transferors >= 0.8;
  return { transferors, met, gain: met ? 0 : GAIN, pay: shares * PER_SHARE };
}

export const controlTest: Play = {
  title: 'How much can the adviser get before it sinks the deal?',
  sections: [
    {
      title: 'The design adviser joins',
      intro: 'Give her more shares for her work until the LLC falls below 80%.',
      controls: [
        {
          kind: 'switch',
          id: 'cash',
          label: 'She also buys some of her shares with cash',
          start: 0,
        },
        {
          kind: 'slider',
          id: 'shares',
          label: 'Shares she gets for work',
          min: 0,
          max: 4_000_000,
          step: 80_000,
          start: 160_000,
          unit: 'shares',
        },
      ],
      view: (values) => {
        const { transferors, met, gain, pay } = control(values);
        return {
          headline: { label: 'Gain the LLC is taxed on', value: usd(gain) },
          figures: [
            {
              kind: 'line',
              label: 'Owned by people who put in property',
              share: transferors,
              mark: 0.8,
              markLabel: 'The line is the 80% control test.',
              ok: met,
            },
            { kind: 'rows', rows: [{ label: 'Her pay, taxed as income', value: usd(pay) }] },
          ],
          say: values.cash
            ? 'Because she puts in cash too, all her shares count and the group owns 100%. The cash has to be real: at least 10% of what her work shares are worth. Those shares are still pay.'
            : met
              ? `The LLC owns ${percent(transferors)}, so section 351 holds and only her pay is taxed.`
              : `Work is not property, so her shares don’t count. The LLC owns ${percent(transferors)}, section 351 fails, and it is taxed on its whole ${usd(GAIN)} gain with no cash to pay it.`,
        };
      },
    },
  ],
  leftOut:
    'Her shares vest at once and are worth $0.2075 each however many she gets. With vesting, she would be taxed as they vest unless she files an 83(b) election.',
};
