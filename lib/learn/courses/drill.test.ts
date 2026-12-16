import { describe, expect, it } from 'vitest';
import { DRILL_FIXTURE } from './drill-fixture';
import { checkDigest, type Lecture } from './digest';
import {
  drillKey,
  emptyResponse,
  isAnswered,
  isRight,
  readDrill,
  readFigure,
  showFigure,
  type Drill,
} from './drill';

/** The digest's prose reader as far as a drill needs it: empty and required is a problem. */
function read(block: unknown) {
  const empty: string[] = [];
  const prose = (value: unknown, where: string, required = true) => {
    const body = typeof value === 'string' ? value.trim() : '';
    if (!body && required) empty.push(`${where} is empty.`);
    return body;
  };
  const found = readDrill(block as Record<string, unknown>, 'Drill', prose);
  return { drill: found.drill, problems: [...empty, ...found.problems] };
}

describe('readDrill', () => {
  it('keeps a drill with one of each kind', () => {
    const { drill, problems } = read(DRILL_FIXTURE);
    expect(problems).toEqual([]);
    expect(drill.parts.map((part) => part.kind)).toEqual(['sort', 'number', 'choose', 'spot']);
  });

  it('gives a dollar sum a dollar of tolerance and a percentage a tenth', () => {
    const { drill } = read({
      title: 'Rates',
      setup: 'Facts.',
      parts: [
        { kind: 'number', prompt: 'Dollars?', answer: 100, unit: '$', working: 'Because.' },
        { kind: 'number', prompt: 'Rate?', answer: 21, unit: '%', working: 'Because.' },
      ],
    });
    expect(drill.parts.map((part) => (part.kind === 'number' ? part.tolerance : null))).toEqual([1, 0.1]);
  });

  it('refuses parts that cannot be answered or mark nothing right', () => {
    const { problems } = read({
      title: 'Broken',
      setup: 'Facts.',
      parts: [
        { kind: 'choose', prompt: 'Which?', options: [{ text: 'A', why: 'x' }, { text: 'B', why: 'y' }] },
        { kind: 'number', prompt: 'How much?', answer: 'lots', working: 'w' },
        {
          kind: 'sort',
          prompt: 'Sort.',
          bins: ['One', 'Two'],
          items: [
            { text: 'a', bin: 0, why: 'w' },
            { text: 'b', bin: 2, why: 'w' },
          ],
        },
        {
          kind: 'spot',
          prompt: 'Spot.',
          columns: ['Line', 'Amount'],
          rows: [
            { cells: ['1', '5'], wrong: false },
            { cells: ['2', '6'], wrong: false },
            { cells: ['3'], wrong: false },
          ],
        },
        { kind: 'guess', prompt: 'What?' },
      ],
    });
    expect(problems).toEqual([
      'Drill, part 1 has no right option.',
      'Drill, part 2 has no answer as a number.',
      'Drill, part 3, item 2 names bin 2; bins count from 0.',
      'Drill, part 4, row 3 has 1 cells for 2 columns.',
      'Drill, part 4 has no wrong row to find.',
      'Drill, part 5 has kind "guess"; use choose, number, sort or spot.',
    ]);
  });

  it('asks a wrong row to say why, and lets a right one stay quiet', () => {
    const { problems } = read({
      title: 'Spot',
      setup: 'Facts.',
      parts: [
        {
          kind: 'spot',
          prompt: 'Spot.',
          columns: ['Line', 'Amount'],
          rows: [
            { cells: ['1', '5'], wrong: true },
            { cells: ['2', '6'], wrong: false },
            { cells: ['3', '7'], wrong: false },
          ],
        },
      ],
    });
    expect(problems).toEqual(['Drill, part 1, row 1 why is empty.']);
  });
});

describe('marking', () => {
  const drill = read(DRILL_FIXTURE).drill as Drill;
  const [sort, sum, choose, spot] = drill.parts;

  it('marks a sort right only with every item in its bin', () => {
    expect(isRight(sort, { kind: 'sort', placed: [0, 0, 0, 1, 1] })).toBe(true);
    expect(isRight(sort, { kind: 'sort', placed: [0, 0, 1, 1, 1] })).toBe(false);
    expect(isAnswered(sort, { kind: 'sort', placed: [0, 0, 0, 1, null] })).toBe(false);
  });

  it('reads a figure the ways it is typed and marks within the tolerance', () => {
    expect(readFigure('$362,000')).toBe(362000);
    expect(readFigure('(1,200)')).toBe(-1200);
    expect(readFigure('21%')).toBe(21);
    expect(readFigure('about 5')).toBeNull();
    expect(isRight(sum, { kind: 'number', typed: '362,000' })).toBe(true);
    expect(isRight(sum, { kind: 'number', typed: '362001' })).toBe(true);
    expect(isRight(sum, { kind: 'number', typed: '377,000' })).toBe(false);
  });

  it('marks a choice right only with every right option and no wrong one', () => {
    expect(isRight(choose, { kind: 'choose', picked: [0] })).toBe(true);
    expect(isRight(choose, { kind: 'choose', picked: [0, 1] })).toBe(false);
    expect(isAnswered(choose, emptyResponse(choose))).toBe(false);
  });

  it('marks a review right only when exactly the wrong lines are flagged', () => {
    expect(isRight(spot, { kind: 'spot', flagged: [0, 4] })).toBe(true);
    expect(isRight(spot, { kind: 'spot', flagged: [0] })).toBe(false);
    expect(isRight(spot, { kind: 'spot', flagged: [0, 2, 4] })).toBe(false);
  });

  it('shows a figure with its unit', () => {
    expect(showFigure(362000, '$')).toBe('$362,000');
    expect(showFigure(-1200, '$')).toBe('-$1,200');
    expect(showFigure(21, '%')).toBe('21%');
    expect(drillKey('B.2', 3)).toBe('B.2#3');
  });
});

describe('a drill in a digest', () => {
  const LECTURES: Lecture[] = [
    { code: 'L01', title: 'One', videoId: 'aaaaaaaaaaa', durationSeconds: 3600, speaker: null },
  ];
  const WORDS = Array.from({ length: 300 }, () => 'word').join(' ');
  const course = (drill: unknown) => ({
    madeFor: 'A tax preparer.',
    intro: 'One lecture.',
    plan: {
      intro: '',
      budgetMinutes: 30,
      stages: [
        {
          key: 'A',
          short: 'Book to tax',
          title: 'Book to tax',
          about: 'From the books to the return.',
          after: [],
          steps: [{ title: 'M-1', gain: 'Move book income to taxable income.', blocks: [{ type: 'text', body: WORDS }, drill] }],
        },
      ],
    },
    ratings: { intro: '', rows: [{ code: 'L01', rating: 'skip', watch: '', why: 'Not needed.' }] },
    ideas: Array.from({ length: 5 }, (_, index) => ({ title: `Idea ${index}`, body: 'Body.' })),
    errors: { intro: '', rows: [] },
  });

  it('counts a minute a part toward the step, and none toward the watching budget', () => {
    const checked = checkDigest(course(DRILL_FIXTURE), LECTURES);
    if (!checked.ok) throw new Error(checked.problems.join('\n'));
    const step = checked.digest.plan.stages[0].steps[0];
    expect(step.blocks[1].type).toBe('drill');
    // 300 words of commentary and about 350 of drill at 230 a minute, plus four parts.
    expect(step.minutes).toBeGreaterThanOrEqual(6);
  });

  it('holds a drill to the digest style rules', () => {
    const checked = checkDigest(
      course({ ...DRILL_FIXTURE, setup: 'Maple Robotics — a C corporation.' }),
      LECTURES,
    );
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.problems).toContain('Stage 1, step 1, block 2 setup has an em dash.');
  });
});
