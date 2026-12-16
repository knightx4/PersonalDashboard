'use client';

import { useState, useTransition } from 'react';
import { Check, Flag, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import {
  emptyResponse,
  isAnswered,
  isRight,
  showFigure,
  type Drill,
  type DrillPart,
  type DrillResult,
  type PartResponse,
} from '@/lib/learn/courses/drill';
import { saveDrillResult } from '../../../actions';

/**
 * A drill answered in the page (lib/learn/courses/drill.ts). Each part is
 * answered and checked on its own, and the check shows why every choice is
 * right or wrong, so a miss teaches. A part's first check is what counts; a
 * sum can be tried again before the working is shown, because finding your
 * own slip is the practice. Once every part is checked the result is kept,
 * and the drill can be taken again.
 *
 * The words are drawn on the server (lesson-view.tsx) and handed in as
 * nodes, so the course's markdown and maths render as everywhere else.
 */

export type DrillText = {
  setup: React.ReactNode;
  parts: {
    prompt: React.ReactNode;
    /** choose: each option's text and why. */
    options?: { text: React.ReactNode; why: React.ReactNode }[];
    /** number: the working. */
    working?: React.ReactNode;
    /** sort: each item's text and why. */
    items?: { text: React.ReactNode; why: React.ReactNode }[];
    /** spot: each row's why, when it has one. */
    rows?: (React.ReactNode | null)[];
  }[];
};

type PartState = { response: PartResponse; checked: boolean; firstRight: boolean | null; revealed: boolean };

const fresh = (drill: Drill): PartState[] =>
  drill.parts.map((part) => ({
    response: emptyResponse(part),
    checked: false,
    firstRight: null,
    revealed: false,
  }));

export function DrillPlay({
  courseId,
  drillKey,
  drill,
  text,
  last,
}: {
  courseId: string;
  drillKey: string;
  drill: Drill;
  text: DrillText;
  last: DrillResult | null;
}) {
  const [states, setStates] = useState<PartState[]>(() => fresh(drill));
  const [round, setRound] = useState(0);
  const [saving, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [kept, setKept] = useState<DrillResult | null>(last);

  const finished = states.every((state) => state.revealed);
  const right = states.filter((state) => state.firstRight).length;

  const update = (index: number, change: (state: PartState) => PartState) => {
    const next = states.map((state, at) => (at === index ? change(state) : state));
    setStates(next);
    const nowFinished = next.every((state) => state.revealed);
    if (!nowFinished || finished) return;
    // The last part was just checked: keep the result, outside the state update so it runs once.
    const score = next.filter((state) => state.firstRight).length;
    setFailed(false);
    start(async () => {
      try {
        await saveDrillResult(courseId, drillKey, score, drill.parts.length);
        setKept({ right: score, of: drill.parts.length, at: new Date().toISOString() });
      } catch {
        setFailed(true);
      }
    });
  };

  const again = () => {
    setStates(fresh(drill));
    setRound((value) => value + 1);
    setFailed(false);
  };

  return (
    <div className="space-y-4">
      <div className="vault-prose prose-compact">{text.setup}</div>
      {drill.parts.map((part, index) => (
        <PartView
          key={`${round}-${index}`}
          number={drill.parts.length > 1 ? index + 1 : null}
          part={part}
          text={text.parts[index]}
          state={states[index]}
          onChange={(response) => update(index, (state) => ({ ...state, response }))}
          onCheck={() =>
            update(index, (state) => {
              const good = isRight(part, state.response);
              // A sum wrong at first can be tried again; every other kind shows its reasons at once.
              const revealed = good || part.kind !== 'number' || state.checked;
              return {
                ...state,
                checked: true,
                firstRight: state.firstRight ?? good,
                revealed,
              };
            })
          }
          onReveal={() => update(index, (state) => ({ ...state, revealed: true }))}
        />
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
        {finished ? (
          <p className="tabular text-ui font-medium text-ink" role="status">
            {right} of {drill.parts.length} right on the first try
          </p>
        ) : kept ? (
          <p className="tabular text-small text-ink-muted">
            Last try: {kept.right} of {kept.of} right
          </p>
        ) : (
          <p className="text-small text-ink-muted">
            Answer each part, then check it. The first check is the one that counts.
          </p>
        )}
        {finished && (
          <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={again} disabled={saving}>
            <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden />
            Take it again
          </Button>
        )}
        {failed && (
          <p role="alert" className="text-small text-danger">
            That result did not save. Your answers are still marked here.
          </p>
        )}
      </div>
    </div>
  );
}

function PartView({
  number,
  part,
  text,
  state,
  onChange,
  onCheck,
  onReveal,
}: {
  number: number | null;
  part: DrillPart;
  text: DrillText['parts'][number];
  state: PartState;
  onChange: (response: PartResponse) => void;
  onCheck: () => void;
  onReveal: () => void;
}) {
  const ready = isAnswered(part, state.response);
  const locked = state.revealed;
  const good = state.checked && isRight(part, state.response);

  return (
    <section className="space-y-2.5">
      <div className="flex items-start gap-2">
        {number !== null && (
          <span className="tabular pt-px text-ui font-medium text-ink-muted">{number}.</span>
        )}
        <div className="vault-prose prose-compact min-w-0 flex-1">{text.prompt}</div>
      </div>

      {part.kind === 'choose' && state.response.kind === 'choose' && (
        <ChooseView part={part} text={text} picked={state.response.picked} locked={locked} onChange={onChange} />
      )}
      {part.kind === 'number' && state.response.kind === 'number' && (
        <NumberView part={part} typed={state.response.typed} locked={locked} onChange={onChange} onCheck={ready ? onCheck : undefined} />
      )}
      {part.kind === 'sort' && state.response.kind === 'sort' && (
        <SortView part={part} text={text} placed={state.response.placed} locked={locked} onChange={onChange} />
      )}
      {part.kind === 'spot' && state.response.kind === 'spot' && (
        <SpotView part={part} text={text} flagged={state.response.flagged} locked={locked} onChange={onChange} />
      )}

      {!locked && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button type="button" size="sm" className="min-h-11 sm:min-h-0" disabled={!ready} onClick={onCheck}>
            Check
          </Button>
          {part.kind === 'number' && state.checked && (
            <>
              <span className="text-small text-danger" role="status">
                Not right yet. Change it and check again, or see the working.
              </span>
              <Button type="button" variant="ghost" size="sm" className="min-h-11 sm:min-h-0" onClick={onReveal}>
                Show the working
              </Button>
            </>
          )}
          {part.kind === 'choose' && !ready && (
            <span className="text-small text-ink-muted">
              {part.options.filter((option) => option.right).length > 1
                ? 'Pick every one that applies.'
                : 'Pick one.'}
            </span>
          )}
          {part.kind === 'spot' && !ready && (
            <span className="text-small text-ink-muted">Flag every line you think is wrong.</span>
          )}
        </div>
      )}

      {locked && part.kind === 'number' && (
        <div className="space-y-1.5 rounded-control bg-sunken p-3">
          <Verdict good={good}>
            {good ? 'Right' : 'The answer'}: {showFigure(part.answer, part.unit)}
          </Verdict>
          <div className="vault-prose prose-compact">{text.working}</div>
        </div>
      )}
      {locked && part.kind !== 'number' && (
        <Verdict good={good}>{good ? 'All right' : 'Not all right. The reasons are beside each one.'}</Verdict>
      )}
    </section>
  );
}

function Verdict({ good, children }: { good: boolean; children: React.ReactNode }) {
  const Icon = good ? Check : X;
  return (
    <p
      role="status"
      className={cn('flex items-center gap-1.5 text-ui font-medium', good ? 'text-positive' : 'text-danger')}
    >
      <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden />
      <span className="tabular">{children}</span>
    </p>
  );
}

/** A mark beside one answer once it is checked: what it was and whether you had it. */
function Mark({ tone, children }: { tone: 'good' | 'bad' | 'missed' | 'quiet'; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'block text-small font-medium',
        tone === 'good' && 'text-positive',
        tone === 'bad' && 'text-danger',
        tone === 'missed' && 'text-caution',
        tone === 'quiet' && 'text-ink-muted',
      )}
    >
      {children}
    </span>
  );
}

function ChooseView({
  part,
  text,
  picked,
  locked,
  onChange,
}: {
  part: Extract<DrillPart, { kind: 'choose' }>;
  text: DrillText['parts'][number];
  picked: number[];
  locked: boolean;
  onChange: (response: PartResponse) => void;
}) {
  const many = part.options.filter((option) => option.right).length > 1;
  const toggle = (index: number) => {
    if (locked) return;
    const next = many
      ? picked.includes(index)
        ? picked.filter((at) => at !== index)
        : [...picked, index]
      : [index];
    onChange({ kind: 'choose', picked: next });
  };
  return (
    <ul className="space-y-1.5" role={many ? 'group' : 'radiogroup'}>
      {part.options.map((option, index) => {
        const on = picked.includes(index);
        const tone = !locked
          ? null
          : option.right && on
            ? 'good'
            : !option.right && on
              ? 'bad'
              : option.right
                ? 'missed'
                : 'quiet';
        return (
          <li key={index}>
            <button
              type="button"
              role={many ? 'checkbox' : 'radio'}
              aria-checked={on}
              disabled={locked}
              onClick={() => toggle(index)}
              className={cn(
                'press w-full rounded-control border px-3 py-2 text-left transition-colors duration-quick',
                'focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default',
                on ? 'border-accent bg-accent-tint' : 'border-control bg-surface hover:bg-sunken',
                tone === 'good' && 'border-positive bg-positive-tint',
                tone === 'bad' && 'border-danger bg-danger-tint',
                tone === 'missed' && 'border-caution',
              )}
            >
              <span className="flex items-start gap-2.5">
                <span
                  aria-hidden
                  className={cn(
                    'mt-1 size-3.5 shrink-0 border border-border-strong',
                    many ? 'rounded-[3px]' : 'rounded-full',
                    on && 'border-accent bg-accent',
                  )}
                />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="vault-prose prose-compact block text-ink">{text.options?.[index]?.text}</span>
                  {tone && (
                    <span className="block space-y-0.5">
                      <Mark tone={tone}>
                        {tone === 'good'
                          ? 'Right'
                          : tone === 'bad'
                            ? 'Not this one'
                            : tone === 'missed'
                              ? 'You missed this one'
                              : 'Rightly left'}
                      </Mark>
                      <span className="vault-prose prose-compact prose-aside block">{text.options?.[index]?.why}</span>
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function NumberView({
  part,
  typed,
  locked,
  onChange,
  onCheck,
}: {
  part: Extract<DrillPart, { kind: 'number' }>;
  typed: string;
  locked: boolean;
  onChange: (response: PartResponse) => void;
  onCheck?: () => void;
}) {
  return (
    <label className="flex max-w-xs items-center gap-2">
      {part.unit === '$' && <span className="text-ui text-ink-muted">$</span>}
      <Input
        inputMode="decimal"
        autoComplete="off"
        aria-label="Your answer"
        placeholder={part.unit === '%' ? 'e.g. 21' : 'e.g. 12,400'}
        className="tabular"
        value={typed}
        disabled={locked}
        onChange={(event) => onChange({ kind: 'number', typed: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onCheck) {
            event.preventDefault();
            onCheck();
          }
        }}
      />
      {part.unit === '%' && <span className="text-ui text-ink-muted">%</span>}
    </label>
  );
}

function SortView({
  part,
  text,
  placed,
  locked,
  onChange,
}: {
  part: Extract<DrillPart, { kind: 'sort' }>;
  text: DrillText['parts'][number];
  placed: (number | null)[];
  locked: boolean;
  onChange: (response: PartResponse) => void;
}) {
  const place = (item: number, bin: number) => {
    if (locked) return;
    onChange({ kind: 'sort', placed: placed.map((at, index) => (index === item ? bin : at)) });
  };
  return (
    <ul className="divide-y divide-border rounded-control border border-border">
      {part.items.map((item, index) => {
        const got = placed[index];
        const good = locked && got === item.bin;
        return (
          <li key={index} className="space-y-2 px-3 py-2.5">
            <div className="vault-prose prose-compact text-ink">{text.items?.[index]?.text}</div>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Where it goes">
              {part.bins.map((bin, at) => {
                const on = got === at;
                const answer = locked && at === item.bin;
                return (
                  <button
                    key={at}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={locked}
                    onClick={() => place(index, at)}
                    className={cn(
                      'press inline-flex min-h-8 items-center gap-1 rounded-pill border px-2.5 text-small font-medium max-sm:min-h-11',
                      'transition-colors duration-quick focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default',
                      on ? 'border-accent bg-accent-tint text-accent' : 'border-control bg-surface text-ink-muted hover:bg-sunken hover:text-ink',
                      locked && on && !answer && 'border-danger bg-danger-tint text-danger',
                      answer && 'border-positive bg-positive-tint text-positive',
                    )}
                  >
                    {answer && <Check className="size-3" strokeWidth={2} aria-hidden />}
                    {locked && on && !answer && <X className="size-3" strokeWidth={2} aria-hidden />}
                    {bin}
                  </button>
                );
              })}
            </div>
            {locked && (
              <div className="space-y-0.5">
                <Mark tone={good ? 'good' : 'bad'}>{good ? 'Right' : `It goes in ${part.bins[item.bin]}`}</Mark>
                <div className="vault-prose prose-compact prose-aside">{text.items?.[index]?.why}</div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A cell that is a figure: "$12,400", "(1,200)", "21%", "-50". */
const FIGURE = /^[-(]?\$?[\d,]+(\.\d+)?%?\)?$/;

function SpotView({
  part,
  text,
  flagged,
  locked,
  onChange,
}: {
  part: Extract<DrillPart, { kind: 'spot' }>;
  text: DrillText['parts'][number];
  flagged: number[];
  locked: boolean;
  onChange: (response: PartResponse) => void;
}) {
  const flip = (index: number) => {
    if (locked) return;
    onChange({
      kind: 'spot',
      flagged: flagged.includes(index) ? flagged.filter((at) => at !== index) : [...flagged, index],
    });
  };
  // A column of figures reads right-aligned; a column of words, left.
  const figures = part.columns.map((_, at) => part.rows.every((row) => FIGURE.test(row.cells[at] ?? '')));
  return (
    <div className="overflow-x-auto rounded-control border border-border">
      <table className="w-full border-collapse text-ui">
        <thead>
          <tr className="border-b border-border bg-sunken text-left text-small text-ink-muted">
            <th className="w-10 px-2 py-1.5 font-medium">
              <span className="sr-only">Flag</span>
            </th>
            {part.columns.map((column, index) => (
              <th key={index} className={cn('px-2 py-1.5 font-medium', figures[index] && 'text-right')}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {part.rows.map((row, index) => {
            const on = flagged.includes(index);
            const tone = !locked
              ? null
              : row.wrong && on
                ? 'good'
                : row.wrong
                  ? 'missed'
                  : on
                    ? 'bad'
                    : null;
            const why = text.rows?.[index];
            const say = tone !== null;
            const line = (
              <tr
                key={index}
                className={cn(
                  'border-b border-border align-top last:border-b-0',
                  say && 'border-b-0',
                  on && !locked && 'bg-caution-tint',
                  tone === 'good' && 'bg-positive-tint',
                  tone === 'missed' && 'bg-caution-tint',
                  tone === 'bad' && 'bg-danger-tint',
                )}
              >
                <td className="px-2 py-1.5">
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={on ? 'Flagged as wrong' : 'Flag this line as wrong'}
                    disabled={locked}
                    onClick={() => flip(index)}
                    className={cn(
                      'press inline-flex size-7 items-center justify-center rounded-control max-sm:size-11',
                      'focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default',
                      on ? 'text-caution' : 'text-ink-faint hover:bg-sunken hover:text-ink',
                    )}
                  >
                    <Flag className="size-3.5" strokeWidth={1.75} fill={on ? 'currentColor' : 'none'} aria-hidden />
                  </button>
                </td>
                {row.cells.map((cell, at) => (
                  <td
                    key={at}
                    className={cn('px-2 py-1.5 text-ink [overflow-wrap:anywhere]', figures[at] && 'tabular whitespace-nowrap text-right')}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            );
            if (!say) return line;
            return [
              line,
              <tr
                key={`${index}-why`}
                className={cn(
                  'border-b border-border last:border-b-0',
                  tone === 'good' && 'bg-positive-tint',
                  tone === 'missed' && 'bg-caution-tint',
                  tone === 'bad' && 'bg-danger-tint',
                )}
              >
                <td />
                <td colSpan={part.columns.length} className="px-2 pb-2">
                  <Mark tone={tone ?? 'quiet'}>
                    {tone === 'good'
                      ? 'Caught'
                      : tone === 'missed'
                        ? 'Missed: this line is wrong'
                        : 'This line is right'}
                  </Mark>
                  {why && <div className="vault-prose prose-compact prose-aside">{why}</div>}
                </td>
              </tr>,
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}
