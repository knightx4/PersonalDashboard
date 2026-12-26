'use client';

import { BuildView } from '@/app/learn/courses/[id]/build-view';
import { CourseView } from '@/app/learn/courses/[id]/course-view';
import { PlayView } from '@/app/learn/courses/[id]/l/[key]/play-view';
import { PLAYS, type PlayId } from '@/lib/learn/courses/plays';
import { LessonView } from '@/app/learn/courses/[id]/l/[key]/lesson-view';
import { CoursesView } from '@/app/learn/courses/courses-view';
import { freshSteps } from '@/lib/learn/courses/build';
import { COURSE_CATALOGUE } from '@/lib/learn/courses/catalogue';
import { checkDigest, type Block, type Digest, type Lecture } from '@/lib/learn/courses/digest';
import { readDrill } from '@/lib/learn/courses/drill';
import { afterStep, findStep } from '@/lib/learn/courses/plan';
import type { Course } from '@/lib/learn/courses/store';
import fixture from './course-digest-fixture.json';
import conceptFixture from './concept-course-fixture.json';
import { DRILL_FIXTURE } from '@/lib/learn/courses/drill-fixture';

/**
 * Gallery fixtures for Learn's Courses tab (learn 0194): the list with one
 * course built and one building, a build part way through, a built course on
 * its map before a step is taken and with a branch under way, its lectures,
 * and a step in the middle of a stage and at the end of one. The digest is a
 * real one, MIT 18.S096, as the save keeps it: every stage and step, with
 * the steps' own text kept for the first stage alone, since that is the only
 * stage a step surface opens.
 */

const lectures = fixture.lectures as Lecture[];
const digest = fixture.digest as Digest;
const [OPENING, RISK] = digest.plan.stages;

const READY: Course = {
  id: '00000000-0000-4000-8000-0000000c0001',
  title: 'MIT Quantitative Finance, Condensed',
  provider: 'MIT OpenCourseWare',
  sourceUrl: null,
  about:
    '18.S096 Topics in Mathematics with Applications in Finance (Fall 2013), plus four 2024 guest lectures.',
  goal: 'See how a sell-side quant desk measures risk and prices by replication.',
  budgetMinutes: 240,
  catalogueKey: 'mit-18s096-2013',
  status: 'ready',
  steps: [],
  totals: {
    videos: 28,
    runtimeMinutes: 2202,
    pathMinutes: 301,
    watchMinutes: 239,
    stages: 9,
    steps: 39,
    share: 0.11,
    watch: 5,
    parts: 8,
    skim: 14,
    skip: 1,
  },
  progress: { clips: [], lessons: [], drills: {} },
  error: null,
  runUrl: null,
  requestedAt: '2026-11-16T06:00:00Z',
  takenAt: '2026-11-16T06:01:00Z',
  builtAt: '2026-11-16T07:10:00Z',
  updatedAt: '2026-11-16T07:10:00Z',
  digest,
  lectures,
};

const BUILDING: Course = {
  ...READY,
  id: '00000000-0000-4000-8000-0000000c0002',
  title: 'Neural Networks: Zero to Hero',
  provider: 'Andrej Karpathy',
  goal: 'Understand how a language model works from the inside.',
  catalogueKey: 'karpathy-zero-to-hero',
  status: 'building',
  totals: { videos: 10, runtimeMinutes: 1161 },
  progress: { clips: [], lessons: [], drills: {} },
  builtAt: null,
  digest: null,
  lectures: [],
  steps: freshSteps().map((step, index) =>
    index < 2
      ? {
          ...step,
          state: 'done' as const,
          detail: index === 0 ? '10 videos, 19:21:02' : '10 of 10',
        }
      : index === 2
        ? { ...step, state: 'running' as const, detail: '6 of 10' }
        : step,
  ),
};

export function CourseDigestListPreview() {
  const have = new Set([READY.catalogueKey, BUILDING.catalogueKey]);
  return (
    <CoursesView
      courses={[BUILDING, READY]}
      catalogue={COURSE_CATALOGUE.filter((course) => !have.has(course.key))}
    />
  );
}

export function CourseDigestBuildingPreview() {
  return <BuildView course={BUILDING} />;
}

export function CourseDigestPlanPreview() {
  return <CourseView course={READY} digest={digest} tab="plan" />;
}

// The opening stage finished and the first branch begun: the map shows the
// line walked, and opens on the branch under way.
const UNDER_WAY: Course = {
  ...READY,
  progress: {
    clips: [],
    lessons: [...OPENING.steps.map((step) => step.key), RISK.steps[0].key],
    drills: {},
  },
};

export function CourseDigestPlanUnderWayPreview() {
  return <CourseView course={UNDER_WAY} digest={digest} tab="plan" />;
}

export function CourseDigestLecturesPreview() {
  return <CourseView course={READY} digest={digest} tab="lectures" />;
}

const stepProps = (course: Course, key: string) => ({
  course,
  placed: findStep((course.digest ?? digest).plan, key)!,
  next: afterStep((course.digest ?? digest).plan, key),
});

export function CourseDigestLessonPreview() {
  return <LessonView {...stepProps(READY, OPENING.steps[0].key)} />;
}

// The last step of the opening stage, so the foot offers the branches.
export function CourseDigestLessonBranchPreview() {
  const last = OPENING.steps[OPENING.steps.length - 1].key;
  const course: Course = {
    ...READY,
    progress: {
      clips: [],
      lessons: OPENING.steps.slice(0, -1).map((step) => step.key),
      drills: {},
    },
  };
  return <LessonView {...stepProps(course, last)} />;
}

// A step with a drill after its commentary, read the way the save reads one.
const DRILL = readDrill(DRILL_FIXTURE, 'Drill', (value) =>
  typeof value === 'string' ? value.trim() : '',
).drill;

export function CourseDigestLessonDrillPreview() {
  const [first, ...rest] = OPENING.steps;
  const withDrill: Digest = {
    ...digest,
    plan: {
      ...digest.plan,
      stages: [
        {
          ...OPENING,
          steps: [
            { ...first, blocks: [first.blocks.find((block) => block.type === 'text')!, DRILL] },
            ...rest,
          ],
        },
        ...digest.plan.stages.slice(1),
      ],
    },
  };
  const course: Course = { ...READY, digest: withDrill };
  return (
    <LessonView
      course={course}
      placed={findStep(withDrill.plan, first.key)!}
      next={afterStep(withDrill.plan, first.key)}
    />
  );
}

/**
 * A concept course (docs/LEARN-DIGEST-SPEC.md, "Concept courses"): Tax
 * Fundamentals as migration learn 0203 wrote it, with its map (learn 0204)
 * and its pictures (learn 0205), read the way the save reads it. The step is
 * section 179 and bonus, which lights two places on the map.
 */
const CONCEPTS = (() => {
  const checked = checkDigest(conceptFixture, []);
  if (!checked.ok) throw new Error(checked.problems.join('\n'));
  return checked.digest;
})();
const CONCEPT_COURSE: Course = {
  ...READY,
  id: '00000000-0000-4000-8000-0000000c0003',
  title: 'Tax Fundamentals: Concept by Concept',
  provider: 'Dash',
  catalogueKey: null,
  digest: CONCEPTS,
  lectures: [],
  progress: { clips: [], lessons: ['E.1', 'E.2'], drills: {} },
};

/** Every play a concept can carry (lib/learn/courses/plays), each as its lesson opens it. */
export function CoursePlaysPreview() {
  return (
    <div className="max-w-prose space-y-6">
      {(Object.keys(PLAYS) as PlayId[]).map((id) => (
        <PlayView key={id} id={id} />
      ))}
    </div>
  );
}

/** The same lesson with the part that sets the scene, which courses written since learn 0218 carry. */
const SCENE: Block = {
  type: 'text',
  title: null,
  layer: 'context',
  body: 'Ledgerline has just paid $300,000 for servers. For its books, that cost is spread over the years the servers will be used. Congress has often wanted businesses to buy equipment sooner, so it lets them deduct far more of the cost at the start. The last lesson showed the ordinary schedule. This one covers the two rules that let Ledgerline skip most of it.',
};

/** An optional video by someone else, last on the page and loaded only when pressed. */
const WATCH: Block = {
  type: 'watch',
  layer: 'extra',
  videoId: '4rUfoU04QJM',
  title: 'Comparative Advantage',
  channel: 'Marginal Revolution University',
  minutes: null,
  why: 'An economist works through trade between two people, and asks what happened to an island that was cut off from it.',
};

export function CourseConceptLessonPreview() {
  const props = stepProps(CONCEPT_COURSE, 'E.3');
  const { step } = props.placed;
  const gist = step.blocks.filter((block) => block.layer === 'gist');
  const rest = step.blocks.filter((block) => block.layer !== 'gist');
  return (
    <LessonView
      {...props}
      placed={{ ...props.placed, step: { ...step, blocks: [...gist, SCENE, ...rest, WATCH] } }}
    />
  );
}
