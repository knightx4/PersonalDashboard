import Link from '@/components/ui/link';
import { ClipPlayer } from '@/components/learn/clip-player';
import { PageHeader } from '@/components/shell/page-header';
import { PageColumn } from '@/components/shell/page-width';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardSection } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { cn } from '@/lib/cn';
import { sectionSubject } from '@/lib/core/section-path';
import {
  clock,
  isConceptCourse,
  layered,
  layerLabels,
  linkMoments,
  postedLabel,
  type Block,
  type Layer,
  type Lecture,
  type Stage,
  type Step,
} from '@/lib/learn/courses/digest';
import { isPlayId } from '@/lib/learn/courses/plays';
import { drillKey, type Drill } from '@/lib/learn/courses/drill';
import { shortName, type Placed } from '@/lib/learn/courses/plan';
import type { Course } from '@/lib/learn/courses/store';
import { ReaderFigure } from '../../../../read/figure';
import { CourseMarkdown } from '../../course-markdown';
import { momentHref } from '../../course-view';
import { conceptSegments } from '@/lib/learn/courses/speech';
import { ListenBar, ListenSection } from '../../listen-bar';
import { ConceptVideo } from './concept-video';
import { ConceptVisual } from './concept-visual';

import { PlayView } from './play-view';
import { DrillPlay, type DrillText } from './drill-play';
import { StepFoot, type Onward } from './step-foot';
import { WhereMap } from './where-map';

/**
 * One step of a course's plan (docs/LEARN-DIGEST-SPEC.md, "The plan"). At the
 * top, where it sits in its stage, and what it gets you. Its blocks are drawn
 * in the order they were written, because that is the order to take them in:
 * words that set a clip up, the clip playing in the page, what to make of it,
 * a drawing, a piece of a reading, a question to try. At the foot, one press
 * that marks it done and goes on (step-foot.tsx).
 */
export function LessonView({
  course,
  placed,
  next,
}: {
  course: Course;
  placed: Placed;
  next: { step: Step | null; stages: Stage[] };
}) {
  const { stage, step, at } = placed;
  const text = (source: string) => linkMoments(source, course.lectures, momentHref(course.id));
  const byCode = new Map(course.lectures.map((lecture) => [lecture.code, lecture]));
  const stepHref = (key: string) => `/learn/courses/${course.id}/l/${encodeURIComponent(key)}`;
  const mapHref = `/learn/courses/${course.id}`;
  const maths = course.digest?.maths === true;
  // A concept course's steps are its concepts, and the page calls them so.
  const unit = isConceptCourse(course.digest) ? 'Concept' : 'Step';
  const done = new Set(course.progress.lessons);
  // The first clip is ready to play; the rest load when pressed, so a step with several stays light.
  const firstClip = step.blocks.findIndex((block) => block.type === 'clip');
  const minutes = (item: Stage) => item.steps.reduce((sum, each) => sum + each.minutes, 0);
  const map = unit === 'Concept' ? (course.digest?.map ?? null) : null;
  const labels = layerLabels(course.digest);
  // What the player plays, a part per layer, so each layer's own button can play its part alone.
  const spoken = unit === 'Concept' ? conceptSegments(step, labels) : [];
  const partOf = (layer: Layer) => spoken.findIndex((segment) => segment.label === labels[layer]);

  const onward: { kind: 'step' | 'stages'; to: Onward[] } = next.step
    ? {
        kind: 'step',
        to: [{ href: stepHref(next.step.key), title: next.step.title, minutes: next.step.minutes }],
      }
    : {
        kind: 'stages',
        to: next.stages.map((item) => ({
          href: stepHref(item.steps[0].key),
          title: item.title,
          about: item.about,
          minutes: minutes(item),
        })),
      };

  return (
    <PageColumn>
      {/* One readable measure, so the words, the players and the drawings share their edges. */}
      {/* A concept course with a map keeps it beside the words on a wide screen. */}
      <div
        className={cn(map && 'lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start lg:gap-10')}
      >
        <div className="max-w-prose space-y-5">
          <PageHeader
            subject={sectionSubject(
              '/learn/courses',
              'Courses',
              { label: course.title, href: mapHref },
              { label: step.title, href: stepHref(step.key) },
            )}
            title={step.title}
            description={step.gain ?? undefined}
          />

          <div className="space-y-1.5">
            <ol
              className="flex gap-1"
              aria-label={`${unit} ${at + 1} of ${stage.steps.length} in ${shortName(stage)}`}
            >
              {stage.steps.map((item, index) => (
                <li
                  key={item.key}
                  className={cn(
                    'h-1 flex-1 rounded-full',
                    index === at ? 'bg-ink' : done.has(item.key) ? 'bg-accent' : 'bg-border-strong',
                  )}
                />
              ))}
            </ol>
            <p className="tabular text-small text-ink-muted [overflow-wrap:anywhere]">
              {shortName(stage)} · {unit.toLowerCase()} {at + 1} of {stage.steps.length} ·{' '}
              {step.minutes} min
            </p>
          </div>

          {step.visual && <ConceptVisual visual={step.visual} title={step.title} />}

          {step.video && <ConceptVideo video={step.video} />}

          {map && (
            <div className="lg:hidden">
              <WhereMap map={map} stepKey={step.key} compact />
            </div>
          )}

          {unit === 'Concept' && (
            <ListenBar segments={spoken} title="Listen to this concept" course={course.title} />
          )}

          {layered(step).map((group) => {
            const views = group.blocks.map((block) => {
              const index = step.blocks.indexOf(block);
              return (
                <BlockView
                  key={index}
                  block={block}
                  lectures={byCode}
                  text={text}
                  maths={maths}
                  deferred={index !== firstClip}
                  fold={`learn.course.check.${course.id}.${step.key}.${index}`}
                  drill={{
                    courseId: course.id,
                    key: drillKey(step.key, index),
                    last: course.progress.drills[drillKey(step.key, index)] ?? null,
                  }}
                />
              );
            });
            // A course cut from lectures has no layers, and the gist is read as it stands.
            if (group.layer === null)
              return (
                <div key={step.blocks.indexOf(group.blocks[0])} className="space-y-5">
                  {views}
                </div>
              );
            const part = partOf(group.layer);
            if (group.layer === 'gist')
              return (
                <div key={step.blocks.indexOf(group.blocks[0])} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-ui font-medium text-ink">{labels.gist}</h2>
                    {part >= 0 && <ListenSection segment={part} label={labels.gist} />}
                  </div>
                  <div className="space-y-5">{views}</div>
                </div>
              );
            // Every layer starts open; one the person folds stays a press away.
            return (
              <Disclosure
                key={step.blocks.indexOf(group.blocks[0])}
                title={labels[group.layer]}
                meta={
                  <span className="flex items-center gap-2">
                    {layerMeta(group.blocks)}
                    {part >= 0 && <ListenSection segment={part} label={labels[group.layer]} />}
                  </span>
                }
                defaultOpen
                bodyClassName="mt-3 space-y-5"
              >
                {views}
              </Disclosure>
            );
          })}

          <StepFoot
            key={step.key}
            courseId={course.id}
            stepKey={step.key}
            done={done.has(step.key)}
            stageTitle={shortName(stage)}
            onward={onward}
            mapHref={mapHref}
          />
        </div>
        {map && (
          <aside className="hidden lg:sticky lg:top-6 lg:block">
            <WhereMap map={map} stepKey={step.key} />
          </aside>
        )}
      </div>
    </PageColumn>
  );
}

/** The closed line of a layer: how long it takes, and whether it holds a drawing or a question. */
function layerMeta(blocks: Block[]): string {
  const words = blocks
    .map((block) =>
      block.type === 'text'
        ? block.body
        : block.type === 'check'
          ? block.question + block.answer
          : '',
    )
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const videos = blocks.filter((block) => block.type === 'watch').length;
  // Videos are optional and carry their own length, so they add no reading time.
  const parts = words === 0 && videos > 0 ? [] : [`${Math.max(1, Math.round(words / 230))} min`];
  if (videos > 0) parts.push(videos === 1 ? 'a video' : `${videos} videos`);
  if (blocks.some((block) => block.type === 'figure')) parts.push('a drawing');
  if (blocks.some((block) => block.type === 'play')) parts.push('something to try');
  if (blocks.some((block) => block.type === 'check' || block.type === 'drill'))
    parts.push('a question');
  return parts.join(' · ');
}

function BlockView({
  block,
  lectures,
  text,
  maths,
  deferred,
  fold,
  drill,
}: {
  block: Block;
  lectures: ReadonlyMap<string, Lecture>;
  text: (source: string) => string;
  maths: boolean;
  deferred: boolean;
  fold: string;
  drill: { courseId: string; key: string; last: { right: number; of: number; at: string } | null };
}) {
  if (block.type === 'text') {
    return (
      <section className="space-y-1.5">
        {block.title && (
          <h2 className="text-body font-medium text-ink [overflow-wrap:anywhere]">{block.title}</h2>
        )}
        <CourseMarkdown
          maths={maths}
          markdown={text(block.body)}
          className="vault-prose max-w-none"
        />
      </section>
    );
  }

  if (block.type === 'clip') {
    const lecture = lectures.get(block.code);
    if (!lecture) return null;
    return (
      <Card padding="dense" className="space-y-2">
        <p className="tabular text-small text-ink-muted [overflow-wrap:anywhere]">
          Watch · {block.minutes} min · {lecture.speaker ?? lecture.title}
          {postedLabel(lecture.publishedOn)
            ? ` · posted ${postedLabel(lecture.publishedOn)}`
            : ''}{' '}
          · {block.code} {clock(block.start)} to {clock(block.end)}
        </p>
        <p className="text-ui text-ink [overflow-wrap:anywhere]">Listen for: {block.listenFor}</p>
        <ClipPlayer
          videoId={lecture.videoId}
          title={lecture.title}
          start={block.start}
          end={block.end}
          deferred={deferred}
        />
      </Card>
    );
  }

  if (block.type === 'watch') {
    return (
      <Card padding="dense" className="space-y-2">
        <p className="tabular text-small text-ink-muted [overflow-wrap:anywhere]">
          Optional video · {block.channel}
          {block.minutes ? ` · ${block.minutes} min` : ''}
        </p>
        <p className="text-ui text-ink [overflow-wrap:anywhere]">{block.why}</p>
        {/* Loaded on a press, so a lesson that is only read asks YouTube for nothing. */}
        <ClipPlayer videoId={block.videoId} title={block.title} deferred />
      </Card>
    );
  }

  if (block.type === 'figure') return <ReaderFigure figure={block} />;

  // A play taken out of the app leaves the lesson whole, so its place is simply passed over.
  if (block.type === 'play') return isPlayId(block.play) ? <PlayView id={block.play} /> : null;

  if (block.type === 'reading') {
    return (
      <Card padding="dense" className="space-y-3">
        <div className="space-y-0.5">
          <p className="text-small text-ink-muted">Reading</p>
          <h2 className="text-body font-medium text-ink [overflow-wrap:anywhere]">{block.title}</h2>
          {(block.author || block.source) && (
            <p className="text-small text-ink-muted [overflow-wrap:anywhere]">
              {[block.author, block.source].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        <CourseMarkdown
          maths={maths}
          markdown={text(block.body)}
          className="vault-prose prose-compact"
        />
        {block.excerpt.length > 0 && (
          <div className="space-y-3 border-l-2 border-border-strong pl-4">
            <div className="vault-prose">
              {block.excerpt.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            {block.licence && (
              <p className="text-small text-ink-muted [overflow-wrap:anywhere]">
                The author&rsquo;s text, shown under {block.licence}.
              </p>
            )}
          </div>
        )}
        {block.url && (
          <Link
            href={block.url}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-w-full')}
          >
            Open the whole text
          </Link>
        )}
      </Card>
    );
  }

  if (block.type === 'drill') {
    return (
      <Card padding="dense" className="space-y-3">
        <div className="space-y-0.5">
          <p className="text-small text-ink-muted">
            Drill · {block.parts.length === 1 ? 'one part' : `${block.parts.length} parts`}
          </p>
          <h2 className="text-body font-medium text-ink [overflow-wrap:anywhere]">{block.title}</h2>
        </div>
        <DrillPlay
          courseId={drill.courseId}
          drillKey={drill.key}
          drill={block}
          last={drill.last}
          text={drillText(block, (source, aside) => (
            <CourseMarkdown
              maths={maths}
              markdown={text(source)}
              className={
                aside ? 'vault-prose prose-compact prose-aside' : 'vault-prose prose-compact'
              }
            />
          ))}
        />
      </Card>
    );
  }

  return (
    <CardSection title="Try it" fold={fold}>
      <div className="space-y-3">
        <CourseMarkdown
          maths={maths}
          markdown={text(block.question)}
          className="vault-prose prose-compact"
        />
        <Disclosure title="The answer">
          <CourseMarkdown
            maths={maths}
            markdown={text(block.answer)}
            className="vault-prose prose-compact"
          />
        </Disclosure>
      </div>
    </CardSection>
  );
}

/** A drill's words drawn on the server, for the part of it that runs in the browser. */
function drillText(
  drill: Drill,
  draw: (source: string, aside?: boolean) => React.ReactNode,
): DrillText {
  return {
    setup: draw(drill.setup),
    parts: drill.parts.map((part) => {
      const prompt = draw(part.prompt);
      if (part.kind === 'choose')
        return {
          prompt,
          options: part.options.map((option) => ({
            text: draw(option.text),
            why: draw(option.why, true),
          })),
        };
      if (part.kind === 'number') return { prompt, working: draw(part.working) };
      if (part.kind === 'sort')
        return {
          prompt,
          items: part.items.map((item) => ({ text: draw(item.text), why: draw(item.why, true) })),
        };
      return { prompt, rows: part.rows.map((row) => (row.why ? draw(row.why, true) : null)) };
    }),
  };
}
