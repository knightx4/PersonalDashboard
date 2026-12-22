import { CORPORATE, OWNER, usd, type Play, type Values } from './types';

/** An owner's top rate on interest: 37% plus the 3.8% tax. */
const INTEREST = 0.408;

export function loanOrEquity({ principal, rate, years }: Values) {
  const paid = principal * rate * years;
  const asLoan = paid * (INTEREST - CORPORATE);
  return {
    paid,
    asLoan,
    onPayments: paid * OWNER,
    onPrincipal: principal * OWNER,
    recast: (paid + principal) * OWNER,
  };
}

export const ownerLoan: Play = {
  title: 'What if the IRS calls the loan equity?',
  sections: [
    {
      title: 'The founders’ bridge loan',
      intro: 'Total tax, the company’s and the founders’, from lending to repayment.',
      controls: [
        {
          kind: 'slider',
          id: 'principal',
          label: 'The founders lend',
          min: 50_000,
          max: 1_000_000,
          step: 50_000,
          start: 300_000,
          unit: 'usd',
        },
        {
          kind: 'slider',
          id: 'rate',
          label: 'Interest',
          min: 0.04,
          max: 0.12,
          step: 0.01,
          start: 0.08,
          unit: 'percent',
        },
        {
          kind: 'slider',
          id: 'years',
          label: 'Repaid after',
          min: 1,
          max: 10,
          step: 1,
          start: 3,
          unit: 'years',
        },
      ],
      view: (values) => {
        const at = loanOrEquity(values);
        return {
          headline: { label: 'Extra tax if it is recast', value: usd(at.recast - at.asLoan) },
          figures: [
            {
              kind: 'columns',
              max: Math.max(at.recast, at.asLoan),
              columns: [
                {
                  label: 'It stays a loan',
                  parts: [
                    { label: 'Tax on getting it back', value: 0, tone: 'tax' },
                    { label: 'Tax on the interest', value: at.asLoan, tone: 'tax2' },
                  ],
                },
                {
                  label: 'Recast as equity',
                  parts: [
                    { label: 'Tax on getting it back', value: at.onPrincipal, tone: 'tax' },
                    { label: 'Tax on the payments', value: at.onPayments, tone: 'tax2' },
                  ],
                },
              ],
            },
          ],
          say: `As a loan, the ${usd(values.principal)} comes back tax-free, and Ledgerline’s deduction offsets part of the founders’ tax on ${usd(at.paid)} of interest. As equity, every payment can be a dividend, the ${usd(values.principal)} included. That is where most of the cost is.`,
        };
      },
    },
  ],
  leftOut:
    'Interest is paid each year and the whole amount is repaid at the end. Ledgerline has enough income to use the deduction and enough E&P to make every payment a dividend if it is equity. Top federal rates: 40.8% on interest, 23.8% on dividends.',
};
