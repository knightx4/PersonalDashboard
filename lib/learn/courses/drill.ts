/**
 * A drill: a short exercise inside a course step that you answer and are told
 * at once whether you got it right and why (docs/LEARN-DIGEST-SPEC.md,
 * "Drills"). It is a decision or a calculation with the trap the step warns
 * about, never data entry. A drill is data, written by the build like any
 * other block, and checked here before it is kept, so a drill that cannot be
 * answered, or that marks a right answer wrong, never reaches the page.
 *
 * Four kinds of part:
 *
 * - choose: pick the treatment, the election, the line. Every option says
 *   why it is right or wrong, so a wrong pick teaches as much as a right one.
 *   Several right options make it "pick every one that applies".
 * - number: work out one figure from the facts, then see the working.
 * - sort: put each item in one of a few bins (permanent or temporary,
 *   deductible or not).
 * - spot: a schedule or a return extract with some lines wrong; flag them.
 *
 * Pure, so the checks and the marking are tested without a page.
 */

export const DRILL_KINDS = ['choose', 'number', 'sort', 'spot'] as const;
export type DrillKind = (typeof DRILL_KINDS)[number];

export const NUMBER_UNITS = ['$', '%'] as const;
export type NumberUnit = (typeof NUMBER_UNITS)[number];

export type ChoosePart = {
  kind: 'choose';
  prompt: string;
  options: { text: string; right: boolean; why: string }[];
};

export type NumberPart = {
  kind: 'number';
  prompt: string;
  answer: number;
  /** How far off still counts as right: a dollar for rounding, unless the part says otherwise. */
  tolerance: number;
  unit: NumberUnit | null;
  /** The working, shown once the part is answered. */
  working: string;
};

export type SortPart = {
  kind: 'sort';
  prompt: string;
  bins: string[];
  items: { text: string; bin: number; why: string }[];
};

export type SpotPart = {
  kind: 'spot';
  prompt: string;
  columns: string[];
  /** A wrong row says what is wrong and what it should be; a right row may say why it holds. */
  rows: { cells: string[]; wrong: boolean; why: string | null }[];
};

export type DrillPart = ChoosePart | NumberPart | SortPart | SpotPart;

export type Drill = {
  type: 'drill';
  title: string;
  /** The facts every part works from. */
  setup: string;
  parts: DrillPart[];
};

/** The limits a drill is held to, so it stays a few minutes long and fits a phone. */
export const DRILL_LIMITS = {
  parts: 6,
  options: [2, 6],
  bins: [2, 4],
  items: [2, 10],
  columns: [1, 5],
  rows: [3, 14],
} as const;

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const plain = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Reads prose and records it for the digest's own style checks; empty and required is a problem. */
export type Prose = (value: unknown, where: string, required?: boolean) => string;

/**
 * Read a drill a build wrote. Returns the drill and every problem with it;
 * the caller keeps the drill only when there are none.
 */
export function readDrill(
  block: Json,
  where: string,
  prose: Prose,
): { drill: Drill; problems: string[] } {
  const problems: string[] = [];
  const title = prose(block.title, `${where} title`);
  const setup = prose(block.setup, `${where} setup`);
  const raw = list(block.parts);
  if (raw.length === 0) problems.push(`${where} has no parts.`);
  if (raw.length > DRILL_LIMITS.parts)
    problems.push(`${where} has ${raw.length} parts; keep a drill to ${DRILL_LIMITS.parts}.`);
  const parts: DrillPart[] = [];
  raw.forEach((item, index) => {
    const here = `${where}, part ${index + 1}`;
    if (!isObject(item)) return void problems.push(`${here} is not an object.`);
    const kind = plain(item.kind) as DrillKind;
    const prompt = prose(item.prompt, `${here} prompt`);
    if (kind === 'choose') {
      const options = list(item.options).flatMap((option, at) => {
        if (!isObject(option)) {
          problems.push(`${here}, option ${at + 1} is not an object.`);
          return [];
        }
        return [
          {
            text: prose(option.text, `${here}, option ${at + 1}`),
            right: option.right === true,
            why: prose(option.why, `${here}, option ${at + 1} why`),
          },
        ];
      });
      const [least, most] = DRILL_LIMITS.options;
      if (options.length < least || options.length > most)
        problems.push(`${here} has ${options.length} options; give ${least} to ${most}.`);
      if (!options.some((option) => option.right)) problems.push(`${here} has no right option.`);
      if (options.length > 1 && options.every((option) => option.right))
        problems.push(`${here} marks every option right, so there is nothing to choose.`);
      const texts = options.map((option) => option.text);
      if (new Set(texts).size !== texts.length) problems.push(`${here} repeats an option.`);
      parts.push({ kind, prompt, options });
    } else if (kind === 'number') {
      const answer = typeof item.answer === 'number' && Number.isFinite(item.answer) ? item.answer : null;
      if (answer === null) problems.push(`${here} has no answer as a number.`);
      const unit = item.unit === undefined || item.unit === null || item.unit === '' ? null : plain(item.unit);
      if (unit !== null && !NUMBER_UNITS.includes(unit as NumberUnit))
        problems.push(`${here} has unit ${unit}; use "$", "%" or none.`);
      const given = item.tolerance;
      const tolerance =
        typeof given === 'number' && Number.isFinite(given) && given >= 0
          ? given
          : unit === '%'
            ? 0.1
            : 1;
      if (given !== undefined && given !== null && tolerance !== given)
        problems.push(`${here} has a tolerance that is not a number of zero or more.`);
      parts.push({
        kind,
        prompt,
        answer: answer ?? 0,
        tolerance,
        unit: (unit as NumberUnit | null) ?? null,
        working: prose(item.working, `${here} working`),
      });
    } else if (kind === 'sort') {
      const bins = list(item.bins).map((bin, at) => prose(bin, `${here}, bin ${at + 1}`));
      const [leastBins, mostBins] = DRILL_LIMITS.bins;
      if (bins.length < leastBins || bins.length > mostBins)
        problems.push(`${here} has ${bins.length} bins; give ${leastBins} to ${mostBins}.`);
      if (new Set(bins).size !== bins.length) problems.push(`${here} repeats a bin.`);
      const items = list(item.items).flatMap((entry, at) => {
        if (!isObject(entry)) {
          problems.push(`${here}, item ${at + 1} is not an object.`);
          return [];
        }
        const bin = entry.bin;
        if (typeof bin !== 'number' || !Number.isInteger(bin) || bin < 0 || bin >= bins.length)
          problems.push(`${here}, item ${at + 1} names bin ${String(bin)}; bins count from 0.`);
        return [
          {
            text: prose(entry.text, `${here}, item ${at + 1}`),
            bin: typeof bin === 'number' ? bin : -1,
            why: prose(entry.why, `${here}, item ${at + 1} why`),
          },
        ];
      });
      const [leastItems, mostItems] = DRILL_LIMITS.items;
      if (items.length < leastItems || items.length > mostItems)
        problems.push(`${here} has ${items.length} items; give ${leastItems} to ${mostItems}.`);
      if (items.length > 1 && new Set(items.map((entry) => entry.bin)).size < 2)
        problems.push(`${here} puts every item in one bin, so there is nothing to sort.`);
      parts.push({ kind, prompt, bins, items });
    } else if (kind === 'spot') {
      const columns = list(item.columns).map((column, at) => prose(column, `${here}, column ${at + 1}`));
      const [leastColumns, mostColumns] = DRILL_LIMITS.columns;
      if (columns.length < leastColumns || columns.length > mostColumns)
        problems.push(`${here} has ${columns.length} columns; give ${leastColumns} to ${mostColumns}.`);
      const rows = list(item.rows).flatMap((row, at) => {
        const spot = `${here}, row ${at + 1}`;
        if (!isObject(row)) {
          problems.push(`${spot} is not an object.`);
          return [];
        }
        const cells = list(row.cells).map((cell) =>
          typeof cell === 'number' ? String(cell) : prose(cell, `${spot} cell`, false),
        );
        if (cells.length !== columns.length)
          problems.push(`${spot} has ${cells.length} cells for ${columns.length} columns.`);
        const wrong = row.wrong === true;
        const why = prose(row.why, `${spot} why`, wrong) || null;
        return [{ cells, wrong, why }];
      });
      const [leastRows, mostRows] = DRILL_LIMITS.rows;
      if (rows.length < leastRows || rows.length > mostRows)
        problems.push(`${here} has ${rows.length} rows; give ${leastRows} to ${mostRows}.`);
      if (!rows.some((row) => row.wrong)) problems.push(`${here} has no wrong row to find.`);
      if (rows.length > 0 && rows.every((row) => row.wrong))
        problems.push(`${here} marks every row wrong.`);
      parts.push({ kind, prompt, columns, rows });
    } else {
      problems.push(`${here} has kind "${plain(item.kind)}"; use choose, number, sort or spot.`);
    }
  });
  return { drill: { type: 'drill', title, setup, parts }, problems };
}

/** Every word a drill asks the learner to read, for the step's minutes. */
export function drillWords(drill: Drill): string {
  const bits: string[] = [drill.title, drill.setup];
  for (const part of drill.parts) {
    bits.push(part.prompt);
    if (part.kind === 'choose') for (const option of part.options) bits.push(option.text, option.why);
    if (part.kind === 'number') bits.push(part.working);
    if (part.kind === 'sort') for (const entry of part.items) bits.push(entry.text, entry.why);
    if (part.kind === 'spot')
      for (const row of part.rows) bits.push(row.cells.join(' '), row.why ?? '');
  }
  return bits.join(' ');
}

/** Time to think and answer each part, on top of reading it. */
export const SECONDS_PER_PART = 60;

/**
 * A figure as typed: "$12,400", "12400", "(1,200)" or "-1200" for a loss,
 * "21%" or "21". Null when it is not a number.
 */
export function readFigure(typed: string): number | null {
  let text = typed.trim().replace(/[\s,$]/g, '').replace(/%$/, '');
  let sign = 1;
  if (/^\(.*\)$/.test(text)) {
    sign = -1;
    text = text.slice(1, -1);
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  const value = Number(text) * sign;
  return Number.isFinite(value) ? value : null;
}

/** What the learner gave for one part. */
export type PartResponse =
  | { kind: 'choose'; picked: number[] }
  | { kind: 'number'; typed: string }
  | { kind: 'sort'; placed: (number | null)[] }
  | { kind: 'spot'; flagged: number[] };

/** Whether a response gets the part right. A part answered only in half is wrong. */
export function isRight(part: DrillPart, response: PartResponse): boolean {
  if (part.kind === 'choose' && response.kind === 'choose') {
    const picked = new Set(response.picked);
    return part.options.every((option, index) => option.right === picked.has(index));
  }
  if (part.kind === 'number' && response.kind === 'number') {
    const value = readFigure(response.typed);
    return value !== null && Math.abs(value - part.answer) <= part.tolerance + 1e-9;
  }
  if (part.kind === 'sort' && response.kind === 'sort') {
    return part.items.every((entry, index) => response.placed[index] === entry.bin);
  }
  if (part.kind === 'spot' && response.kind === 'spot') {
    const flagged = new Set(response.flagged);
    return part.rows.every((row, index) => row.wrong === flagged.has(index));
  }
  return false;
}

/** Whether a response is complete enough to mark: something picked, typed or placed everywhere. */
export function isAnswered(part: DrillPart, response: PartResponse): boolean {
  if (part.kind === 'choose' && response.kind === 'choose') return response.picked.length > 0;
  if (part.kind === 'number' && response.kind === 'number') return readFigure(response.typed) !== null;
  if (part.kind === 'sort' && response.kind === 'sort')
    return part.items.every((_, index) => response.placed[index] !== null && response.placed[index] !== undefined);
  if (part.kind === 'spot' && response.kind === 'spot') return response.flagged.length > 0;
  return false;
}

/** A blank response for a part, as the page starts it. */
export function emptyResponse(part: DrillPart): PartResponse {
  if (part.kind === 'choose') return { kind: 'choose', picked: [] };
  if (part.kind === 'number') return { kind: 'number', typed: '' };
  if (part.kind === 'sort') return { kind: 'sort', placed: part.items.map(() => null) };
  return { kind: 'spot', flagged: [] };
}

/** A figure as the page shows it in an answer: "$12,400", "21%", "-1,200". */
export function showFigure(value: number, unit: NumberUnit | null): string {
  const digits = Number.isInteger(value) ? 0 : 2;
  const body = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const sign = value < 0 ? '-' : '';
  if (unit === '$') return `${sign}$${body}`;
  if (unit === '%') return `${sign}${body}%`;
  return `${sign}${body}`;
}

/** Where a drill's last result is kept in the course's progress: the step and the block's place in it. */
export function drillKey(stepKey: string, blockIndex: number): string {
  return `${stepKey}#${blockIndex}`;
}

/** A drill's last result, as kept in `courses.progress.drills`. */
export type DrillResult = { right: number; of: number; at: string };
