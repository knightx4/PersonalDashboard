import { percent, type Play, type Values } from './types';

const SEED = 0.2;

export function points({ seriesA, seriesB, late }: Values) {
  const seedNow = SEED * (1 - seriesA) * (1 - seriesB);
  // By April 2028 the three-year window opens after the seed round, so the fund's share only fell in it.
  const seed = late ? 0 : seedNow;
  const a = seriesA * (1 - seriesB);
  const total = seed + a + seriesB;
  // Rounded so that 50 points exactly is not called more than 50.
  return { seed, a, b: seriesB, total, changed: Math.round(total * 1e6) > 500_000 };
}

export const ownershipChange: Play = {
  title: 'Do the rounds add up to an ownership change?',
  sections: [
    {
      title: 'At the Series B closing',
      intro: 'Change how much each round sells, then close the Series B two months later.',
      controls: [
        {
          kind: 'choice',
          id: 'late',
          label: 'The Series B closes in',
          options: ['February 2028', 'April 2028'],
          start: 0,
        },
        {
          kind: 'slider',
          id: 'seriesA',
          label: 'Series A bought',
          min: 0.1,
          max: 0.4,
          step: 0.01,
          start: 0.25,
          unit: 'percent',
        },
        {
          kind: 'slider',
          id: 'seriesB',
          label: 'Series B buys',
          min: 0.1,
          max: 0.4,
          step: 0.01,
          start: 0.2,
          unit: 'percent',
        },
      ],
      view: (values) => {
        const at = points(values);
        return {
          headline: {
            label: 'Points gained in three years',
            value: `${Number((at.total * 100).toFixed(1))} points`,
          },
          figures: [
            {
              kind: 'bar',
              max: 1,
              unit: 'percent',
              mark: { at: 0.5, label: 'The line is 50 points. Past it, old losses are limited.' },
              parts: [
                { label: 'Seed fund', value: at.seed, tone: 'basis' },
                { label: 'Series A', value: at.a, tone: 'gain' },
                { label: 'Series B', value: at.b, tone: 'tax2' },
              ],
            },
          ],
          say:
            (at.changed
              ? 'More than 50 points, so this closing is an ownership change and the old losses are limited from here.'
              : 'Not more than 50 points, so there is no ownership change and the old losses stay free.') +
            (values.late
              ? ' The window now opens in April 2025, after the seed round. The fund’s share has only fallen since, so it adds nothing.'
              : ` The window reaches back before the seed round, so the fund’s ${percent(at.seed)} counts.`),
        };
      },
    },
  ],
  leftOut:
    'The seed fund bought 20% in March 2025 and the Series A closed in March 2027. The founders’ shares only fall, and falls are ignored. Moving a closing to change the answer needs advice first: options and binding agreements can count early.',
};
