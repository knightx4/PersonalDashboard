import { CORPORATE, OWNER, percent, usd, type Play, type Values } from './types';

// Ledgerline's formation, as the concept's worked example gives it.
const CASH = 100_000;
const GEAR = { basis: 30_000, value: 20_000 };
const CODE_WORTH = 1_600_000;

export function formation({ cost, worth, loan, sellCode, sellShares }: Values) {
  const stockBasis = CASH + GEAR.basis + cost - loan;
  const stockValue = CASH + GEAR.value + worth - loan;
  const codeGain = worth - cost;
  const corporateTax = sellCode ? codeGain * CORPORATE : 0;
  const valueLeft = stockValue - corporateTax;
  const saleGain = valueLeft - stockBasis;
  const ownerTax = sellShares ? saleGain * OWNER : 0;
  return {
    stockBasis,
    stockValue,
    stockGain: stockValue - stockBasis,
    codeGain,
    corporateTax,
    valueLeft,
    saleGain,
    ownerTax,
    tax: corporateTax + ownerTax,
    left: valueLeft - ownerTax,
  };
}

export const basisBothSides: Play = {
  title: 'One gain, two places',
  sections: [
    {
      title: 'First, what basis does',
      intro: 'Your gain is the price minus your basis, which is usually what you paid.',
      controls: [
        {
          kind: 'slider',
          id: 'paid',
          label: 'You bought a laptop for',
          min: 0,
          max: 2000,
          step: 50,
          start: 1000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'price',
          label: 'You sell it for',
          min: 0,
          max: 2000,
          step: 50,
          start: 1500,
          unit: 'usd',
        },
      ],
      view: ({ paid, price }) => ({
        figures: [
          {
            kind: 'bar',
            max: 2000,
            parts: [
              { label: 'Basis you get back', value: Math.min(paid, price), tone: 'basis' },
              { label: 'Gain', value: Math.max(price - paid, 0), tone: 'gain' },
            ],
          },
        ],
        say:
          `${usd(price)} price − ${usd(paid)} basis = ` +
          (price > paid
            ? `${usd(price - paid)} of gain.`
            : price < paid
              ? `a ${usd(paid - price)} loss.`
              : 'no gain.'),
      }),
    },
    {
      title: 'Ledgerline is formed',
      intro: 'Give the code a cost and watch both gains shrink together.',
      controls: [
        {
          kind: 'slider',
          id: 'cost',
          label: 'The code cost the founders',
          min: 0,
          max: 1_500_000,
          step: 50_000,
          start: 0,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'worth',
          label: 'The code is now worth',
          min: CODE_WORTH,
          max: 3_000_000,
          step: 50_000,
          start: CODE_WORTH,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'loan',
          label: 'Loan Ledgerline took over',
          min: 0,
          max: 130_000,
          step: 10_000,
          start: 60_000,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const { cost, worth, loan } = values;
        const at = formation({ ...values, sellCode: 0, sellShares: 0 });
        const carried =
          cost > 0
            ? `The code’s ${usd(cost)} cost carries into both places, so each gain is ${usd(cost)} smaller.`
            : 'The founders wrote the code themselves, so it has no basis and its whole value is gain, in both places.';
        const grown =
          worth > CODE_WORTH
            ? ` Its ${usd(worth - CODE_WORTH)} of growth is in both gains too.`
            : '';
        return {
          figures: [
            {
              kind: 'columns',
              max: 3_120_000,
              columns: [
                {
                  label: 'Founders’ shares',
                  note: `Worth ${usd(at.stockValue)}`,
                  parts: [
                    { label: 'Gain waiting', value: at.stockGain, tone: 'gain' },
                    { label: 'Basis', value: at.stockBasis, tone: 'basis' },
                  ],
                },
                {
                  label: 'Ledgerline’s code',
                  note: `Worth ${usd(worth)}`,
                  parts: [
                    { label: 'Gain waiting', value: at.codeGain, tone: 'gain' },
                    { label: 'Basis', value: cost, tone: 'basis' },
                  ],
                },
              ],
            },
          ],
          say: `${carried}${grown} The ${usd(loan)} loan comes off the shares’ value and their basis alike, so it never changes the gain.`,
        };
      },
    },
    {
      title: 'Sell, and see who pays',
      intro: 'This uses the numbers you set above. Try each switch alone, then both.',
      controls: [
        { kind: 'switch', id: 'sellCode', label: 'Ledgerline sells the code', start: 0 },
        { kind: 'switch', id: 'sellShares', label: 'The founders sell their shares', start: 0 },
      ],
      view: (values) => {
        const at = formation(values);
        const { sellCode, sellShares } = values;
        return {
          headline: { label: 'Total tax', value: usd(at.tax) },
          figures: [
            {
              kind: 'bar',
              max: at.stockValue,
              parts: [
                {
                  label: `Ledgerline’s tax, ${percent(CORPORATE)}`,
                  value: at.corporateTax,
                  tone: 'tax',
                },
                { label: `Founders’ tax, ${percent(OWNER)}`, value: at.ownerTax, tone: 'tax2' },
                {
                  label: sellShares ? 'Founders keep' : 'Value of the shares',
                  value: at.left,
                  tone: 'rest',
                },
              ],
            },
          ],
          say:
            sellCode && sellShares
              ? `Taxed twice. Ledgerline pays 21% of its ${usd(at.codeGain)} gain. That leaves the shares worth ${usd(at.valueLeft)}, and the founders pay 23.8% of their ${usd(at.saleGain)} gain on them.`
              : sellCode
                ? `Ledgerline pays 21% of its ${usd(at.codeGain)} gain. The money is still inside the company, and the founders’ own gain is still waiting in their shares.`
                : sellShares
                  ? `The founders pay 23.8% of their ${usd(at.stockGain)} gain. The code’s ${usd(at.codeGain)} gain is still inside Ledgerline, waiting for whoever owns it next.`
                  : 'Nobody has sold anything, so there is no tax. Both gains are waiting.',
        };
      },
    },
  ],
  leftOut:
    'No investors yet, no amortization of the code, shares held over a year, top federal rate for the founders, no state tax and no section 1202 exclusion. The two gains differ by $10,000 because the laptops are worth less than their basis. The loan stops at $130,000 because a loan above the basis of everything put in is taxed at formation.',
};
