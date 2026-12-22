import { describe, expect, it } from 'vitest';
import { PLAYS } from '.';
import { formation } from './basis';
import { annualLimit } from './limit-382';
import { exclusion } from './qsbs';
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
});
