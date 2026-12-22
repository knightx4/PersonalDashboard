import { OWNER, percent, usd, type Play, type Values } from './types';

const OUTSTANDING = 100_000_000;
const HERS = 24_000_000;
const PER_SHARE = 0.5;

export function redemption({ shares, basis, married }: Values) {
  // With attribution she is treated as owning her spouse's 24 million too.
  const counted = married ? HERS * 2 : HERS;
  const before = counted / OUTSTANDING;
  const after = (counted - shares) / (OUTSTANDING - shares);
  const line = before * 0.8;
  const sale = after < line && after < 0.5;
  const paid = shares * PER_SHARE;
  const basisUsed = (shares / HERS) * basis;
  const taxed = sale ? paid - basisUsed : paid;
  return { before, after, line, sale, paid, basisUsed, taxed, tax: taxed * OWNER };
}

export const buyback: Play = {
  title: 'Is the buyback a sale or a dividend?',
  sections: [
    {
      title: 'Ledgerline buys Founder B’s shares',
      intro: 'Buy back fewer shares until it stops being a sale. Then marry the founders.',
      controls: [
        {
          kind: 'switch',
          id: 'married',
          label: 'She is married to Founder A',
          start: 0,
        },
        {
          kind: 'slider',
          id: 'shares',
          label: 'Shares bought back',
          min: 1_000_000,
          max: HERS,
          step: 500_000,
          start: 12_000_000,
          unit: 'shares',
        },
        {
          kind: 'slider',
          id: 'basis',
          label: 'Her basis in all her shares',
          min: 0,
          max: 10_500_000,
          step: 35_000,
          start: 35_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const at = redemption(values);
        const whose = values.married ? 'Counting her spouse’s shares, she' : 'She';
        return {
          headline: {
            label: at.sale ? 'A sale. Her tax' : 'A dividend. Her tax',
            value: usd(at.tax),
          },
          figures: [
            {
              kind: 'line',
              label: 'Her share afterwards',
              share: at.after,
              mark: at.line,
              max: 0.5,
              markLabel: `The line is ${percent(at.line)}: 80% of the ${percent(at.before)} she had. She must end below it.`,
              ok: at.sale,
            },
            {
              kind: 'rows',
              total: true,
              rows: [
                { label: 'She is paid', value: usd(at.paid) },
                { label: 'Basis she can use', value: usd(at.sale ? at.basisUsed : 0) },
                { label: 'Taxed', value: usd(at.taxed) },
              ],
            },
          ],
          say: at.sale
            ? `${whose} went from ${percent(at.before)} to ${percent(at.after)}, a big enough drop to count as a sale. Only the amount over her basis is taxed.`
            : `${whose} went from ${percent(at.before)} to ${percent(at.after)}, not a big enough drop. Every dollar is a dividend${at.basisUsed > 0 ? `, and the ${usd(at.basisUsed)} of basis moves to the shares still held` : ''}.`,
        };
      },
    },
  ],
  leftOut:
    'Tests only the substantially disproportionate route; a smaller drop can still be argued as a meaningful reduction. Ledgerline has enough E&P to cover the payment, and pays $0.50 a share. In 2029 it is too early for the section 1202 exclusion, which only a sale can use.',
};
