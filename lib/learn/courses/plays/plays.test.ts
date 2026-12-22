import { describe, expect, it } from 'vitest';
import { PLAYS } from '.';
import { formation } from './basis';
import { deal } from './asset-or-stock';
import { redemption } from './buyback';
import { control } from './control-test';
import { layers } from './distribution';
import { deduction } from './dividends-received';
import { twoYears } from './gifts';
import { annualLimit } from './limit-382';
import { merge } from './merger';
import { loanOrEquity } from './owner-loan';
import { points } from './ownership-change';
import { provide } from './provision';
import { exclusion } from './qsbs';
import { ASSETS, COURSE, life, MERGER, SHARES } from './sandbox';
import { startValues, type Figure, type Play, type Values } from './types';

const plays: [string, Play][] = Object.entries(PLAYS);

/** Every control at its lowest, start and highest, in every mix that is small enough to walk. */
function settings(play: Play): Values[] {
  let all: Values[] = [startValues(play)];
  for (const control of play.sections.flatMap((section) => section.controls)) {
    const tries =
      control.kind === 'slider'
        ? [control.min, control.start, control.max]
        : control.kind === 'switch'
          ? [0, 1]
          : (control.kind === 'steps' ? control.labels : control.options).map((_, index) => index);
    all = all.flatMap((values) => tries.map((value) => ({ ...values, [control.id]: value })));
  }
  return all;
}

function amounts(figure: Figure): number[] {
  if (figure.kind === 'columns')
    return figure.columns.flatMap((column) => column.parts.map((part) => part.value));
  if (figure.kind === 'bar') return figure.parts.map((part) => part.value);
  if (figure.kind === 'run') return figure.shares;
  if (figure.kind === 'line') return [figure.share, figure.mark];
  return [];
}

describe.each(plays)('the play %s', (_, play) => {
  const all = settings(play);

  it('draws every setting without a negative length or a broken number', () => {
    for (const values of all)
      for (const section of play.sections) {
        const view = section.view(values);
        const words = JSON.stringify(view);
        expect(words, JSON.stringify(values)).not.toMatch(/NaN|Infinity|undefined|null/);
        for (const figure of view.figures)
          for (const amount of amounts(figure))
            expect(amount, `${JSON.stringify(values)} ${words}`).toBeGreaterThanOrEqual(-0.005);
      }
  });

  it('keeps its stacks inside their scale', () => {
    for (const values of all)
      for (const figure of play.sections.flatMap((section) => section.view(values).figures)) {
        const stacks =
          figure.kind === 'columns'
            ? figure.columns.map((column) => column.parts)
            : figure.kind === 'bar'
              ? [figure.parts]
              : [];
        for (const parts of stacks)
          expect(
            parts.reduce((sum, part) => sum + part.value, 0),
            JSON.stringify(values),
          ).toBeLessThanOrEqual((figure as { max: number }).max + 0.01);
      }
  });

  it('starts every slider on one of its own stops, with no id used twice', () => {
    const controls = play.sections.flatMap((section) => section.controls);
    expect(new Set(controls.map((control) => control.id)).size).toBe(controls.length);
    const presets = play.sections.flatMap((section) => section.presets ?? []);
    for (const control of controls) {
      if (control.kind !== 'slider') continue;
      const starts = [control.start, ...presets.map((preset) => preset.values[control.id])];
      for (const value of starts.filter((each) => each !== undefined)) {
        const stops = (value - control.min) / control.step;
        expect(Math.abs(stops - Math.round(stops)), control.id).toBeLessThan(1e-6);
        expect(value).toBeLessThanOrEqual(control.max);
      }
    }
  });
});

describe('the figures match the lesson', () => {
  const start = (play: Play) => startValues(play);

  it('basis on both sides', () => {
    const values = start(PLAYS['basis-both-sides']);
    expect(formation(values)).toMatchObject({
      stockBasis: 70_000,
      stockValue: 1_660_000,
      stockGain: 1_590_000,
      codeGain: 1_600_000,
      tax: 0,
    });
    const sold = formation({ ...values, sellCode: 1, sellShares: 1 });
    expect(sold.corporateTax).toBeCloseTo(336_000);
    expect(sold.ownerTax).toBeCloseTo(298_452);
    // The loan moves value and basis together, so the gain stays put.
    expect(formation({ ...values, loan: 130_000 }).stockGain).toBe(1_590_000);
  });

  it('the section 382 limit', () => {
    const play = PLAYS['limit-382'];
    expect(annualLimit(start(play)).limit).toBeCloseTo(1_463_000);
    const bites = annualLimit({ value: 10_000_000, recent: 0, losses: 8_000_000 });
    expect(bites.limit).toBeCloseTo(418_000);
    expect(Math.round(bites.years)).toBe(19);
  });

  it('the section 1202 exclusion', () => {
    const values = start(PLAYS.qsbs);
    expect(exclusion(values)).toMatchObject({ excluded: 10_000_000, gain: 23_965_000 });
    expect(exclusion(values).tax).toBeCloseTo(3_323_670);
    expect(exclusion(values).without).toBeCloseTo(5_703_670);
    // Old stock needs more than five years; new stock needs five.
    expect(exclusion({ ...values, held: 5 }).excluded).toBe(0);
    expect(exclusion({ ...values, held: 5, issued: 1 }).excluded).toBe(15_000_000);
    expect(exclusion({ ...values, held: 4, issued: 1 }).excluded).toBe(11_250_000);
    // Under the cap, only the gain from before formation is taxed.
    expect(exclusion({ ...values, price: 5_000_000 }).tax).toBeCloseTo(795_000 * 0.238);
  });

  it('the 80% control test', () => {
    const values = start(PLAYS['control-test']);
    expect(control(values)).toMatchObject({ met: true, gain: 0, pay: 33_200 });
    // The lesson's sunk version, and the edge: 2,000,000 shares leaves exactly 80%.
    expect(control({ ...values, shares: 2_400_000 }).gain).toBe(1_590_000);
    expect(control({ ...values, shares: 2_000_000 }).met).toBe(true);
    expect(control({ shares: 2_400_000, cash: 1 }).met).toBe(true);
  });

  it('the dividends received deduction', () => {
    expect(deduction({ operations: 25_000 }).allowed).toBe(10_000);
    expect(deduction({ operations: -5_000 }).allowed).toBe(7_500);
    expect(deduction({ operations: -12_000 }).allowed).toBe(10_000);
    // Breaking even is not a loss, so the limit still holds.
    expect(deduction({ operations: -10_000 }).allowed).toBe(5_000);
  });

  it('gifts and the 1% floor', () => {
    const at = twoYears(start(PLAYS.gifts));
    expect(at.yearly).toBeCloseTo(2 * 2_870);
    expect(at.bunched).toBeCloseTo(10_870);
  });

  it('the ownership change', () => {
    const values = start(PLAYS['ownership-change']);
    const at = points(values);
    expect(at.seed).toBeCloseTo(0.12);
    expect(at.a).toBeCloseTo(0.2);
    expect(at.total).toBeCloseTo(0.52);
    expect(at.changed).toBe(true);
    expect(points({ ...values, late: 1 })).toMatchObject({ seed: 0, changed: false });
    // More than 50 points, so 50 exactly is not a change.
    expect(points({ seriesA: 0.375, seriesB: 0.2, late: 1 }).changed).toBe(false);
  });

  it('a distribution through the layers', () => {
    const values = start(PLAYS.distribution);
    expect(layers(values)).toEqual({
      current: 120_000,
      accumulated: 0,
      basis: 35_000,
      gain: 45_000,
    });
    expect(layers({ ...values, current: 600_000 }).current * 0.238).toBeCloseTo(47_600);
  });

  it('the founders’ loan', () => {
    const at = loanOrEquity({ ...start(PLAYS['owner-loan']), years: 1 });
    expect(at.asLoan).toBeCloseTo(4_752);
    expect(at.onPayments).toBeCloseTo(5_712);
  });

  it('the buyback', () => {
    const values = start(PLAYS.buyback);
    const at = redemption(values);
    expect(at).toMatchObject({ sale: true, paid: 6_000_000, taxed: 5_982_500 });
    expect(at.after).toBeCloseTo(0.136, 3);
    expect(redemption({ ...values, shares: 2_000_000 }).sale).toBe(false);
    const married = redemption({ ...values, shares: 24_000_000, married: 1 });
    expect(married.after).toBeCloseTo(0.316, 3);
    expect(married.sale).toBe(true);
  });

  it('assets or shares', () => {
    const values = start(PLAYS['asset-or-stock']);
    const at = deal(values);
    expect(at.tax).toBeCloseTo(19_740_000);
    expect(at.stepUp / 1e6).toBeCloseTo(11.3, 1);
    expect(at.stock).toBeGreaterThan(at.assets);
    expect(deal({ ...values, losses: 60_000_000 }).assets).toBeGreaterThan(values.price);
  });

  it('the merger', () => {
    const values = start(PLAYS.merger);
    expect(merge(values).recognized).toBeCloseTo(3_600_000);
    expect(merge(values).tax).toBe(0);
    expect(merge({ ...values, stock: 0.8 }).taxFree).toBe(true);
    expect(merge({ stock: 0.75, exclusion: 1 }).tax).toBeCloseTo(3_323_670);
  });

  it('the provision', () => {
    const at = provide(start(PLAYS.provision));
    expect(at.taxable).toBe(513_000);
    expect(at.current).toBeCloseTo(107_730);
    expect(at.deferred).toBeCloseTo(134_820);
    expect(at.total).toBeCloseTo(242_550);
  });

  it('the sandbox, from formation to sale', () => {
    expect(start(PLAYS.sandbox)).toEqual(COURSE);
    const course = life(COURSE);
    expect(course.taxNow).toBe(0);
    expect(course.taxLater).toBeCloseTo(3_323_670);
    // Shares for cash costs the same, sooner; the lesson puts an asset sale about $3.6 million behind.
    expect(life({ ...COURSE, deal: SHARES }).keeps).toBeCloseTo(course.keeps);
    expect((course.keeps - life({ ...COURSE, deal: ASSETS }).keeps) / 1e6).toBeCloseTo(3.6, 1);
    // Too early for the exclusion on cash, but the buyer's stock keeps the clock running.
    expect(life({ ...COURSE, year: 0, deal: SHARES }).excluded).toBe(0);
    expect(life({ ...COURSE, year: 0, deal: MERGER }).excluded).toBe(10_000_000);
    expect(life({ ...COURSE, trust: 1 }).excluded).toBeGreaterThan(17_000_000);
    expect(life({ ...COURSE, dividend: 1 }).dividendTax).toBeCloseTo(47_600);
    expect(life({ ...COURSE, spoiled: 1 }).saleTax).toBeCloseTo(5_703_670);
  });
});
