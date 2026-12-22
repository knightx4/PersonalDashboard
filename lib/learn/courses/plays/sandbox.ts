import { CORPORATE, OWNER, usd, type Play, type Values, type View } from './types';

const BASIS = 35_000;
/** Her half of the property's value when Ledgerline was formed. */
const WORTH_AT_START = 830_000;
const CAP = 10_000_000;
/** Self-created code is ordinary income, at the top rate. */
const ORDINARY = 0.37;
const ASSET_BASIS = 6_000_000;
const DIVIDEND = 500_000;
/** The LLC's 8,000,000 shares out of 10,400,000 once the adviser has 2,400,000. */
const DILUTION = 8 / 10.4;
const CASH_PART = 0.15;

export const MERGER = 0;
export const SHARES = 1;
export const ASSETS = 2;

/** One company's life under the choices made, and what Founder A keeps at the end of it. */
export function life(values: Values) {
  const { adviser, spoiled, dividend, trust, year, deal, price } = values;
  const kept = adviser ? DILUTION : 1;
  const stake = 0.24 * kept;

  const formationTax = adviser ? (WORTH_AT_START - BASIS) * ORDINARY : 0;
  const basis = adviser ? WORTH_AT_START : BASIS;

  const dividendPaid = dividend ? DIVIDEND * 0.4 * kept : 0;
  const dividendTax = dividendPaid * OWNER;

  const worth = price - (dividend ? DIVIDEND : 0);
  const companyTax = deal === ASSETS ? (worth - ASSET_BASIS) * CORPORATE : 0;
  const hers = (worth - companyTax) * stake;

  let taxNow = 0;
  let taxLater = 0;
  let excluded = 0;
  // A trust she gives shares to is a holder of its own, with its own cap.
  for (const part of trust ? [2 / 3, 1 / 3] : [1]) {
    const gain = (hers - basis) * part;
    const qualifies = Math.max(gain - (WORTH_AT_START - basis) * part, 0);
    const recognized = deal === MERGER ? Math.min(gain, hers * part * CASH_PART) : gain;
    // Old stock needs more than five years: January 2025 to 2029 is too short.
    const now = !spoiled && year === 1 ? Math.min(CAP, recognized, qualifies) : 0;
    // The buyer's stock keeps her holding period, and she sells it once five years have passed.
    const later =
      !spoiled && deal === MERGER ? Math.min(CAP - now, gain - recognized, qualifies - now) : 0;
    taxNow += (recognized - now) * OWNER;
    taxLater += (gain - recognized - later) * OWNER;
    excluded += now + later;
  }
  const saleTax = taxNow + taxLater;
  return {
    stake,
    formationTax,
    dividendPaid,
    dividendTax,
    companyTax,
    herCompanyTax: companyTax * stake,
    hers,
    taxNow,
    taxLater,
    saleTax,
    excluded,
    keeps: hers - saleTax + dividendPaid - dividendTax - formationTax,
  };
}

/** The course's own route: a clean formation, no dividend, and the 2030 merger. */
export const COURSE = {
  adviser: 0,
  spoiled: 0,
  dividend: 0,
  trust: 0,
  year: 1,
  deal: MERGER,
  price: 100_000_000,
};

const running = (values: Values): View['headline'] => ({
  label: 'Founder A’s family keeps',
  value: usd(life(values).keeps),
});

export const sandbox: Play = {
  title: 'Run Ledgerline from formation to sale',
  sections: [
    {
      title: '2025: Ledgerline is formed',
      intro: 'Each choice changes the same number: what Founder A’s family keeps at the end.',
      controls: [
        {
          kind: 'switch',
          id: 'adviser',
          label: 'Give a design adviser 23% for her work',
          start: 0,
        },
        {
          kind: 'switch',
          id: 'spoiled',
          label: 'Buy back 10% of the stock a few months later',
          start: 0,
        },
      ],
      view: (values) => {
        const at = life(values);
        return {
          headline: running(values),
          figures: [],
          say:
            (values.adviser
              ? `The LLC falls below 80%, so section 351 fails. Founder A owes ${usd(at.formationTax)} at once on code she has not sold, and her final share is ${(at.stake * 100).toFixed(1)}% instead of 24%.`
              : 'The LLC keeps control, so section 351 holds and forming the company costs nothing.') +
            (values.spoiled
              ? ' The buyback is more than 5% of the stock within a year of her shares being issued, so they never qualify under section 1202.'
              : ' Her shares start the clock for section 1202.'),
        };
      },
    },
    {
      title: '2026 to 2028: the company earns and grows',
      controls: [
        {
          kind: 'switch',
          id: 'dividend',
          label: 'Pay out $500,000 in December 2026',
          start: 0,
        },
        {
          kind: 'switch',
          id: 'trust',
          label: 'She gives a third of her shares to a family trust',
          start: 0,
        },
      ],
      view: (values) => {
        const at = life(values);
        return {
          headline: running(values),
          figures: [],
          say:
            (values.dividend
              ? `Current E&P covers the payout, so her ${usd(at.dividendPaid)} is a dividend and costs ${usd(at.dividendTax)}. The company is worth ${usd(DIVIDEND)} less at the sale.`
              : 'Ledgerline keeps its profit to hire engineers, so nothing is taxed twice yet.') +
            (values.trust
              ? values.spoiled
                ? ' The trust would have its own exclusion, but the shares don’t qualify, so it saves nothing.'
                : ' The trust has its own $10,000,000 cap on the exclusion.'
              : ''),
        };
      },
    },
    {
      title: 'The sale',
      controls: [
        {
          kind: 'choice',
          id: 'year',
          label: 'Sell in',
          options: ['2029', '2030'],
          start: COURSE.year,
        },
        {
          kind: 'choice',
          id: 'deal',
          label: 'How',
          options: ['Merger, 85% stock', 'Shares for cash', 'Assets'],
          start: COURSE.deal,
        },
        {
          kind: 'slider',
          id: 'price',
          label: 'Price for the whole company',
          min: 10_000_000,
          max: 200_000_000,
          step: 5_000_000,
          start: COURSE.price,
          unit: 'usd',
        },
      ],
      view: (values) => {
        const at = life(values);
        const gap = at.keeps - life({ ...COURSE, price: values.price }).keeps;
        const how =
          values.deal === ASSETS
            ? `Ledgerline pays ${usd(at.companyTax)} on its own gain before anyone else is paid.`
            : values.deal === SHARES
              ? 'Ledgerline pays nothing. The whole gain on the shares counts in the year of the sale.'
              : `Ledgerline pays nothing. Only the cash counts at closing, costing ${usd(at.taxNow)}; the other ${usd(at.taxLater)} is due when she sells the buyer’s stock.`;
        const exclusion = values.spoiled
          ? ' None of the gain is excluded.'
          : values.year === 0 && values.deal !== MERGER
            ? ' She has held the shares under five years, so none of the gain is excluded.'
            : ` Section 1202 excludes ${usd(at.excluded)}.`;
        const against =
          Math.abs(gap) < 1
            ? ' This comes to the same as the course’s route at this price.'
            : ` That is ${usd(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than the course’s route at this price.`;
        return {
          headline: running(values),
          figures: [
            {
              kind: 'bar',
              max: 50_000_000,
              parts: [
                { label: 'The family keeps', value: at.keeps, tone: 'free' },
                {
                  label: 'Their own tax, 2025 to the end',
                  value: at.saleTax + at.dividendTax + at.formationTax,
                  tone: 'tax',
                },
                {
                  label: 'Her share of Ledgerline’s tax on the sale',
                  value: at.herCompanyTax,
                  tone: 'tax2',
                },
              ],
            },
          ],
          say: how + exclusion + against,
        };
      },
    },
  ],
  leftOut:
    'Illustrative after 2026. Federal tax at top rates, no state or gift tax. After a merger, the buyer’s stock holds its value and is sold once five years have passed since January 2025. The investors’ rounds are the course’s own, and each choice leaves the price alone except the payout.',
};
