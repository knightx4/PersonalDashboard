import { Disclosure } from '@/components/ui/disclosure';
import { cn } from '@/lib/cn';
import type { CourseMap, MapPlace } from '@/lib/learn/courses/digest';

/**
 * Where this concept fits (docs/LEARN-DIGEST-SPEC.md, "Where this fits"): the
 * course's picture of its subject, drawn top to bottom, with the places this
 * concept is about lit. It sits near the top of every concept's page, open
 * until the person folds it, and this browser keeps it the way it was left.
 */
export function WhereMap({
  map,
  stepKey,
  courseId,
}: {
  map: CourseMap;
  stepKey: string;
  courseId: string;
}) {
  const here = new Set(map.concepts[stepKey] ?? []);
  const rows = new Map<number, MapPlace[]>();
  for (const place of map.places) rows.set(place.row, [...(rows.get(place.row) ?? []), place]);
  const ordered = [...rows.entries()].sort(([a], [b]) => a - b).map(([, places]) => places);
  const lit = map.places.filter((place) => here.has(place.id)).map((place) => place.label);

  return (
    <Disclosure
      title={map.title}
      meta={lit.length > 0 ? lit.join(' · ') : undefined}
      defaultOpen
      remember={`learn.course.where.${courseId}`}
      bodyClassName="mt-3"
    >
      <ol aria-label={map.title}>
        {ordered.map((places, index) => (
          <li key={places[0].id}>
            {/* The line down from the row above: each row feeds the next. */}
            {index > 0 && <div aria-hidden className="mx-auto h-3 w-px bg-border-strong" />}
            <div className={cn('grid gap-2', places.length > 1 && 'grid-cols-2')}>
              {places.map((place) => {
                const on = here.has(place.id);
                return (
                  <div
                    key={place.id}
                    aria-current={on ? 'location' : undefined}
                    className={cn(
                      'rounded-control border px-3 py-2' /* ui-ok: a box in a diagram, where the boxes and the lines between them are the drawing */,
                      on ? 'border-accent bg-accent-tint/30' : 'border-border',
                    )}
                  >
                    <p
                      className={cn(
                        'text-ui font-medium [overflow-wrap:anywhere]',
                        on ? 'text-ink' : 'text-ink-muted',
                      )}
                    >
                      {place.label}
                      {on && (
                        <span className="text-small font-normal text-accent"> · this concept</span>
                      )}
                    </p>
                    <p className="text-small text-ink-muted [overflow-wrap:anywhere]">
                      {place.note}
                    </p>
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
    </Disclosure>
  );
}
