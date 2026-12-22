/**
 * A play: a rule you change with your thumb (docs/LEARN-DIGEST-SPEC.md,
 * "Things to try"). It sits after a concept's worked example, starts on that
 * example's numbers, and redraws as a slider or switch moves. It asks nothing
 * and marks nothing, and the concept is complete without it, because the
 * person often only listens.
 *
 * A play is written in code, since it holds a calculation, and a course names
 * it by id. `view` is pure: the figures it returns are tested against the
 * lesson's own numbers without a page.
 */

/** Every control's value as a number: a switch is 0 or 1, a choice its place in the list. */
export type Values = Record<string, number>;

export type Unit = 'usd' | 'percent' | 'shares' | 'years';

export type Control =
  | {
      kind: 'slider';
      id: string;
      label: string;
      min: number;
      max: number;
      step: number;
      start: number;
      unit: Unit;
    }
  | { kind: 'switch'; id: string; label: string; start: 0 | 1 }
  | { kind: 'choice'; id: string; label: string; options: string[]; start: number }
  /** A walk through an order of steps, one press at a time. */
  | { kind: 'steps'; id: string; labels: string[] };

/** What a colour says: the same thing in every play. */
export type Tone = 'basis' | 'gain' | 'tax' | 'tax2' | 'free' | 'rest';

export type Part = { label: string; value: number; tone: Tone };

export type Figure =
  /** Stacks side by side on one scale, each with its amounts under it. */
  | { kind: 'columns'; max: number; columns: { label: string; note?: string; parts: Part[] }[] }
  /** One amount cut into parts, with a row for each under it. */
  | {
      kind: 'bar';
      max: number;
      parts: Part[];
      /** Dollars unless it says otherwise. */
      unit?: Unit;
      /** A line across the bar: a test it passes or fails. */
      mark?: { at: number; label: string };
    }
  /** A run of years or amounts, each a share of the whole; `at` is the one the sliders are on. */
  | { kind: 'run'; label: string; from: string; to: string; shares: number[]; at?: number }
  /** A share against the line it must stay above or below. */
  | {
      kind: 'line';
      label: string;
      share: number;
      mark: number;
      markLabel: string;
      ok: boolean;
      /** The share the full width stands for; all of it unless it says otherwise. */
      max?: number;
    }
  /** Figures in rows; the last is the total when `total` is set. */
  | { kind: 'rows'; rows: { label: string; value: string }[]; total?: boolean };

export type View = {
  headline?: { label: string; value: string };
  figures: Figure[];
  /** What just happened and why, in a sentence or two. */
  say: string;
};

export type Section = {
  title: string;
  /** What to do or notice, in a sentence. */
  intro?: string;
  controls: Control[];
  /** Named settings worth jumping to. The first is where the play starts. */
  presets?: { label: string; values: Values }[];
  view: (values: Values) => View;
};

export type Play = {
  title: string;
  /** Sections share their values, so a later one can use what an earlier one set. */
  sections: Section[];
  /** What the numbers leave out. */
  leftOut: string;
};

/** Where every control of a play starts. */
export function startValues(play: Play): Values {
  const values: Values = {};
  for (const section of play.sections)
    for (const control of section.controls)
      values[control.id] = control.kind === 'steps' ? 0 : control.start;
  return values;
}

const WHOLE = new Intl.NumberFormat('en-US');

export const usd = (value: number): string => {
  const whole = Math.round(value);
  return `${whole < 0 ? '−' : ''}$${WHOLE.format(Math.abs(whole))}`;
};

/** 0.418 as "41.8%", with no trailing zero. */
export const percent = (share: number): string => `${Number((share * 100).toFixed(1))}%`;

export function show(value: number, unit: Unit): string {
  if (unit === 'usd') return usd(value);
  if (unit === 'percent') return percent(value);
  if (unit === 'years') return value === 1 ? '1 year' : `${value} years`;
  return WHOLE.format(value);
}

/** Federal rates the course uses: a corporation's, and an owner's on long-term gain and dividends. */
export const CORPORATE = 0.21;
export const OWNER = 0.238;
