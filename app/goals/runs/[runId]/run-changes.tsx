'use client';

import Link from '@/components/ui/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import type { ChangeLine } from '@/lib/goals/run-changes';
import { undoRunChangeAction, type UndoChangeState } from './actions';

/**
 * The changes one run made, one sentence each, with Undo on each of Claude's
 * (plan #1013). A change that has moved on since says why it stays.
 */

const initial: UndoChangeState = {};

export function RunChanges({
  runId,
  lines,
  hrefs = {},
}: {
  runId: string;
  lines: ChangeLine[];
  /** The page of the goal or step each change was made to, by the line's key. */
  hrefs?: Record<string, string>;
}) {
  return (
    <ul className="divide-y divide-border">
      {lines.map((line) => (
        <ChangeRow key={line.key} runId={runId} line={line} href={hrefs[line.key]} />
      ))}
    </ul>
  );
}

function ChangeRow({ runId, line, href }: { runId: string; line: ChangeLine; href?: string }) {
  const [state, undo, pending] = useActionState(undoRunChangeAction, initial);
  const note =
    line.state === 'undone'
      ? 'Undone'
      : line.state === 'kept' || line.state === 'gone'
        ? line.reason
        : line.actor === 'me'
          ? 'By you'
          : line.actor === 'capture'
            ? 'From capture'
            : null;

  return (
    <li className="card-pad-x row-pad flex flex-wrap items-center gap-x-3 gap-y-1">
      <span
        className={
          line.state === 'undone'
            ? 'min-w-0 flex-1 text-ui break-words text-ink-muted line-through'
            : 'min-w-0 flex-1 text-ui break-words text-ink'
        }
      >
        {href ? (
          <Link href={href} className="hover:underline">
            {line.sentence}
          </Link>
        ) : (
          line.sentence
        )}
      </span>
      {(note || line.state === 'undoable') && (
        <div className="ml-auto flex items-center justify-end gap-2">
          {note && <span className="text-small text-ink-muted">{note}</span>}
          {line.state === 'undoable' && (
            <form action={undo} className="-mr-2.5 flex items-center">
              <input type="hidden" name="runId" value={runId} />
              <input type="hidden" name="key" value={line.key} />
              <Button type="submit" size="sm" variant="ghost" pending={pending} pendingLabel="Undoing…">
                Undo
              </Button>
            </form>
          )}
        </div>
      )}
      {state.error && <span className="w-full text-small text-danger">{state.error}</span>}
      {state.message && <span className="w-full text-small text-ink-muted">{state.message}</span>}
    </li>
  );
}
