import { CORPORATE, usd, type Play, type Values } from './types';

const BASE = 513_000;
export const FLOOR = BASE * 0.01;

export function twoYears({ gift }: Values) {
  const yearly = 2 * Math.max(gift - FLOOR, 0);
  const bunched = Math.max(2 * gift - FLOOR, 0);
  return { given: 2 * gift, yearly, bunched };
}

export const gifts: Play = {
  title: 'Give every year, or every second year?',
  sections: [
    {
      title: 'The same money, two ways',
      intro: 'Both columns give the school the same amount over two years.',
      controls: [
        {
          kind: 'slider',
          id: 'gift',
          label: 'Average gift a year',
          min: 1_000,
          max: 25_000,
          step: 1_000,
          start: 8_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const { given, yearly, bunched } = twoYears(values);
        const more = bunched - yearly;
        const column = (label: string, note: string, deducted: number) => ({
          label,
          note,
          parts: [
            { label: 'Lost to the floor', value: given - deducted, tone: 'gain' as const },
            { label: 'Deducted', value: deducted, tone: 'free' as const },
          ],
        });
        return {
          figures: [
            {
              kind: 'columns',
              max: 50_000,
              columns: [
                column('Every year', `${usd(values.gift)} twice`, yearly),
                column('Every second year', `${usd(given)} once`, bunched),
              ],
            },
          ],
          say:
            bunched === 0
              ? `Even bunched, the gift is under the ${usd(FLOOR)} floor, so nothing is deducted either way.`
              : yearly === 0
                ? `Given yearly, every gift is under the ${usd(FLOOR)} floor and nothing is deducted. Bunched, ${usd(bunched)} is, which saves ${usd(bunched * CORPORATE)} of tax.`
                : `The floor takes ${usd(FLOOR)} in each year with a gift. Giving in one year instead of two pays it once, which deducts ${usd(more)} more and saves ${usd(more * CORPORATE)} of tax.`,
        };
      },
    },
  ],
  leftOut:
    'Assumes the same $513,000 of income in both years. Every gift here is under the 10% cap of $51,300, so what the floor takes is lost and does not carry forward.',
};
