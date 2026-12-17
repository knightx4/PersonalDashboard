import { cn } from '@/lib/cn';
import type { CourseMap, MapPlace } from '@/lib/learn/courses/digest';

/**
 * Where this concept fits (docs/LEARN-DIGEST-SPEC.md, "Where this fits"): the
 * course's picture of its subject as a small map, its places top to bottom
 * with a line down between rows, and the places this concept is about lit.
 * Beside the page on a wide screen, kept in view as the page scrolls; above
 * the words on a phone. Under the map, what each lit place is.
 */
export function WhereMap({
  map,
  stepKey,
  compact = false,
}: {
  map: CourseMap;
  stepKey: string;
  /** A phone's version: the places in one flowing line, so the words are not pushed far down. */
  compact?: boolean;
}) {
  const here = new Set(map.concepts[stepKey] ?? []);
  const rows = new Map<number, MapPlace[]>();
  for (const place of map.places) rows.set(place.row, [...(rows.get(place.row) ?? []), place]);
  const ordered = [...rows.entries()].sort(([a], [b]) => a - b).map(([, places]) => places);
  const lit = map.places.filter((place) => here.has(place.id));
  const pill = (on: boolean) =>
    cn(
      'rounded-full px-2.5 py-1 text-center text-small',
      on ? 'bg-accent font-medium text-fill-ink' : 'bg-surface text-ink-muted',
    );

  if (compact)
    return (
      <section className="space-y-2" aria-label={map.title}>
        <h2 className="text-small font-medium text-ink-muted">{map.title}</h2>
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
          {ordered.map((places, index) => (
            <li key={places[0].id} className="flex items-center gap-1">
              {index > 0 && (
                <span aria-hidden className="text-small text-ink-muted">
                  ›
                </span>
              )}
              {places.map((place, at) => (
                <span key={place.id} className="flex items-center gap-1">
                  {at > 0 && <span className="text-small text-ink-muted">and</span>}
                  <span
                    title={place.note}
                    aria-current={here.has(place.id) ? 'location' : undefined}
                    className={pill(here.has(place.id))}
                  >
                    {place.label}
                  </span>
                </span>
              ))}
            </li>
          ))}
        </ol>
      </section>
    );

  return (
    <section className="space-y-3" aria-label={map.title}>
      <h2 className="text-small font-medium text-ink-muted">{map.title}</h2>
      <ol className="mx-auto max-w-72">
        {ordered.map((places, index) => (
          <li key={places[0].id}>
            {/* The line down from the row above: each row feeds the next. */}
            {index > 0 && <div aria-hidden className="mx-auto h-2 w-px bg-border-strong" />}
            <div className="flex justify-center gap-1.5">
              {places.map((place) => {
                const on = here.has(place.id);
                return (
                  <span
                    key={place.id}
                    title={place.note}
                    aria-current={on ? 'location' : undefined}
                    className={cn('min-w-0 flex-1 truncate', pill(on))}
                  >
                    {place.label}
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      {lit.length > 0 && (
        <dl className="space-y-1.5">
          {lit.map((place) => (
            <div key={place.id}>
              <dt className="text-small font-medium text-ink">{place.label}</dt>
              <dd className="text-small text-ink-muted [overflow-wrap:anywhere]">{place.note}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
