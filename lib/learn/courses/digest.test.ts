import { describe, expect, it } from 'vitest';
import {
  checkDigest,
  checkLectures,
  clock,
  digestTotals,
  gistOf,
  GIST_MAX_WORDS,
  layered,
  layerLabels,
  linkMoments,
  momentsIn,
  postedLabel,
  publishedOnFrom,
  secondsOf,
  type Lecture,
} from './digest';
import { afterStep, isOpen, mapLayout, nextStep } from './plan';

const LECTURES: Lecture[] = [
  {
    code: 'L07',
    title: 'Value At Risk',
    videoId: '92WaNz9mPeY',
    durationSeconds: 4875,
    speaker: 'Ken Abbott',
  },
  {
    code: 'L11',
    title: 'Time Series',
    videoId: '_IFUfFuyQlU',
    durationSeconds: 4800,
    speaker: null,
  },
];

const SVG =
  '<svg viewBox="0 0 360 80" role="img" aria-label="Loss against sigma"><line x1="10" y1="60" x2="350" y2="60" stroke="currentColor"/><text x="10" y="20" font-size="12" class="accent">2.33 sigma</text></svg>';

// Commentary long enough to make a step a sitting on its own: about five minutes of reading.
const WORDS = Array.from({ length: 1150 }, () => 'word').join(' ');
const step = (title: string, blocks: unknown[] = []) => ({
  title,
  gain: 'Work the number out and say what it leaves out.',
  blocks: [{ type: 'text', body: WORDS }, ...blocks],
});

function digest(overrides: Record<string, unknown> = {}, stages?: unknown[]) {
  return {
    madeFor: 'A CPA who knows regression.',
    intro: 'Two lectures, read in full. See [[L07 21:49]].',
    plan: {
      intro: 'Shared ground, then two branches.',
      budgetMinutes: 30,
      stages: stages ?? [
        {
          key: 'A',
          short: 'Shared ground',
          title: 'Shared ground',
          about: 'What both branches rest on.',
          after: [],
          steps: [
            step('Value at Risk', [
              {
                type: 'clip',
                code: 'L07',
                start: '21:49',
                end: '29:39',
                listenFor: 'The backtest.',
              },
              {
                type: 'text',
                title: 'Worked',
                body: 'Daily sigma of 1.8% times 2.33 gives 4.2% [[L07 21:49-29:39]].',
              },
              { type: 'figure', caption: 'Where the 99% line falls.', svg: SVG },
              { type: 'check', question: 'Work the VaR on $10M.', answer: '$420K.' },
            ]),
            step('Fat tails'),
          ],
        },
        {
          key: 'B',
          short: 'Risk',
          title: 'Risk',
          about: 'Measuring it.',
          after: ['A'],
          steps: [step('Backtesting')],
        },
        {
          key: 'C',
          short: 'Time series',
          title: 'Time series',
          about: 'Modelling it.',
          after: ['A'],
          steps: [
            step('Volatility clusters', [
              {
                type: 'reading',
                title: 'Lecture 9 notes',
                author: 'Peter Kempthorne',
                source: 'MIT OpenCourseWare',
                url: 'https://ocw.mit.edu/courses/18-s096/',
                body: 'The derivation the lecture skips.',
                excerpt: ['Volatility is not observed directly.'],
                licence: 'CC BY-NC-SA 4.0',
              },
            ]),
          ],
        },
        {
          key: 'D',
          short: 'Putting it together',
          title: 'Putting it together',
          about: 'Needs both.',
          after: ['B', 'C'],
          steps: [step('A desk')],
        },
      ],
    },
    ratings: {
      intro: '',
      rows: [
        {
          code: 'L07',
          rating: 'watch',
          watch: '[[L07 21:49-29:39]]',
          why: 'The practitioner view.',
        },
        { code: 'L11', rating: 'skim', watch: '', why: 'Known material.' },
      ],
    },
    ideas: Array.from({ length: 5 }, (_, index) => ({
      title: `Idea ${index + 1}`,
      body: 'With its example.',
    })),
    errors: {
      intro: '',
      rows: [
        { where: '[[L07 24:55]]', said: '3 sigma once per 10,000.', correction: 'About 1 in 740.' },
      ],
    },
    ...overrides,
  };
}

describe('moments', () => {
  it('reads clock times as seconds and back', () => {
    expect(secondsOf('21:49')).toBe(1309);
    expect(secondsOf('1:21:15')).toBe(4875);
    expect(secondsOf('soon')).toBeNull();
    expect(clock(1309)).toBe('21:49');
    expect(clock(4875)).toBe('1:21:15');
  });

  it('finds tokens with and without an end', () => {
    expect(momentsIn('See [[L07 21:49]] and [[L11 19:32-22:36]].')).toEqual([
      { code: 'L07', start: 1309, end: null, raw: '[[L07 21:49]]' },
      { code: 'L11', start: 1172, end: 1356, raw: '[[L11 19:32-22:36]]' },
    ]);
  });

  it('builds each link from the stored video id', () => {
    expect(linkMoments('See [[L07 21:49]].', LECTURES)).toBe(
      'See [L07 21:49](https://www.youtube.com/watch?v=92WaNz9mPeY&t=1309).',
    );
    expect(linkMoments('[[L07 21:49-29:39]]', LECTURES)).toContain('[L07 21:49 to 29:39]');
    expect(linkMoments('See [[X01 1:00]].', LECTURES)).toBe('See X01 1:00.');
    // The pages pass their own player in place of YouTube.
    expect(
      linkMoments(
        '[[L07 21:49]]',
        LECTURES,
        (lecture, start) => `/c?play=${lecture.code}&t=${start}`,
      ),
    ).toBe('[L07 21:49](/c?play=L07&t=1309)');
  });
});

describe('checkDigest', () => {
  it('keeps a plan that checks, and works out each step\u2019s minutes itself', () => {
    const checked = checkDigest(digest(), LECTURES);
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    const [first] = checked.digest.plan.stages[0].steps;
    expect(first).toMatchObject({ key: 'A.1', minutes: 13 });
    expect(first.gain).toBe('Work the number out and say what it leaves out.');
    expect(checked.digest.plan.stages[0].short).toBe('Shared ground');
    expect(first.blocks[1]).toMatchObject({ type: 'clip', start: 1309, end: 1779, minutes: 8 });
    expect(digestTotals(checked.digest, LECTURES)).toMatchObject({
      watchMinutes: 8,
      stages: 4,
      steps: 5,
      watch: 1,
      skim: 1,
    });
  });

  const failing: [string, Record<string, unknown>, RegExp][] = [
    [
      'a time past the end of the lecture',
      { intro: 'See [[L07 1:30:00]].' },
      /past the end of L07/,
    ],
    [
      'a lecture the course lacks',
      { intro: 'See [[L99 1:00]].' },
      /L99, which the course does not have/,
    ],
    [
      'a typed link',
      { intro: 'See https://www.youtube.com/watch?v=92WaNz9mPeY.' },
      /typed YouTube link/,
    ],
    ['an em dash', { madeFor: 'A CPA \u2014 and an MBA.' }, /em dash/],
    ['too few big ideas', { ideas: [] }, /big ideas/],
    ['a plan with nothing in it', { plan: { stages: [] } }, /no stages/],
  ];
  it.each(failing)('refuses %s', (_name, overrides, problem) => {
    const checked = checkDigest(digest(overrides), LECTURES);
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.problems.join('\n')).toMatch(problem);
  });

  const stage = (over: Record<string, unknown>, blocks: unknown[] = []) => [
    {
      key: 'A',
      short: 'Start',
      title: 'Start',
      about: 'x',
      after: [],
      steps: [step('One', blocks)],
      ...over,
    },
  ];
  const badPlans: [string, unknown[], RegExp][] = [
    [
      'a stage that comes after one below it',
      [
        ...stage({}),
        { key: 'B', short: 'b', title: 'b', about: 'x', after: ['C'], steps: [step('s')] },
      ],
      /not a stage above it/,
    ],
    [
      'a second stage that comes after nothing',
      [
        ...stage({}),
        { key: 'B', short: 'b', title: 'b', about: 'x', after: [], steps: [step('s')] },
      ],
      /only the first stage starts/,
    ],
    [
      'a step with no commentary',
      stage({
        steps: [{ title: 'Bare', blocks: [{ type: 'check', question: 'q', answer: 'a' }] }],
      }),
      /no commentary/,
    ],
    [
      'a step too short to be a sitting',
      stage({
        steps: [{ title: 'A note', gain: 'g', blocks: [{ type: 'text', body: 'One line.' }] }],
      }),
      /too short to be a sitting/,
    ],
    [
      'a step that does not say what you get',
      stage({ steps: [{ title: 'One', blocks: [{ type: 'text', body: WORDS }] }] }),
      /gain is empty/,
    ],
    [
      'a stage with no name for the map',
      [{ key: 'A', title: 'Start', about: 'x', after: [], steps: [step('One')] }],
      /short name is empty/,
    ],
    [
      'prose that points at a stage by its key',
      stage({ about: 'Take this before stage A.' }),
      /call a stage or a step by its title/,
    ],
    [
      'prose that points at a step by its key',
      stage({}, [{ type: 'text', body: 'As A.2 showed.' }]),
      /names "A\.2"/,
    ],
    [
      'a clip with no end',
      stage({}, [{ type: 'clip', code: 'L07', start: '21:49', listenFor: 'x' }]),
      /clip with no end/,
    ],
    [
      'clips over the budget',
      stage({}, [{ type: 'clip', code: 'L07', start: '0:10', end: '1:10:00', listenFor: 'x' }]),
      /against a budget of 30/,
    ],
    [
      'a drawing with a colour of its own',
      stage({}, [
        {
          type: 'figure',
          caption: 'c',
          svg: '<svg viewBox="0 0 10 10"><rect fill="#ff0000" width="1" height="1"/></svg>',
        },
      ]),
      /colour of its own/,
    ],
    [
      'an excerpt with no licence named',
      stage({}, [{ type: 'reading', title: 't', body: 'b', excerpt: ['The text.'] }]),
      /without naming its open licence/,
    ],
    [
      'a reading that links a video',
      stage({}, [{ type: 'reading', title: 't', body: 'b', url: 'https://youtu.be/92WaNz9mPeY' }]),
      /links a video/,
    ],
  ];
  it.each(badPlans)('refuses %s', (_name, stages, problem) => {
    const checked = checkDigest(digest({}, stages), LECTURES);
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.problems.join('\n')).toMatch(problem);
  });

  it('sets formulas as maths only in a course written with them', () => {
    const plain = checkDigest(digest(), LECTURES);
    const written = checkDigest(digest({ maths: true }), LECTURES);
    expect(plain.ok && plain.digest.maths).toBe(false);
    expect(written.ok && written.digest.maths).toBe(true);
  });

  it('refuses a lecture left without a rating (D4)', () => {
    const base = digest();
    const checked = checkDigest({ ...base, ratings: { rows: [base.ratings.rows[0]] } }, LECTURES);
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.problems.join('\n')).toMatch(/L11 has no rating/);
  });
});

describe('walking the plan', () => {
  const checked = checkDigest(digest(), LECTURES);
  if (!checked.ok) throw new Error(checked.problems.join(' '));
  const plan = checked.digest.plan;
  const done = (...keys: string[]) => new Set(keys);

  const places = (layout: ReturnType<typeof mapLayout>) =>
    Object.fromEntries(layout.nodes.map((node) => [node.key, [node.x, node.row]]));

  const bare = (key: string, after: string[]) => ({
    key,
    short: key,
    title: key,
    about: 'x',
    after,
    steps: [step('s')],
  });
  const laid = (stages: unknown[]) => {
    const built = checkDigest(digest({}, stages), LECTURES);
    if (!built.ok) throw new Error(built.problems.join(' '));
    return mapLayout(built.digest.plan);
  };

  it('keeps a main line in one column and hangs what branches off it beside it', () => {
    // Most of the course is one run of stages: A, B, C, D, F, with two side trips.
    const layout = laid([
      bare('A', []),
      bare('B', ['A']),
      bare('G', ['B']),
      bare('C', ['B']),
      bare('D', ['C']),
      bare('H', ['D']),
      bare('J', ['D']),
      bare('F', ['D']),
    ]);
    expect(places(layout)).toEqual({
      A: [0, 0],
      B: [0, 1],
      G: [1, 2],
      C: [0, 2],
      D: [0, 3],
      // Three stages end the course on equal terms: the first listed stays on the line.
      H: [0, 4],
      J: [1, 4],
      F: [2, 4],
    });
    expect(layout.columns).toBe(3);
    // The plan of the fixture is short enough to count as a main line too.
    expect(places(mapLayout(plan))).toEqual({ A: [0, 0], B: [0, 1], C: [1, 1], D: [0, 2] });
    expect(mapLayout(plan).edges).toContainEqual({ from: 'C', to: 'D' });
  });

  it('draws a fork of equals as a tree, each stage centred over what follows it', () => {
    const layout = laid([
      bare('A', []),
      bare('B1', ['A']),
      bare('B2', ['B1']),
      bare('B3', ['B1']),
      bare('C1', ['A']),
      bare('C2', ['C1']),
      bare('D1', ['A']),
      bare('D2', ['D1']),
    ]);
    expect(places(layout)).toEqual({
      A: [1.75, 0],
      B1: [0.5, 1],
      B2: [0, 2],
      B3: [1, 2],
      C1: [2, 1],
      C2: [2, 2],
      D1: [3, 1],
      D2: [3, 2],
    });
  });

  it('starts at the first stage and follows a branch once it is begun', () => {
    expect(nextStep(plan, done())?.step.key).toBe('A.1');
    expect(nextStep(plan, done('A.1'))?.step.key).toBe('A.2');
    // Both branches are open after A; the first is offered until the other is begun.
    expect(nextStep(plan, done('A.1', 'A.2'))?.step.key).toBe('B.1');
    expect(nextStep(plan, done('A.1', 'A.2', 'B.1'))?.step.key).toBe('C.1');
    expect(nextStep(plan, done('A.1', 'A.2', 'B.1', 'C.1'))?.step.key).toBe('D.1');
    expect(nextStep(plan, done('A.1', 'A.2', 'B.1', 'C.1', 'D.1'))).toBeNull();
  });

  it('opens a stage only when every stage before it is finished', () => {
    const last = plan.stages[3];
    expect(isOpen(plan, last, done('A.1', 'A.2', 'B.1'))).toBe(false);
    expect(isOpen(plan, last, done('A.1', 'A.2', 'B.1', 'C.1'))).toBe(true);
  });

  it('offers the branches at the end of a stage', () => {
    expect(afterStep(plan, 'A.1')).toMatchObject({ step: { key: 'A.2' }, stages: [] });
    expect(afterStep(plan, 'A.2').stages.map((item) => item.key)).toEqual(['B', 'C']);
    expect(afterStep(plan, 'D.1')).toEqual({ step: null, stages: [] });
  });
});

describe('checkLectures', () => {
  it('reads lengths given as clock times', () => {
    const checked = checkLectures([
      { code: 'L07', title: 'VaR', videoId: '92WaNz9mPeY', durationSeconds: '1:21:15' },
    ]);
    expect(checked).toEqual({
      ok: true,
      lectures: [
        {
          code: 'L07',
          title: 'VaR',
          videoId: '92WaNz9mPeY',
          durationSeconds: 4875,
          speaker: null,
          publishedOn: null,
        },
      ],
    });
  });

  it('refuses a repeated code or a missing video id', () => {
    const checked = checkLectures([
      { code: 'L07', title: 'a', videoId: '92WaNz9mPeY', durationSeconds: 60 },
      { code: 'L07', title: 'b', videoId: 'nope', durationSeconds: 60 },
    ]);
    expect(checked.ok).toBe(false);
  });
});

describe('posting dates', () => {
  it("reads YouTube's own wording of the day", () => {
    expect(publishedOnFrom('Dec 26, 2020')).toBe('2020-12-26');
    expect(publishedOnFrom('Premiered Mar 3, 2024')).toBe('2024-03-03');
    expect(publishedOnFrom('Streamed live on Jan 9, 2023')).toBe('2023-01-09');
    expect(publishedOnFrom('September 14, 2011')).toBe('2011-09-14');
  });

  it('gives null when there is no date to read', () => {
    expect(publishedOnFrom('')).toBeNull();
    expect(publishedOnFrom(null)).toBeNull();
    expect(publishedOnFrom('5 years ago')).toBeNull();
    expect(publishedOnFrom('Foo 12, 2020')).toBeNull();
  });

  it('labels the month and year', () => {
    expect(postedLabel('2020-12-26')).toBe('Dec 2020');
    expect(postedLabel('2011-01-02')).toBe('Jan 2011');
    expect(postedLabel(null)).toBeNull();
    expect(postedLabel('2020-13-01')).toBeNull();
    expect(postedLabel('Dec 2020')).toBeNull();
  });

  it('keeps a valid posting day from the inventory and drops a malformed one', () => {
    const base = { title: 'T', durationSeconds: 60, speaker: null };
    const checked = checkLectures([
      { ...base, code: 'A01', videoId: 'aaaaaaaaaaa', publishedOn: '2025-06-25' },
      { ...base, code: 'A02', videoId: 'bbbbbbbbbbb', publishedOn: 'June 2025' },
      { ...base, code: 'A03', videoId: 'ccccccccccc' },
    ]);
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    expect(checked.lectures.map((lecture) => lecture.publishedOn)).toEqual([
      '2025-06-25',
      null,
      null,
    ]);
  });
});

describe('concept courses', () => {
  const concept = (title: string, blocks: unknown[]) => ({
    title,
    gain: 'Explain the rule and apply it to one company.',
    blocks,
  });
  const gist = {
    type: 'text',
    title: null,
    body: 'What it is and why a business cares.',
    layer: 'gist',
  };
  const how = { type: 'text', title: null, body: 'The mechanism, short.', layer: 'how' };
  const course = (stages: unknown[]) => ({
    format: 'concepts',
    madeFor: 'A tax lead who knows accounting.',
    intro: 'Read the gists first.',
    plan: { intro: 'Two topics.', stages },
    ratings: { intro: '', rows: [] },
    ideas: Array.from({ length: 5 }, (_, at) => ({ title: `Idea ${at}`, body: 'Why it matters.' })),
    errors: { intro: '', rows: [] },
  });

  it('keeps a course with no lectures, short concepts, layers and a warm-up', () => {
    const checked = checkDigest(
      course([
        {
          key: 'A',
          short: 'How tax works',
          title: 'How business tax works',
          about: 'Taxable income is book profit, adjusted.',
          after: [],
          warmup: { question: 'Name a permanent difference.', answer: 'Penalties.', skips: [1] },
          steps: [concept('Book and tax', [gist, how]), concept('Who pays', [gist])],
        },
        {
          key: 'B',
          short: 'Entity',
          title: 'Choosing the entity',
          about: 'The form sets the layers of tax.',
          after: ['A'],
          steps: [concept('Two layers', [gist, { ...how, layer: 'fine' }])],
        },
      ]),
      [],
    );
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    const [first] = checked.digest.plan.stages;
    expect(checked.digest.format).toBe('concepts');
    expect(first.warmup?.skips).toEqual(['A.1']);
    expect(layered(first.steps[0]).map((group) => group.layer)).toEqual(['gist', 'how']);
    expect(gistOf(first.steps[0])).toHaveLength(1);
    expect(digestTotals(checked.digest, []).glanceMinutes).toBeGreaterThan(0);
  });

  const video = {
    type: 'watch',
    videoId: '4rUfoU04QJM',
    title: 'Comparative Advantage',
    channel: 'Marginal Revolution University',
    why: 'The same sum with two people, drawn.',
    layer: 'extra',
  };
  const oneTopic = (steps: unknown[]) =>
    course([{ key: 'A', short: 'Trade', title: 'Trade', about: 'Why trade.', after: [], steps }]);

  it('keeps an optional video without adding its length to the lesson', () => {
    const checked = checkDigest(
      oneTopic([concept('Trade', [gist, how, { ...video, minutes: 25 }])]),
      [],
    );
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    const [step] = checked.digest.plan.stages[0].steps;
    expect(step.minutes).toBe(1);
    expect(step.blocks.at(-1)).toMatchObject({ type: 'watch', minutes: 25, layer: 'extra' });
    expect(digestTotals(checked.digest, []).watchMinutes).toBe(0);
  });

  it('refuses an optional video with no id, above the extras, or shown twice', () => {
    const checked = checkDigest(
      oneTopic([
        concept('No id', [gist, { ...video, videoId: 'https://youtu.be/x' }]),
        concept('Too high', [gist, { ...video, layer: 'how' }]),
        concept('Again', [gist, video]),
      ]),
      [],
    );
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    const problems = checked.problems.join('\n');
    expect(problems).toMatch(/step 1, block 2 has no YouTube video id/);
    expect(problems).toMatch(/an optional video goes in extra/);
    expect(problems).toMatch(/step 3, block 2 repeats a video/);
  });

  it('refuses a concept with no gist, layers out of order, a long gist and a stray skip', () => {
    const long = {
      ...gist,
      body: Array.from({ length: GIST_MAX_WORDS + 5 }, () => 'word').join(' '),
    };
    const checked = checkDigest(
      course([
        {
          key: 'A',
          short: 'How tax works',
          title: 'How business tax works',
          about: 'Taxable income is book profit, adjusted.',
          after: [],
          warmup: { question: 'Q', answer: 'A', skips: [4] },
          steps: [
            concept('No gist', [how]),
            concept('Backwards', [gist, { ...how, layer: 'fine' }, how]),
            concept('Long', [long]),
          ],
        },
      ]),
      [],
    );
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    const problems = checked.problems.join('\n');
    expect(problems).toMatch(/step 1 has no gist/);
    expect(problems).toMatch(/layers go down in order/);
    expect(problems).toMatch(/gist runs \d+ words/);
    expect(problems).toMatch(/warm-up skips 4/);
  });

  it('keeps a map of the subject and refuses one that names what is not there', () => {
    const stage = {
      key: 'A',
      short: 'Start',
      title: 'Start',
      about: 'The start.',
      after: [],
      steps: [concept('One', [gist]), concept('Two', [gist])],
    };
    const map = {
      title: 'Where it lands on the return',
      places: [
        { id: 'books', label: 'The books', note: 'Book profit.', row: 0 },
        { id: 'tax', label: 'Tax', note: '21 percent.', row: 1 },
      ],
      concepts: { 'A.1': ['books'], 'A.2': ['books', 'tax'] },
    };
    const kept = checkDigest({ ...course([stage]), map }, []);
    expect(kept.ok).toBe(true);
    if (!kept.ok) return;
    expect(kept.digest.map?.concepts['A.2']).toEqual(['books', 'tax']);

    const wrong = checkDigest(
      { ...course([stage]), map: { ...map, concepts: { 'A.3': ['books'], 'A.1': ['nowhere'] } } },
      [],
    );
    expect(wrong.ok).toBe(false);
    if (wrong.ok) return;
    const problems = wrong.problems.join('\n');
    expect(problems).toMatch(/names concept A.3/);
    expect(problems).toMatch(/puts A.1 at nowhere/);
  });

  it('keeps a video at the top of a concept and refuses one the app lacks', () => {
    const stage = (video: unknown) => ({
      key: 'A',
      short: 'Start',
      title: 'Start',
      about: 'The start.',
      after: [],
      steps: [{ ...concept('One', [gist]), video }],
    });
    const kept = checkDigest(
      course([
        stage({ file: 'ccorp-asset-or-stock', title: 'Asset sale or stock sale', minutes: 3 }),
      ]),
      [],
    );
    expect(kept.ok).toBe(true);
    if (kept.ok)
      expect(kept.digest.plan.stages[0].steps[0].video?.file).toBe('ccorp-asset-or-stock');
    const refused = checkDigest(course([stage({ file: 'made-up', title: 'X', minutes: 3 })]), []);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.problems.join('\n')).toMatch(/names made-up/);
  });
  it('keeps the names a course gives its layers, and refuses one it cannot use', () => {
    const stage = {
      key: 'A',
      short: 'Start',
      title: 'Start',
      about: 'The start.',
      after: [],
      steps: [concept('One', [gist])],
    };
    const kept = checkDigest({ ...course([stage]), labels: { founder: 'In conversation' } }, []);
    expect(kept.ok).toBe(true);
    if (!kept.ok) return;
    expect(layerLabels(kept.digest).founder).toBe('In conversation');
    expect(layerLabels(kept.digest).gist).toBe('The gist');

    const wrong = checkDigest(
      { ...course([stage]), labels: { how: 'The gist', middle: 'Middle' } },
      [],
    );
    expect(wrong.ok).toBe(false);
    if (wrong.ok) return;
    const problems = wrong.problems.join('\n');
    expect(problems).toMatch(/share a name/);
    expect(problems).toMatch(/names a layer middle/);
  });

  it('refuses layers in a course cut from lectures', () => {
    const stage = {
      key: 'A',
      short: 'Start',
      title: 'Start',
      about: 'The start.',
      after: [],
      steps: [concept('One', [gist])],
    };
    const checked = checkDigest({ ...course([stage]), format: undefined }, []);
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    expect(checked.problems.join('\n')).toMatch(/not a concept course/);
  });
});
