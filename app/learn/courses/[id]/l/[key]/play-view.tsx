'use client';

import { useId, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/field';
import { Segmented } from '@/components/ui/segmented';
import { ValueList, ValueRow } from '@/components/ui/value-row';
import { cn } from '@/lib/cn';
import { PLAYS, type PlayId } from '@/lib/learn/courses/plays';
import {
  percent,
  show,
  startValues,
  usd,
  type Control,
  type Figure,
  type Part,
  type Play,
  type Section,
  type Tone,
  type Unit,
  type Values,
} from '@/lib/learn/courses/plays/types';

const FILL: Record<Tone, string> = {
  basis: 'bg-accent',
  gain: 'bg-caution-fill',
  tax: 'bg-danger',
  tax2: 'bg-danger/50',
  free: 'bg-positive',
  rest: 'bg-border-strong',
};

/**
 * A play in the lesson (lib/learn/courses/plays): a rule's own numbers under
 * sliders and switches, redrawn as they move, with a sentence saying what
 * changed and why. Nothing is asked, marked or saved.
 */
export function PlayView({ id }: { id: PlayId }) {
  const play: Play = PLAYS[id];
  const start = startValues(play);
  const [values, setValues] = useState<Values>(start);
  const moved = Object.keys(start).some((key) => values[key] !== start[key]);
  const set = (next: Values) => setValues((now) => ({ ...now, ...next }));

  return (
    <Card padding="dense" className="space-y-5">
      <div className="space-y-0.5">
        <p className="text-small text-ink-muted">Try it</p>
        <h2 className="text-body font-medium text-ink">{play.title}</h2>
      </div>
      {play.sections.map((section) => (
        <SectionView
          key={section.title}
          section={section}
          alone={play.sections.length === 1}
          values={values}
          set={set}
        />
      ))}
      {moved && (
        <Button type="button" variant="secondary" size="sm" onClick={() => setValues(start)}>
          <RotateCcw aria-hidden strokeWidth={1.75} />
          Back to the lesson’s numbers
        </Button>
      )}
      <p className="text-small text-ink-muted">{play.leftOut}</p>
    </Card>
  );
}

function SectionView({
  section,
  alone,
  values,
  set,
}: {
  section: Section;
  alone: boolean;
  values: Values;
  set: (next: Values) => void;
}) {
  const view = section.view(values);
  // A slider sits under the drawing it moves, so a thumb on it never covers the drawing.
  const above = section.controls.filter((control) => control.kind !== 'slider');
  const sliders = section.controls.filter((control) => control.kind === 'slider');
  const draw = (control: Control) => (
    <ControlView key={control.id} control={control} value={values[control.id]} set={set} />
  );

  return (
    <section className={cn('space-y-4', !alone && 'border-t border-border pt-4')}>
      <div className="space-y-1">
        {!alone && <h3 className="text-ui font-medium text-ink">{section.title}</h3>}
        {section.intro && <p className="text-ui text-ink-muted">{section.intro}</p>}
      </div>
      {section.presets && (
        <div className="flex flex-wrap gap-2">
          {section.presets.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              variant="secondary"
              size="sm"
              aria-pressed={Object.entries(preset.values).every(
                ([key, value]) => values[key] === value,
              )}
              onClick={() => set(preset.values)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      )}
      {above.length > 0 && <div className="space-y-3">{above.map(draw)}</div>}
      {view.headline && (
        <div>
          <p className="text-small text-ink-muted">{view.headline.label}</p>
          <p className="tabular text-headline font-medium text-ink">{view.headline.value}</p>
        </div>
      )}
      {view.figures.map((figure, index) => (
        <FigureView key={index} figure={figure} />
      ))}
      {sliders.length > 0 && <div className="space-y-1">{sliders.map(draw)}</div>}
      <p aria-live="polite" className="tabular text-ui text-ink">
        {view.say}
      </p>
    </section>
  );
}

function ControlView({
  control,
  value,
  set,
}: {
  control: Control;
  value: number;
  set: (next: Values) => void;
}) {
  const id = useId();
  const put = (next: number) => set({ [control.id]: next });

  if (control.kind === 'slider') {
    const shown = show(value, control.unit);
    return (
      <div>
        <div className="flex items-baseline justify-between gap-3 text-ui">
          <label htmlFor={id} className="text-ink-muted">
            {control.label}
          </label>
          <output htmlFor={id} className="tabular shrink-0 font-medium text-ink">
            {shown}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={control.min}
          max={control.max}
          step={control.step}
          value={value}
          aria-valuetext={shown}
          onChange={(event) => put(Number(event.target.value))}
          // ui-ok: the hit area is the 44px touch minimum, not a control height
          className="block h-11 w-full cursor-pointer touch-pan-y accent-accent"
        />
      </div>
    );
  }

  if (control.kind === 'switch') {
    return (
      <label className="flex min-h-8 cursor-pointer items-center justify-between gap-4 text-ui text-ink">
        {control.label}
        <Switch checked={value === 1} onChange={(event) => put(event.target.checked ? 1 : 0)} />
      </label>
    );
  }

  if (control.kind === 'choice') {
    return (
      <div className="space-y-1.5">
        <p className="text-ui text-ink-muted">{control.label}</p>
        <Segmented
          label={control.label}
          value={String(value)}
          options={control.options.map((label, index) => ({ value: String(index), label }))}
          onChange={(next) => put(Number(next))}
        />
      </div>
    );
  }

  const last = control.labels.length - 1;
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="tabular text-ui text-ink">
        <span className="text-ink-muted">
          Step {value + 1} of {last + 1}:
        </span>{' '}
        {control.labels[value]}
      </p>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={value === 0}
          onClick={() => put(value - 1)}
        >
          <ArrowLeft aria-hidden strokeWidth={1.75} />
          Back
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={value === last}
          onClick={() => put(value + 1)}
        >
          Next
          <ArrowRight aria-hidden strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}

function FigureView({ figure }: { figure: Figure }) {
  if (figure.kind === 'columns') {
    return (
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${figure.columns.length}, minmax(0, 1fr))` }}
      >
        {figure.columns.map((column) => (
          <div key={column.label} className="space-y-2">
            <div>
              <p className="text-ui font-medium text-ink">{column.label}</p>
              {column.note && <p className="tabular text-small text-ink-muted">{column.note}</p>}
            </div>
            <div
              aria-hidden
              className="flex h-36 flex-col justify-end overflow-hidden rounded-t-control border-b border-ink"
            >
              {column.parts.map((part) => (
                <span
                  key={part.label}
                  className={cn('block shrink-0', FILL[part.tone])}
                  style={{ height: length(part.value, figure.max) }}
                />
              ))}
            </div>
            {column.parts.map((part) => (
              <div key={part.label}>
                <p className="text-small text-ink-muted">
                  <Dot tone={part.tone} />
                  {part.label}
                </p>
                <p className="tabular text-body font-medium text-ink">{usd(part.value)}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (figure.kind === 'bar') {
    return (
      <div className="space-y-3">
        {/* ui-ok: a drawing's height, not a control's */}
        <div aria-hidden className="relative flex h-12 overflow-hidden rounded-control bg-sunken">
          {figure.parts.map((part) => (
            <span
              key={part.label}
              className={cn('block shrink-0', FILL[part.tone])}
              style={{ width: length(part.value, figure.max) }}
            />
          ))}
          {figure.mark && <Mark at={length(figure.mark.at, figure.max)} />}
        </div>
        {figure.mark && <p className="tabular text-small text-ink-muted">{figure.mark.label}</p>}
        <PartRows parts={figure.parts} unit={figure.unit ?? 'usd'} />
      </div>
    );
  }

  if (figure.kind === 'run') {
    return (
      <figure className="space-y-1.5">
        <figcaption className="text-small text-ink-muted">{figure.label}</figcaption>
        <div aria-hidden className="flex h-28 gap-0.5 border-b border-ink">
          {figure.shares.map((share, index) => (
            <span key={index} className="flex flex-1 flex-col justify-end bg-sunken">
              <span
                className={cn(
                  'block',
                  figure.at === undefined || figure.at === index ? 'bg-accent' : 'bg-border-strong',
                )}
                style={{ height: length(share, 1) }}
              />
            </span>
          ))}
        </div>
        <div className="flex justify-between text-small text-ink-muted">
          <span>{figure.from}</span>
          <span>{figure.to}</span>
        </div>
      </figure>
    );
  }

  if (figure.kind === 'line') {
    return (
      <figure className="space-y-1.5">
        <figcaption className="flex items-baseline justify-between gap-3 text-ui">
          <span className="text-ink-muted">{figure.label}</span>
          <span className="tabular font-medium text-ink">{percent(figure.share)}</span>
        </figcaption>
        {/* ui-ok: a drawing's height, not a control's */}
        <div aria-hidden className="relative h-12 overflow-hidden rounded-control bg-sunken">
          <span
            className={cn('block h-full', figure.ok ? 'bg-accent' : 'bg-caution-fill')}
            style={{ width: length(figure.share, figure.max ?? 1) }}
          />
          <Mark at={length(figure.mark, figure.max ?? 1)} />
        </div>
        <p className="tabular text-small text-ink-muted">{figure.markLabel}</p>
      </figure>
    );
  }

  return (
    <ValueList>
      {figure.rows.map((row, index) => (
        <ValueRow
          key={row.label}
          align="end"
          label={row.label}
          value={row.value}
          total={figure.total && index === figure.rows.length - 1}
        />
      ))}
    </ValueList>
  );
}

function Mark({ at }: { at: string }) {
  return <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: at }} />;
}

function PartRows({ parts, unit }: { parts: Part[]; unit: Unit }) {
  return (
    <ValueList>
      {parts.map((part) => (
        <ValueRow
          key={part.label}
          align="end"
          label={part.label}
          labelView={
            <>
              <Dot tone={part.tone} />
              {part.label}
            </>
          }
          value={show(part.value, unit)}
        />
      ))}
    </ValueList>
  );
}

function Dot({ tone }: { tone: Tone }) {
  return (
    <span aria-hidden className={cn('mr-1.5 inline-block size-2.5 rounded-pill', FILL[tone])} />
  );
}

/** A part's length on its scale, never past the end. */
function length(value: number, max: number): string {
  return `${Math.min(1, Math.max(0, max > 0 ? value / max : 0)) * 100}%`;
}
