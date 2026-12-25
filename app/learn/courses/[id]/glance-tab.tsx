import Link from '@/components/ui/link';
import { Card } from '@/components/ui/card';
import { gistOf, layerLabels, type Plan } from '@/lib/learn/courses/digest';
import type { Course } from '@/lib/learn/courses/store';
import { cn } from '@/lib/cn';
import { CourseMarkdown } from './course-markdown';
import { courseSegments } from '@/lib/learn/courses/speech';
import { ListenBar, ListenFrom } from './listen-bar';
import { WarmupCheck } from './warmup-check';

/**
 * The overview pass of a concept course (docs/LEARN-DIGEST-SPEC.md, "Concept
 * courses"): every topic with what it is about, and under it every concept's
 * gist, so the whole subject can be read top to bottom before any detail. A
 * concept's title opens its page, where the deeper layers wait behind a
 * press. A topic with a warm-up offers it first, and the concepts it marks as
 * known fold to their titles.
 */
export function GlanceTab({
  course,
  plan,
  text,
  maths,
}: {
  course: Course;
  plan: Plan;
  text: (source: string) => string;
  maths: boolean;
}) {
  const done = new Set(course.progress.lessons);
  const href = (key: string) => `/learn/courses/${course.id}/l/${encodeURIComponent(key)}`;

  return (
    <div className="max-w-prose space-y-5">
      {plan.intro && (
        <CourseMarkdown
          maths={maths}
          markdown={text(plan.intro)}
          className="vault-prose prose-compact"
        />
      )}
      <ListenBar
        segments={courseSegments(plan)}
        full={courseSegments(plan, 'full', layerLabels(course.digest))}
        title="Listen"
        course={course.title}
      />
      <Card padding="none">
        <ol className="divide-y divide-border">
          {plan.stages.map((stage, index) => {
            const unknown = stage.warmup?.skips.filter((key) => !done.has(key)) ?? [];
            return (
              <li key={stage.key} className="card-pad-x space-y-4 py-4">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-body font-medium text-ink [overflow-wrap:anywhere]">
                      <span className="tabular text-ink-muted">{index + 1}. </span>
                      {stage.title}
                    </h2>
                    <ListenFrom topic={index} label={stage.title} />
                  </div>
                  <CourseMarkdown
                    maths={maths}
                    markdown={text(stage.about)}
                    className="vault-prose prose-compact"
                  />
                </div>
                {stage.warmup && unknown.length > 0 && (
                  <WarmupCheck
                    courseId={course.id}
                    skips={unknown}
                    question={
                      <CourseMarkdown
                        maths={maths}
                        markdown={text(stage.warmup.question)}
                        className="vault-prose prose-compact"
                      />
                    }
                    answer={
                      <CourseMarkdown
                        maths={maths}
                        markdown={text(stage.warmup.answer)}
                        className="vault-prose prose-compact"
                      />
                    }
                  />
                )}
                <ol className="space-y-3">
                  {stage.steps.map((step) => {
                    const known = done.has(step.key);
                    return (
                      <li key={step.key} className="space-y-0.5">
                        <Link
                          href={href(step.key)}
                          className={cn(
                            'text-ui font-medium [overflow-wrap:anywhere] hover:underline',
                            known ? 'text-ink-muted' : 'text-ink',
                          )}
                        >
                          {step.title}
                        </Link>
                        {known ? (
                          <p className="text-small text-ink-muted">Done</p>
                        ) : (
                          gistOf(step).map((block, at) =>
                            block.type === 'text' ? (
                              <CourseMarkdown
                                key={at}
                                maths={maths}
                                markdown={text(block.body)}
                                className="vault-prose prose-compact"
                              />
                            ) : null,
                          )
                        )}
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
