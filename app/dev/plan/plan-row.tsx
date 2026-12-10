'use client';

import { closedToast } from '@/lib/core/lifecycle';
import { useActionState, useCallback, useMemo, useState } from 'react';
import { CircleUser, Pencil } from 'lucide-react';
import {
  addPlanDependency,
  addPlanItem,
  answerPlanDecision,
  approvePlanItem,
  deletePlanItem,
  removePlanDependency,
  reshapePlanFeature,
  sendPlanFeatureToClaude,
  workPlanOverhaul,
  dismissPlanDecision,
  sendPlanItemToClaude,
  setPlanItemAssignee,
  setPlanItemPriority,
  setPlanItemStatus,
  type PlanActionState,
} from './actions';
import { ActionMenu, type ActionMenuItem } from '@/components/ui/action-menu';
import { useClockNow } from '@/lib/use-clock-now';
import { useOptimisticWrite, writeError } from '@/lib/use-optimistic-write';
import { useToast } from '@/components/ui/toast';
import {
  applyRowChange,
  type RowChange,
  type RowFields,
  type SiblingMove,
} from '@/lib/plan/optimistic';
import { SiblingMoveProvider, useMoveSibling, useSiblingOrder, writeMove } from './sibling-order';
import { Button } from '@/components/ui/button';
import { DashAction } from '@/components/ui/dash-action';
import { DashMark } from '@/components/ui/dash-mark';
import { FieldError, FieldHint } from '@/components/ui/field';
import { chipVariants } from '@/components/ui/chip';
import { Note } from '@/components/ui/note';
import { PLAN_PRIORITIES, PLAN_PRIORITY_LABEL, PLAN_STATUSES, isClosed } from '@/lib/plan/load';
import { checkWaitName } from '@/lib/plan/check-backs';
import {
  assigneeOf,
  assigneeTitle,
  flatten,
  healthOf as planHealthOf,
  moveOf as planMoveOf,
  planLiveness,
  type MoveContext,
  type PlanLiveness,
  type PlanMove,
  type PlanNode,
  type PlanView as View,
} from '@/lib/plan/tree';
import {
  healthOf as healthWordsOf,
  moveFor as moveWordsFor,
  type HealthFacts,
} from '@/lib/plan/health-words';
import { reshapeOrigin, sessionOrigin } from '@/lib/plan/origin';
import { quietSendAsk } from '@/lib/plan/liveness';
import { readableRefs, stepRef, type OutlineIndex } from '@/lib/plan/ref';
import { goingRunRef, isResolvingAnswers, type LastRun, type RunJob } from '@/lib/plan/run-end';
import { type RunRaise } from '@/lib/plan/work';
import { checkLine, type CommitCheck } from '@/lib/plan/checks';
import { countPhrase, type OverhaulProgress } from '@/lib/plan/overhaul-progress';
import {
  AnswerBox,
  QuestionPartLabel,
  TheAnswered,
  TheOptions,
  TheQuestion,
  useAnswerDraft,
} from '@/components/dev/question';
import { CheckMark, LastRunLine, RunWork, RunningFor, Underway, when } from './plan-run-status';
import { type PlanCatalogEntry } from './plan-catalog';
import { cn } from '@/lib/cn';
import { TreeRow, rowInset, useTreeRow } from '@/components/plan-tree/tree-row';
import { RowIconButton } from '@/components/plan-tree/row-icon-button';
import { AssigneeCell } from '@/components/plan-tree/assignee-cell';
import { MoveLabel } from '@/components/ui/move-label';
import { MOVE_TITLE, MOVE_TONE, MOVE_WORD, waitingOnName, type Move } from '@/lib/core/move';
import { useRunGoing } from '@/components/runs/use-run-going';
import { StateLabel } from '@/components/dev/state-label';
import { Tooltip } from '@/components/ui/tooltip';
import {
  ASSIGNEE_LABEL,
  AddStep,
  EditStep,
  SIZE_LABEL,
  STATUS_LABEL,
} from './step-forms';
import { useScopeLabel } from './scope-labels';
import { outlinesOf, type TreeActions } from '@/components/plan-tree/types';
import { LinkedText } from '@/components/ui/linked-text';
import { criticStopNeeds, type CriticStopView } from '@/lib/plan/ui-check-stop';
import { CriticStop } from './critic-stop';
import { SendScreenBack } from './send-back';
import { ScreenChanges } from '@/components/dev/screen-change';
import { featureHref, waitedOnHref } from '@/lib/plan/feature-page';
import { isProjectScope } from '@/lib/plan/projects';
import type { RoutineKey } from '@/lib/feedback/routine-names';
import type { ScreenChangeView } from '@/lib/plan/screen-change';
import type { PlanPicture } from '@/lib/plan/pictures';
import { PlanPictures } from '@/components/dev/plan-pictures';
import { linkVariants } from '@/components/ui/link';

/**
 * One row of the dev plan, drawn through the shared tree row.
 */

/** The plan's own writes, for the shared tree components. */
export const PLAN_TREE_ACTIONS: TreeActions = {
  answer: answerPlanDecision,
  setStatus: setPlanItemStatus,
  dismissQuestion: dismissPlanDecision,
  ask: addPlanItem,
  addDependency: addPlanDependency,
  removeDependency: removePlanDependency,
};

/**
 * What a step waits on, and what waits on it.
 *
 * "Waits on" is the edge you edit; "unblocks" is the same edges read from the
 * other end and is only shown. An inherited wait -- one declared on a step
 * above -- is shown but not removable here, because it is not this step's to
 * remove.
 */
/**
 * The box a decision closes in.
 *
 * One field, because a decision closes on one thing: what you decided, in
 * your words. It goes into `resolution`, where every brief written beneath
 * this feature from now on will carry it, which is what stops a session three
 * nights later asking the same question again.
 *
 * No commit is recorded and none is asked for. A question is not work, and a
 * decision wearing a commit it had nothing to do with would be a lie the plan
 * told about itself. An answer already given is shown above the box rather
 * than loaded into it: changing your mind should read as a new answer, not as
 * an edit that quietly replaces the old one in the record.
 *
 * Where the question was written with lettered options, they sit above the box
 * as chips. Pressing one writes that option into the box rather than recording
 * it: an answer is read by every session that works beneath this feature from
 * now on, so the last word before it is written down stays yours, and "b, but
 * only for the shared lists" is the answer you most often actually want. The
 * box is still the whole form when a question has no options, which is most of
 * them.
 */
function AnswerDecision({
  node,
  action,
  pending,
  autoFocus,
  outlines,
}: {
  node: PlanNode;
  action: (formData: FormData) => void;
  pending: boolean;
  autoFocus: boolean;
  /** Every step's outline, so a stored `#1084` reads as the row does. */
  outlines: OutlineIndex;
}) {
  const { answer, setAnswer, choose } = useAnswerDraft();

  return (
    /* A well, not a frame: this sits inside the open step, which is already a
       box, and the caution hairline round it was a second claim on a grouping
       the ground had already made. The tint stays -- it is the thing saying a
       question is waiting on you. Law 11. */
    <Note tone="caution" glyph={false} role={undefined}>
      <div className="space-y-2.5">
        {/* The question and its options, before the box that closes them. The
            box used to come first with the options as a row of chips above it,
            which put the form in front of the thing the form is about. */}
        <TheQuestion outline={node.outline} title={node.title} />
        <TheOptions
          detail={node.detail === null ? null : readableRefs(node.detail, outlines)}
          onChoose={choose}
          itemId={node.id}
        />

        {node.resolution && <TheAnswered resolution={readableRefs(node.resolution, outlines)} />}
        <AnswerBox
          id={node.id}
          detail={node.detail}
          resolution={node.resolution}
          action={action}
          pending={pending}
          answer={answer}
          onAnswer={setAnswer}
          autoFocus={autoFocus}
          hint
        />
      </div>
    </Note>
  );
}

/**
 * A setup job, and the one press that closes it.
 *
 * Shaped like the answer box above and not like the status dropdown, because
 * it is the same kind of row: something only the person can clear, closed by
 * their word rather than by a commit. The dropdown is where you say where a
 * piece of work has got to; this is not a piece of work that got anywhere, it
 * is an errand, and pressing Done on it through a menu made it look like one
 * more status to keep up to date.
 *
 * The title is the one-line summary and the detail is what to actually go and
 * do -- #599 asked for both, so the detail is drawn here, labelled, rather
 * than left as the unlabelled paragraph every other step's detail is. The
 * paragraph is suppressed while this is showing so it is not said twice.
 *
 * Closing writes `done` through `setPlanItemStatus`, which records no commit,
 * the same as answering a decision: `commit_sha` stays null, because nothing
 * was built.
 */
function SetupJob({
  node,
  action,
  pending,
  error,
  outlines,
}: {
  node: PlanNode;
  action: (formData: FormData) => void;
  pending: boolean;
  error?: string;
  outlines: OutlineIndex;
}) {
  return (
    <Note tone="caution" glyph={false} role={undefined}>
      <div className="space-y-2.5">
        <div className="space-y-0.5">
          <QuestionPartLabel>What to set up</QuestionPartLabel>
          <p className="whitespace-pre-wrap text-ui text-ink">
            <LinkedText
              text={readableRefs(node.detail?.trim() || node.title, outlines)}
              refs="all"
            />
          </p>
        </div>
        <form action={action} className="space-y-2">
          <input type="hidden" name="id" value={node.id} />
          <input type="hidden" name="status" value="done" />
          <FieldHint>This closes the step. Nothing is committed against it.</FieldHint>
          <Button type="submit" size="sm" pending={pending} pendingLabel="Saving…">
            I have set this up
          </Button>
          <FieldError>{error}</FieldError>
        </form>
      </div>
    </Note>
  );
}

/**
 * The routine Send and Build all hand a row to (plan #2459.5): a project's
 * own routine for a row filed under a project, the plan routine otherwise
 * (`builderFor` in lib/plan/handover.ts).
 */
function sendsTo(node: PlanNode): RoutineKey {
  return isProjectScope(node.module) ? 'project' : 'plan';
}

/**
 * What pressing Send actually sends, said before it is pressed.
 *
 * The brief carries the step's whole subtree under "## Steps", so Send on a
 * feature sends the feature and everything beneath it. The button read
 * "Send to Claude" whichever row it sat on, so pressing it on #197 looked like
 * sending one step and sent ten. The action already says so afterwards; this
 * is the same count, in the label, before you commit to it.
 *
 * Everything beneath at any depth, closed rows included, because that is what
 * the brief prints -- deliberately not the batch button's count, which is the
 * open steps it would work through.
 */
function sendLabel(node: PlanNode): string {
  const beneath = flatten([node]).length - 1;
  return beneath === 0
    ? `Build ${stepRef(node)}`
    : `Build ${stepRef(node)} and ${beneath} ${beneath === 1 ? 'step' : 'steps'} beneath`;
}

/** What a size means, for its Tooltip. */
const SIZE_TIP: Record<NonNullable<PlanNode['size']>, string> = {
  s: 'Small: a short sitting of work.',
  m: 'Medium: about one sitting of work.',
  l: 'Large: more than one sitting, so it is split into steps before it is built.',
};

/** What pressing Send does, for its Tooltip. */
function sendTip(node: PlanNode): string {
  return `${sendLabel(node)}: Dash starts now, without waiting for the runner.`;
}

/**
 * Start the routine on it now.
 *
 * The button is offered whether or not the deployment can start a routine,
 * because the action says exactly what is missing when it cannot, and a
 * button that is simply absent leaves nobody knowing what to set.
 */
function SendToClaude({
  node,
  canSend,
  action,
  pending,
  batchAction,
  batchPending,
  reshapeAction,
  reshapePending,
  overhaulAction,
  overhaulPending,
  running,
  run,
  quiet,
  quietAsk,
  onAskQuiet,
  resolving,
}: {
  node: PlanNode;
  canSend: boolean;
  action: (formData: FormData) => void;
  pending: boolean;
  /** The whole subtree in one press. Only worth offering where there is one. */
  batchAction: (formData: FormData) => void;
  batchPending: boolean;
  /** The other direction: re-read the feature against what has been settled. */
  reshapeAction: (formData: FormData) => void;
  reshapePending: boolean;
  /** An overhaul's own press: start the overhaul routine on it (plan #1514). */
  overhaulAction: (formData: FormData) => void;
  overhaulPending: boolean;
  /** A run against this row is going now, so the overhaul press waits. */
  running: boolean;
  /** The row's last run, so the press that started it shows Dash on it while it goes. */
  run?: LastRun;
  /** Nothing has been said about the last run yet, so the missing-key note is
      worth the room. */
  quiet: boolean;
  /**
   * The run behind this step has gone quiet, so Send asks before it hands the
   * step over. Null when there is nothing to ask, which is most rows.
   */
  quietAsk: string | null;
  /** Put that question on the row. The row owns it, not this button. */
  onAskQuiet: () => void;
  /**
   * A re-shape is re-reading this feature right now.
   *
   * Everything that hands work over is shut while it is: the run is rewriting
   * the steps a press would send, so a session sent now would build against a
   * plan that is about to change under it, and a second re-shape would be the
   * duplicate-question collision all over again. The button is disabled rather
   * than removed -- a control that vanishes teaches nobody why.
   */
  resolving: boolean;
}) {
  // Every open step beneath, the feature itself aside: what the batch would
  // take on, and the only reason to offer it.
  const beneath = flatten([node]).filter(
    (step) => step.id !== node.id && !isClosed(step.status) && step.status !== 'proposed',
  ).length;

  const overhaul = node.track === 'overhaul' && node.status !== 'proposed';
  // The press whose run is going keeps Dash's mark working until it ends
  // (plan #1964.2.1). A quiet run is left out: Send asks about it instead.
  const runOf = (job: RunJob) => goingRunRef(run, job, quietAsk !== null);

  const held = resolving
    ? 'Dash is re-reading this feature against the answers you just gave. This comes back when it is done.'
    : undefined;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {overhaul ? null : quietAsk ? (
        // Nothing is submitted from here while the run is quiet. The press
        // raises the question on the row, and answering it is what sends --
        // one question in one place, however Send was reached.
        <DashAction
          routine={sendsTo(node)}
          type="button"
          size="sm"
          variant="secondary"
          disabled={resolving}
          title={held ?? quietAsk}
          onClick={onAskQuiet}
        >
          {sendLabel(node)}
        </DashAction>
      ) : (
        <form action={action}>
          <input type="hidden" name="id" value={node.id} />
          <DashAction
            routine={sendsTo(node)}
            type="submit"
            size="sm"
            variant="secondary"
            pending={pending}
            disabled={resolving}
            title={held}
            run={runOf('step')}
          >
            {pending ? 'Sending…' : sendLabel(node)}
          </DashAction>
        </form>
      )}
      {/* An overhaul is worked by its own routine in its own order, so it
          gets that press in place of Send and the batch, which would hand
          its steps to the plan routine one after another. */}
      {overhaul && (
        <form action={overhaulAction}>
          <input type="hidden" name="id" value={node.id} />
          <DashAction
            routine="overhaul"
            type="submit"
            size="sm"
            variant="secondary"
            pending={overhaulPending}
            disabled={resolving || running}
            run={runOf('overhaul')}
            title={
              held ??
              (running
                ? 'A run is working this now. This comes back when it is done.'
                : 'Start the overhaul routine on this overhaul. It works its steps in order and stops at the first thing that needs you.')
            }
          >
            {overhaulPending ? 'Starting…' : 'Work this overhaul'}
          </DashAction>
        </form>
      )}
      {beneath > 0 && !overhaul && (
        <form action={batchAction}>
          <input type="hidden" name="id" value={node.id} />
          <DashAction
            routine={sendsTo(node)}
            type="submit"
            size="sm"
            variant="ghost"
            pending={batchPending}
            disabled={resolving}
            run={runOf('feature')}
            title={held ?? 'Start one session on every open step beneath this one, worked in order'}
          >
            {batchPending ? 'Sending…' : `Build all ${beneath}`}
          </DashAction>
        </form>
      )}
      {/* The return trip, and the only button here that starts no build: it
          asks for the feature to be re-read against what has been
          settled beneath it, and everything that comes back is a proposal
          waiting on the same approve as anything else. Offered wherever there
          is something beneath to re-read. */}
      {node.children.length > 0 && node.status !== 'proposed' && (
        <form action={reshapeAction}>
          <input type="hidden" name="id" value={node.id} />
          <DashAction
            routine="plan"
            type="submit"
            size="sm"
            variant="ghost"
            pending={reshapePending}
            disabled={resolving}
            run={runOf('reshape')}
            title={
              held ??
              'Re-read this feature against the questions answered beneath it. Steps it adds under an approved feature are ready to build, marked as added by Dash.'
            }
          >
            {reshapePending ? 'Re-shaping…' : 'Re-shape'}
          </DashAction>
        </form>
      )}
      {/* Said in the row as well as on the tooltip: three buttons that have
          gone quiet at once is the kind of thing a person reads as broken
          unless something tells them otherwise. Law 2. */}
      {resolving && (
        <span className="text-small text-ink-muted">
          Re-reading this against your answers. The buttons come back when it is done.
        </span>
      )}
      {!canSend && quiet && !resolving && !overhaul && (
        <span className="text-small text-ink-muted">
          Needs the plan routine&apos;s token on the deployment.
        </span>
      )}
    </div>
  );
}

/**
 * What a row waits on. A row with nothing of its own to wait on reports the
 * waits of the open rows beneath it that are waiting, so a feature whose only
 * open step waits for a check-back draws the same clock that step does.
 */
function waitsOf(node: PlanNode, liveness: PlanLiveness | undefined) {
  if (node.waitingOn.length > 0 || node.waitsUntil.length > 0 || node.children.length === 0) {
    return { waitingOn: node.waitingOn, waitsUntil: node.waitsUntil };
  }
  const waiting = flatten(node.children).filter(
    (child) => !isClosed(child.status) && planHealthOf(child, liveness) === 'waiting',
  );
  const beneath = new Set(flatten(node.children).map((child) => child.id));
  const waitingOn = new Map<string, PlanNode['waitingOn'][number]>();
  const waitsUntil = new Map<string, PlanNode['waitsUntil'][number]>();
  for (const child of waiting) {
    // A step waiting on another step under the same row is not something the
    // row waits on: that wait clears inside it.
    for (const ref of child.waitingOn) if (!beneath.has(ref.id)) waitingOn.set(ref.id, ref);
    for (const check of child.waitsUntil) waitsUntil.set(check.id, check);
  }
  return {
    waitingOn: [...waitingOn.values()],
    waitsUntil: [...waitsUntil.values()].sort((x, y) => x.dueAt.localeCompare(y.dueAt)),
  };
}

/** The facts a health tooltip needs, read off a plan row. */
function healthFactsOf(
  node: PlanNode,
  outlines: OutlineIndex,
  liveness: PlanLiveness | undefined,
): HealthFacts {
  const readable = (text: string | null) => (text === null ? null : readableRefs(text, outlines));
  const waits = waitsOf(node, liveness);
  return {
    closed: isClosed(node.status),
    openBeneath: flatten(node.children).filter((child) => !isClosed(child.status)),
    resolution: readable(node.resolution),
    blockAsk: readable(node.blockAsk),
    comment: readable(node.comment),
    waitingOn: waits.waitingOn,
    waitsUntil: waits.waitsUntil,
  };
}

function healthOf(node: PlanNode, liveness: PlanLiveness | undefined, outlines: OutlineIndex) {
  return healthWordsOf(planHealthOf(node, liveness), healthFactsOf(node, outlines, liveness));
}

function moveFor(node: PlanNode, context?: MoveContext) {
  // A step held up by exactly one other says which, by its outline: "Waiting
  // on #1450.3". More than one, and the tooltip and the Needs line name them.
  // Waiting only on a check-back, it names the day: "Waiting on 26 Oct".
  const waitingOn =
    node.waitingOn.length === 1
      ? stepRef(node.waitingOn[0])
      : node.waitingOn.length === 0 && node.waitsUntil.length > 0
        ? checkWaitName(node.waitsUntil)
        : undefined;
  return moveWordsFor(planMoveOf(node, context), ownMoveWord(node, context), waitingOn);
}

/**
 * What a waiting row needs before it can move, for the Needs line under its
 * title (plan #2069.1): the step it waits on by outline, or the day of the
 * check it waits for. Only on a row whose own state is the wait, the way the
 * move column used to name it.
 */
function waitNeed(node: PlanNode, context?: MoveContext): string | null {
  if (ownMoveWord(node, context) !== 'waiting') return null;
  if (node.waitingOn.length > 0) {
    const names = node.waitingOn.map((ref) => stepRef(ref));
    const list =
      names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    return `${list} to close first`;
  }
  if (node.waitsUntil.length > 0) return `the check on ${checkWaitName(node.waitsUntil)}`;
  return null;
}

/** The steps at or beneath this row that a session is working now, by outline. */
function workedNow(node: PlanNode, context?: MoveContext): string[] {
  return flatten([node])
    .filter((row) => !isClosed(row.status) && (context?.working?.has(row.id) ?? false))
    .map((row) => stepRef(row));
}

/** What this row alone would say, to tell a rollup from a row's own state. */
function ownMoveWord(node: PlanNode, context?: MoveContext): PlanMove {
  return planMoveOf({ ...node, children: [] }, context);
}

/**
 * Which rows a re-shape is running against right now.
 *
 * Built from the runs the page already loaded rather than from a second read:
 * `loadLastRuns` carries the job, and a re-shape still going is the whole of
 * the question. Recomputed as the clock ticks, so the state clears on its own
 * when the run ages out rather than on the next navigation.
 */
/**
 * The row's menu, with Drop put first on a step a session added.
 *
 * Approval stops at the feature (#1095), so a session can write a step under
 * one you approved and it goes in ready to build without asking you. The
 * least that owes you is a way to take it out again from the row: one press,
 * no step to open, no reason to type. It is the same write the status menu's
 * Dropped makes, and the step can be put back from there. Only while the step
 * is open; a closed one has had its answer.
 */
export function withSessionDrop(
  node: Pick<PlanNode, 'id' | 'status' | 'comment'>,
  menu: ActionMenuItem[],
  drop: () => void,
): ActionMenuItem[] {
  if (isClosed(node.status) || !sessionOrigin(node.comment)) return menu;
  return [
    { id: 'drop-session-step', label: 'Drop', lifecycle: 'dropped', onSelect: drop },
    ...menu,
  ];
}

function useResolving(
  lastRuns: Readonly<Record<string, LastRun>>,
  liveness: PlanLiveness,
  now: number,
): MoveContext {
  return useMemo(
    () => ({
      resolving: new Set(
        Object.entries(lastRuns)
          .filter(([, run]) => isResolvingAnswers(run, now))
          .map(([id]) => id),
      ),
      // The claims a session is working now, which say "Dash is on it" (plan
      // #1455). Read from the same liveness the health column uses.
      working: new Set(
        Object.entries(liveness)
          .filter(([, claim]) => claim === 'working' || claim === 'claimed')
          .map(([id]) => id),
      ),
    }),
    [lastRuns, liveness, now],
  );
}

/** One row control's write, as the form data its action reads. */
async function writeRowChange(id: string, change: RowChange) {
  const formData = new FormData();
  formData.set('id', id);
  switch (change.kind) {
    case 'status':
      formData.set('status', change.status);
      return setPlanItemStatus({}, formData);
    case 'priority':
      formData.set('priority', String(change.priority));
      return setPlanItemPriority({}, formData);
    case 'assignee':
      formData.set('assignee', change.assignee ?? '');
      return setPlanItemAssignee({}, formData);
  }
}

/**
 * One step: what it is, where it stands, and what is beneath it.
 *
 * Closed, it is a line across the columns -- the number and title with the
 * first line of what it involves dimmed beneath, then its health, its
 * priority and size, who holds it, and the state of the steps under it. The
 * full detail, the acceptance criteria, the note and the dependencies are
 * behind the fold because a plan is read as a list far more often than any
 * one step of it is read in full. Its sub-steps follow it as rows of their
 * own, one level further in, folded with the chevron; the fold starts closed
 * on a step that is finished, because what is done is consulted, not read.
 *
 * Worked out here as parts rather than drawn, so the feature's own page
 * (feature-page.tsx, plan #1664) offers every press the row does from the
 * same menus and the same action states, and the two cannot drift.
 */
export function usePlanRow({
  node: served,
  trail,
  catalog,
  canSend,
  lastRuns,
  runRaises = [],
  liveness: serverLiveness = {},
  commitChecks,
  overhaulProgress = {},
  criticStops = {},
  screenChanges = {},
  pictures = {},
  view,
  searching,
  unfolded,
  opened = false,
  asStep = false,
  moveAfter = false,
}: {
  node: PlanNode;
  /** One entry per level above: whether that level's line carries on below this row. */
  trail: readonly boolean[];
  catalog: readonly PlanCatalogEntry[];
  canSend: boolean;
  /** The newest run against each step, by step id. Most steps have none. */
  lastRuns: Readonly<Record<string, LastRun>>;
  /**
   * What sessions have raised, for the opened step's account of its run.
   *
   * Every raise that names a step, not this step's: which run filed which is
   * `runWork`, off the source and the time. Defaulted, because a render with
   * none simply says nothing was raised.
   */
  runRaises?: readonly RunRaise[];
  /**
   * The same reading worked out on the server, at the clock it rendered with.
   *
   * Used until the browser's clock mounts. Without it the first paint would
   * read every claim as fresh -- `runNow` is 0 before mount -- while the
   * counts beside the module heading, worked out server-side from a real
   * clock, already said one of them had stopped. One answer on the first
   * paint, and the row takes over from the ticking clock after it.
   */
  liveness?: PlanLiveness;
  /** What CI said about each commit a step shipped in, by the commit's sha. */
  commitChecks: Readonly<Record<string, CommitCheck>>;
  /** Each overhaul's rule counts, by its plan item id. Absent: none to show. */
  overhaulProgress?: Readonly<Record<string, OverhaulProgress>>;
  /** What the design critic last asked of each step it stopped, by step id (plan #1610). */
  criticStops?: Readonly<Record<string, CriticStopView>>;
  /** Each step's changed screens with their pictures, by step number (plan #1541). */
  screenChanges?: Readonly<Record<number, readonly ScreenChangeView[]>>;
  /** The drawn options on each row, by plan item id (migration 0189). */
  pictures?: Readonly<Record<string, readonly PlanPicture[]>>;
  /** Which view is on. Only Dismissed shows what has been put aside. */
  view: View;
  /** Whether a search is narrowing the page. Unfolds closed rows that hold a hit. */
  searching: boolean;
  /**
   * Start with the sub-steps showing.
   *
   * A seam for the render tests, and said plainly rather than dressed up as a
   * feature: the page folds every feature by default, a folded row renders no
   * children at all, and `renderToStaticMarkup` cannot press the arrow. The
   * tests that pin how a nested row is laid out would otherwise have nothing
   * to look at. Nothing in the app passes it.
   */
  unfolded: boolean;
  /**
   * Start with every row's own panel open.
   *
   * The second seam for the render tests, and separate from `unfolded` because
   * they open different things: that one shows a row's sub-steps, this one
   * shows what is behind the row's own fold. The tests about the panel -- what
   * a step's run has done among them -- would otherwise be asserting against a
   * closed drawer, and `renderToStaticMarkup` cannot press the title. Nothing
   * in the app passes it.
   */
  opened?: boolean;
  /**
   * The rows at the top of this list are steps, not features: the feature
   * page's Steps tab lists a feature's steps with no feature row above them,
   * so what goes under them is a substep and their titles fold rather than
   * link (plan #1664).
   */
  asStep?: boolean;
  /**
   * Say a waiting move as "After #935" rather than "Waiting on #935". The
   * feature page sets it: its Health column already says "Waiting", and a
   * second "Waiting" beside it in the move column named a different fact.
   */
  moveAfter?: boolean;
  /**
   * A small line under the title saying where the row sits, for a list that
   * does not draw the tree: the Steps tab's status groups name a substep's
   * step this way (plan #1665), and a step listed beneath the one it waits on
   * names it. Read by `PlanRow`, not here.
   */
  source?: string;
}) {
  const scopeLabel = useScopeLabel();
  // Ticks, so a re-shape that ages out stops holding this row's buttons shut
  // without the page being navigated. 0 before mount, which is what keeps the
  // server render and the first client one agreeing.
  const runNow = useClockNow();
  // Status, priority and assignee change on the row when pressed and come back
  // if the write is refused (plan #1850). `served` is what the server sent;
  // `node` is that with the change in flight laid over it, and is what the rest
  // of the row reads.
  const serverFields = useMemo<RowFields>(
    () => ({ status: served.status, priority: served.priority, assignee: served.assignee }),
    [served.status, served.priority, served.assignee],
  );
  const toast = useToast();
  const { shown: fields, run: changeRow } = useOptimisticWrite<RowFields, RowChange>({
    value: serverFields,
    apply: applyRowChange,
    write: (change) => writeRowChange(served.id, change),
    // Done or Dropped from the row says so with the way back (plan #1957.3).
    onDone: (change) => {
      if (change.kind !== 'status' || !isClosed(change.status) || isClosed(served.status)) return;
      const back = served.status;
      toast({
        text: closedToast(change.status === 'done' ? 'done' : 'dropped', served.title),
        undo: async () => {
          const result = await writeRowChange(served.id, { kind: 'status', status: back });
          const error = writeError(result);
          if (error) throw new Error(error);
        },
      });
    },
  });
  // The steps beneath draw in the order their list holds, so a press of Move up
  // on one of them swaps it here before the server has answered.
  const children = useSiblingOrder(served.children);
  // A row outside a list that holds its order (the feature page's tabs) still
  // moves, through a write of its own that waits for the server.
  const moveSibling = useMoveSibling();
  const { run: moveAlone } = useOptimisticWrite<number, SiblingMove>({
    value: 0,
    apply: (current) => current,
    write: writeMove,
  });
  const moveSelf = useCallback(
    (direction: 'up' | 'down') => (moveSibling ?? moveAlone)({ id: served.id, direction }),
    [moveSibling, moveAlone, served.id],
  );
  const node = useMemo(
    () => ({ ...served, ...fields, children: children.ordered as PlanNode[] }),
    [served, fields, children.ordered],
  );
  const row = useTreeRow(node, {
    searching,
    unfolded,
    opened,
    showDismissed: view === 'dismissed',
  });
  const { setOpen, setEditing, setAnswering, hasChildren } = row;
  // Send has been pressed on a step whose run went quiet, and the question is
  // on the page waiting to be answered. Held by the row rather than by a
  // button because there are three ways to press Send here -- the quick icon,
  // the button on the opened row and the row menu -- and one question in one
  // place is better than the same question drawn three times.
  const [confirmingSend, setConfirmingSend] = useState(false);

  // Held by the row rather than by the button, because the same action is one
  // of the quick icons and what happened is said once, in one place.
  const [sendState, sendAction, sendPending] = useActionState(
    sendPlanItemToClaude,
    {} as PlanActionState,
  );
  // The same press for the whole subtree: one press, every step beneath.
  const [batchState, batchAction, batchPending] = useActionState(
    sendPlanFeatureToClaude,
    {} as PlanActionState,
  );
  const [answerState, answerAction, answerPending] = useActionState(
    answerPlanDecision,
    {} as PlanActionState,
  );
  // The one press that closes a setup job. Held by the row for the same reason
  // the hand-over is: the status dropdown drives the same action, and what
  // came back should be said once rather than under each control.
  const [setupState, setupAction, setupPending] = useActionState(
    setPlanItemStatus,
    {} as PlanActionState,
  );
  // The other direction: re-read this feature against what has been answered
  // beneath it, and propose what has changed.
  const [reshapeState, reshapeAction, reshapePending] = useActionState(
    reshapePlanFeature,
    {} as PlanActionState,
  );
  // An overhaul's own press: the overhaul routine, not the plan routine.
  const [overhaulState, overhaulAction, overhaulPending] = useActionState(
    workPlanOverhaul,
    {} as PlanActionState,
  );

  // A step the design critic stopped draws its fixes and shots in a panel of
  // its own, so the Needs line says only what that panel does not (plan #1610).
  const criticStop = node.status === 'blocked' ? criticStops[node.id] : undefined;
  const descendants = flatten([node]).length - 1;
  const closed = isClosed(node.status);
  // A row at the top of its module is a feature, so what goes under it is a
  // step; anything deeper is a substep (PLAN-SPEC, "Levels").
  const childLevel = trail.length === 0 && !asStep ? 'step' : 'substep';
  const addChildLabel = childLevel === 'step' ? 'Add a step' : 'Add a substep';
  const isDecision = node.kind === 'decision';
  // A setup job still open. Closed, it is an ordinary finished row.
  const setupOpen = node.kind === 'setup' && !closed;
  // What the runs say about the claims on this row and everything under it.
  //
  // Recomputed as the clock ticks, so a session that goes quiet while you are
  // looking at the page says so without a navigation -- the same reason
  // `useResolving` is built this way. Only this row's subtree, because that is
  // all this row can report on: the module's counts are worked out server-side
  // in `buildPlanTree`, from the same function.
  const liveness = useMemo(
    () => (runNow === 0 ? serverLiveness : planLiveness(flatten([node]), lastRuns, runNow)),
    [node, lastRuns, runNow, serverLiveness],
  );
  // What a "#494" written in a comment on this page is called. The catalog is
  // already every step's number and title, so no page needs to hand it over.
  const refTitles = useMemo(
    () =>
      Object.fromEntries(
        catalog.map((entry) => [entry.number, { title: entry.title, outline: entry.outline }]),
      ),
    [catalog],
  );
  // The same outlines by number, for stored text that names a step `#1084`.
  const outlines = useMemo(() => outlinesOf(refTitles), [refTitles]);
  const ownHealth = healthOf(node, liveness, outlines);
  const claim = liveness[node.id];
  // The run behind this row, where there is one to account for. Typed as
  // possibly missing because most rows have no run at all -- the index
  // signature says otherwise and would let a row with none through.
  const run: LastRun | undefined = lastRuns[node.id];
  // A step being worked is what the account of a run is for. A run still
  // reading `started` is included as well, because a feature batch is fired at
  // a feature the batch itself never claims, and that row is where somebody
  // looks for what the batch has done.
  const accountForRun =
    run !== undefined && (node.status === 'in_progress' || run.status === 'started');
  // The question Send has to put first, or null when it has nothing to ask.
  //
  // A quiet run may still be working -- the twenty-minute mark reads wrong on
  // a session that is reading files or waiting on a build -- so #574 settled
  // that the press is taken with the evidence in front of you. Null before
  // mount, since `runNow` is 0 there and no claim reads quiet at that instant,
  // which is what keeps the server render and the first client one agreeing.
  const quietAsk = claim === 'quiet' && run ? quietSendAsk(node, run, runNow) : null;
  // The hover Send keeps Dash's mark working while the run it started goes,
  // as the Send in the opened row does (plan #1964.2.1).
  const sendGoing = useRunGoing(goingRunRef(run, 'step', quietAsk !== null));
  const resolving = useResolving(lastRuns, liveness, runNow);
  // An overhaul's run claims nothing on the row itself, so its move would go
  // on reading as before while the routine works it. Said in the Status
  // column instead, the way a claimed step says it (plan #1514).
  const overhaulRunning = node.track === 'overhaul' && run?.status === 'started';
  const move = overhaulRunning
    ? {
        move: { state: 'dash_working' } as const,
        title: 'The overhaul routine is working this now.',
      }
    : moveFor(node, resolving);
  // Who the row is on (plan #2069.1). An overhaul's routine is a session
  // working the row, so its mark moves too.
  const assigneeFacts = assigneeOf(node, resolving);
  const assignee = overhaulRunning ? { ...assigneeFacts, working: true } : assigneeFacts;
  // "Working now" is said in the Status tooltip, by the steps it is true of,
  // where the row's own word does not already say a session is on it.
  const working = workedNow(node, resolving);
  const health =
    working.length > 0 && ownHealth.name !== 'working'
      ? {
          ...ownHealth,
          title: `${ownHealth.title ?? ''} Dash is working on ${working.join(', ')} now.`.trim(),
        }
      : ownHealth;
  // Whether this row itself is the one being re-read. The rollup above would
  // also be true of a feature whose child is being re-shaped, and it is the
  // child's buttons that should be shut, not this one's.
  const beingResolved = resolving.resolving?.has(node.id) ?? false;

  // The answer that produced this row, on the steps a re-shape wrote and on
  // nothing else.
  const origin = reshapeOrigin(node.comment, outlines);
  // And the session that wrote it ready to build, while it is still open. Once
  // the step is closed the question it raises -- keep this or not -- has been
  // answered one way or the other, and the stamp stays in the comment as
  // history.
  const addedBy = closed ? null : sessionOrigin(node.comment);

  // A proposal's first choice is to approve it, with the proposed steps
  // beneath it; the plain statuses follow, and "proposed" is not offered on a
  // step that has already been decided on -- that is a door that only opens
  // one way.
  const proposedBeneath = flatten([node]).filter((step) => step.status === 'proposed').length;
  const statusMenu: ActionMenuItem[] = [
    ...(node.status === 'proposed'
      ? [
          {
            id: 'approve',
            label: proposedBeneath > 1 ? `Approve, with ${proposedBeneath - 1} beneath` : 'Approve',
            formAction: (formData: FormData) => approvePlanItem({}, formData),
            formFields: { id: node.id },
          },
        ]
      : []),
    // A decision's first move is to answer it, in the place a build step's
    // first move is to mark it done -- and "Done" is not offered on one at
    // all, because a question closed with no answer is the thing decisions
    // exist to stop. It opens the box rather than doing it, since what closes
    // a decision is words.
    ...(isDecision
      ? [
          {
            id: 'answer',
            label: node.resolution ? 'Change the answer' : 'Answer',
            onSelect: () => {
              setOpen(true);
              setAnswering(true);
            },
          },
        ]
      : []),
    ...PLAN_STATUSES.filter(
      (status) => status !== 'proposed' && !(isDecision && status === 'done'),
    ).map((status) => ({
      id: status,
      label: STATUS_LABEL[status],
      disabled: status === node.status,
      onSelect: () => changeRow({ kind: 'status', status }),
    })),
  ];

  const priorityMenu: ActionMenuItem[] = PLAN_PRIORITIES.map((priority) => ({
    id: `priority-${priority}`,
    label: PLAN_PRIORITY_LABEL[priority],
    disabled: priority === node.priority,
    onSelect: () => changeRow({ kind: 'priority', priority }),
  }));

  // The open steps beneath this one, which the press covers as well. Said in
  // the label rather than found out afterwards.
  const openBeneath = flatten([node]).filter(
    (step) => step.id !== node.id && !isClosed(step.status),
  ).length;
  const beneath = openBeneath > 0 ? `, with ${openBeneath} beneath` : '';
  // The row's assignee press is what you keep a step back with. The runner
  // takes anything approved that is not yours, so marking a step Mine holds it
  // until you press again; clearing the column gives it back. Until #670 that
  // press was Hand to Dash, from when the runner could only see a step somebody
  // had handed it, and setting a step to Me meant opening Edit.
  const mine = node.assignee === 'me';
  const assignLabel = mine ? `Not mine${beneath}` : `Mine${beneath}`;
  const assignValue = mine ? '' : 'me';

  const menu: ActionMenuItem[] = withSessionDrop(
    node,
    [
      {
        // First, because keeping a step back is the move this page exists to make
        // and it should not need the step opened first.
        id: 'assign',
        label: assignLabel,
        onSelect: () => changeRow({ kind: 'assignee', assignee: assignValue || null }),
      },
      // The quick icons are only there from sm up and only under a pointer, so
      // the menu carries the same two actions for a phone and for a keyboard.
      // An overhaul is sent by its own press below, never to the plan routine.
      ...(closed || node.track === 'overhaul'
        ? []
        : [
            {
              id: 'send',
              label: sendLabel(node),
              // Shut for the same reason the button beside it is: the menu is
              // the phone's copy of that button, not a way round it.
              disabled: beingResolved,
              // A quiet run is asked about here with the menu's own confirm,
              // which arms on the first press and does it on the second -- the
              // same shape the question on the row takes, so the two doors ask
              // the same thing. The flag rides on the item, because the menu
              // sends the fields it is given and the guard refuses the press
              // without it anyway.
              ...(quietAsk ? { confirm: quietAsk } : {}),
              formAction: (formData: FormData) => sendPlanItemToClaude({}, formData),
              formFields: quietAsk ? { id: node.id, confirm: 'quiet' } : { id: node.id },
            },
          ]),
      // The return trip, beside the two hand-overs. Only on a feature: a leaf
      // step has nothing beneath it to re-read, and the action says so if it is
      // reached anyway.
      ...(hasChildren && !closed && node.status !== 'proposed'
        ? [
            {
              id: 'reshape',
              label: 'Re-shape against what is decided',
              formAction: (formData: FormData) => reshapePlanFeature({}, formData),
              formFields: { id: node.id },
            },
          ]
        : []),
      // The overhaul press, for a phone and a keyboard as the others are.
      ...(node.track === 'overhaul' && !closed && node.status !== 'proposed'
        ? [
            {
              id: 'overhaul',
              label: 'Work this overhaul',
              disabled: beingResolved || run?.status === 'started',
              formAction: (formData: FormData) => workPlanOverhaul({}, formData),
              formFields: { id: node.id },
            },
          ]
        : []),
      { id: 'add-child', label: addChildLabel, onSelect: row.addChild },
      { id: 'edit', label: 'Edit', onSelect: () => setEditing(true) },
      {
        id: 'up',
        label: 'Move up',
        onSelect: () => moveSelf('up'),
      },
      {
        id: 'down',
        label: 'Move down',
        onSelect: () => moveSelf('down'),
      },
      {
        id: 'delete',
        label: 'Delete',
        destructive: true,
        confirm:
          descendants > 0
            ? `Delete ${stepRef(node)} and the ${descendants} step${descendants === 1 ? '' : 's'} beneath it? This cannot be undone.`
            : `Delete ${stepRef(node)}? This cannot be undone.`,
        formAction: (formData: FormData) => deletePlanItem({}, formData),
        formFields: { id: node.id },
      },
    ],
    () => changeRow({ kind: 'status', status: 'dropped' }),
  );

  const actionError =
    sendState.error ??
    batchState.error ??
    reshapeState.error ??
    overhaulState.error ??
    answerState.error;
  const actionMessage =
    sendState.message ??
    batchState.message ??
    reshapeState.message ??
    overhaulState.message ??
    answerState.message;
  /* The question a quiet run puts in front of Send, wherever the press
              came from. It sits where the result of that press will sit, so the
              answer and what came back of it read as one exchange in one place.
              Gone once something has come back, since the question has been
              answered by then and the answer is what there is to read. */
  const confirmNotice =
    confirmingSend && quietAsk && !sendState.error && !sendState.message ? (
      <>
        <p className="text-ink-muted">{quietAsk}</p>
        <div className="mt-1 flex items-center gap-2">
          {/* Cancel first and plain, because doing nothing is the safe half
                    of this and the press that sends should be the deliberate one. */}
          <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmingSend(false)}>
            Cancel
          </Button>
          <form action={sendAction}>
            <input type="hidden" name="id" value={node.id} />
            {/* The answer, and the only thing that carries it. The guard
                      refuses the press without it. */}
            <input type="hidden" name="confirm" value="quiet" />
            <Button type="submit" size="sm" variant="secondary" pending={sendPending}>
              {sendPending ? 'Sending…' : 'Send it anyway'}
            </Button>
          </form>
        </div>
      </>
    ) : null;
  /* Cancel first and plain, because doing nothing is the safe half
                    of this and the press that sends should be the deliberate one. */
  const resultNotice =
    (actionError ?? actionMessage) ? (
      <>
        <FieldError>{actionError}</FieldError>
        {!actionError && (
          // Ink, not green. The tones above are a status system where
          // positive means done; this is a transient "Assigned" or "Sent"
          // from the action that just ran, which is the system reporting
          // itself and is not a claim about money (law 4).
          <span className="text-ink-muted">{actionMessage}</span>
        )}
      </>
    ) : null;
  const marks = (
    <>
      {/* The steps you kept, on the row.
       * The runner takes anything approved that is not yours, so the
       * fact worth reading off a resting row is which steps it will
       * skip. The row's Mine press carries the same fact in its accented
       * icon, but that icon is drawn only under the pointer and not at
       * all below sm, so this is the only place a plan at rest says it.
       * Steps still holding the old 'claude' value are not read here and
       * nothing clears them. A mark, not a column: it appears on the few
       * steps you held back, which is what makes it worth reading. */}
      {mine && (
        <Tooltip
          label="Yours, so the runner will not take it. Press Not mine to give it back."
          className="shrink-0"
        >
          <span className={cn(chipVariants({ tone: 'accent', size: 'sm' }), 'px-1')}>
            {/* The head-and-shoulders from the assignee picker, the same
                    icon the Mine press uses, so the mark and the press that
                    sets it are recognisably one thing. */}
            <CircleUser strokeWidth={1.75} aria-hidden />
            <span className="sr-only">Marked yours</span>
          </span>
        </Tooltip>
      )}
      {/* An overhaul, on its feature row. It is built in its own order
       * by its own routine and the runner never fires it, which is the
       * one thing about it a resting plan would otherwise hide: its ready
       * steps look like any other's. A word rather than an icon, because
       * there is no glyph that already means "replaces how this works".
       * Not on a phone, where it took the title's width beside it and a
       * title of six words ran to three lines (plan #1688); an overhaul's
       * summary line under the title says what it is. */}
      {node.track === 'overhaul' && (
        <Tooltip
          label="An overhaul: built in order by its own routine, which Work this overhaul starts. The runner will not take it."
          className="shrink-0 max-sm:hidden"
        >
          <span className={chipVariants({ tone: 'accent', size: 'sm' })}>Overhaul</span>
        </Tooltip>
      )}
      {node.track === 'overhaul' && <OverhaulCounts progress={overhaulProgress[node.id]} />}
      {/* And whether the checks passed on what it shipped in. */}
      {node.status === 'done' && node.commitSha && (
        <CheckMark check={commitChecks[node.commitSha]} />
      )}
      {/* And how long it has been going.
       * "In progress" in the health column is a state; this is the
       * thing you actually want to know about a step Claude is on --
       * whether it started four minutes ago or has been sitting at
       * "in progress" since yesterday, which is what a stuck routine
       * looks like from here. The dot pulses because the one fact it
       * carries is that something is happening right now. */}
      {node.status === 'in_progress' && node.startedAt && (
        <Underway startedAt={node.startedAt} assignee={node.assignee} claim={claim} />
      )}
    </>
  );
  const priority = (
    /* Priority, and only when it says something. Nearly every step is at
           Normal, so the word was on almost every row and told you nothing;
           what you are scanning for is the handful marked Next or Someday.
           The separator before the size goes with it, so a normal step at S
           reads as "S" rather than as "· S".

           A word you click, like the health beside it -- note 3bfb2749. At
           Normal there is no word to click, so the trigger is the word
           itself, drawn only while the row is under the pointer or the menu
           is being reached by keyboard: the resting row still says nothing,
           which is the whole reason Normal is silent. */
    <span className="whitespace-nowrap">
      {/* At Normal the size leads, so it sits where Next or Someday would
              rather than after a word that is not drawn (plan #1747). */}
      {node.priority === 2 && node.size && (
        <>
          <Tooltip label={SIZE_TIP[node.size]}>
            <span className="text-ink-muted">{node.size.toUpperCase()}</span>
          </Tooltip>{' '}
        </>
      )}
      <ActionMenu
        label={`Priority of ${stepRef(node)} ${node.title}`}
        items={priorityMenu}
        align="start"
        // Inline in the column too, so the word and the size after it stay
        // on one line ("Next · M") rather than the size dropping under
        // the menu's block (plan #1688).
        className="inline-block align-baseline"
        triggerClassName={cn(
          'h-auto w-auto rounded-control px-0.5 py-0 font-normal',
          node.priority === 2 &&
            'text-ink-ghost opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100',
        )}
        trigger={
          <span
            className={cn(
              node.priority === 1 && 'text-accent',
              node.priority === 3 && 'text-ink-ghost',
            )}
          >
            {PLAN_PRIORITY_LABEL[node.priority]}
          </span>
        }
      />
      {node.priority !== 2 && node.size && (
        <>
          <span className="text-ink-muted">{' · '}</span>
          <Tooltip label={SIZE_TIP[node.size]}>
            <span className="text-ink-muted">{node.size.toUpperCase()}</span>
          </Tooltip>
        </>
      )}
    </span>
  );
  const quickActions = (
    <>
      {!closed &&
        (quietAsk ? (
          // Nothing is sent from here while the run is quiet: the press
          // puts the question on the row instead, and the answer to it
          // is what sends. The icon has no room for a question of its
          // own, and a confirmation that appeared under the pointer and
          // vanished with it would be no confirmation at all.
          <RowIconButton
            label={sendLabel(node)}
            tip={sendTip(node)}
            onClick={() => setConfirmingSend(true)}
          >
            <DashMark size="2xs" tone="brand" decorative />
          </RowIconButton>
        ) : (
          <form action={sendAction}>
            <input type="hidden" name="id" value={node.id} />
            <RowIconButton
              type="submit"
              label={sendGoing ? MOVE_WORD.dash_working : sendLabel(node)}
              tip={sendGoing ? MOVE_TITLE.dash_working : sendTip(node)}
              pending={sendPending || sendGoing}
            >
              <DashMark
                size="2xs"
                tone="brand"
                state={sendPending || sendGoing ? 'working' : 'idle'}
                decorative
              />
            </RowIconButton>
          </form>
        ))}
      <>
        <RowIconButton
          type="button"
          label={assignLabel}
          tip={
            mine
              ? `Give this back to Dash${beneath ? ', and the steps beneath it' : ''}, so the runner can take it again.`
              : `Keep this for yourself${beneath ? ', and the steps beneath it' : ''}, so the runner leaves it alone.`
          }
          onClick={() => changeRow({ kind: 'assignee', assignee: assignValue || null })}
        >
          {/* The head-and-shoulders the assignee picker uses for Me, and
                  accented while the step is yours, so the icon says which way
                  the next press goes. */}
          <CircleUser
            className={cn('size-3.5', mine && 'text-accent')}
            strokeWidth={1.75}
            aria-hidden
          />
        </RowIconButton>
      </>
      <RowIconButton
        label="Edit"
        tip="Edit this step's title, detail and done-when."
        onClick={() => setEditing(true)}
      >
        <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden />
      </RowIconButton>
    </>
  );
  const edit = <EditStep node={node} catalog={catalog} onDone={() => setEditing(false)} />;
  const body = (
    <>
      {/* What its run has done, above the questions and the thread: on a
              step you opened because it says somebody is working it, this is
              the thing you opened it to find out. */}
      {accountForRun && run && (
        <RunWork run={run} node={node} catalog={catalog} raises={runRaises} />
      )}

      {isDecision && (
        <AnswerDecision
          node={node}
          action={answerAction}
          pending={answerPending}
          autoFocus={row.answering}
          outlines={outlines}
        />
      )}

      {/* The drawn options on a proposal or decision, before anything
              is built: what the person is being asked to approve or choose. */}
      <PlanPictures pictures={pictures[node.id] ?? []} />

      {/* A screen the critic stopped after its last round: its fixes and
              shots, and the two ways on (plan #1610). */}
      {criticStop && <CriticStop id={node.id} view={criticStop} />}

      {/* The screens this step changed, before and after, as the critic
              passed them (plan #1541), each with a thumbs-down that reopens
              a finished step with your words on it (plan #1542). */}
      <ScreenChanges
        changes={screenChanges[node.number] ?? []}
        footer={
          node.status === 'done'
            ? (change) => <SendScreenBack id={node.id} surface={change.surface} />
            : undefined
        }
      />

      {setupOpen && (
        <SetupJob
          node={node}
          action={setupAction}
          pending={setupPending}
          error={setupState.error}
          outlines={outlines}
        />
      )}
    </>
  );
  const meta = (
    <p className="flex flex-wrap gap-x-3 text-small text-ink-muted">
      <span>{scopeLabel(node.module)}</span>
      {node.priority !== 2 && <span>{PLAN_PRIORITY_LABEL[node.priority]}</span>}
      {node.size && <span>{SIZE_LABEL[node.size]}</span>}
      {node.assignee && <span>{ASSIGNEE_LABEL[node.assignee]}</span>}
      {when(node.startedAt) && (
        <span>
          Started {when(node.startedAt)}
          {node.status === 'in_progress' && node.startedAt && (
            <RunningFor startedAt={node.startedAt} claim={claim} />
          )}
        </span>
      )}
      {when(node.completedAt) && (
        <span>
          {node.status === 'dropped' ? 'Dropped' : 'Done'} {when(node.completedAt)}
        </span>
      )}
      {node.commitSha && <span className="font-mono">{node.commitSha}</span>}
      {node.status === 'done' && node.commitSha && (
        <span
          className={
            commitChecks[node.commitSha]?.conclusion === 'failed' ||
            commitChecks[node.commitSha]?.conclusion === 'unmerged'
              ? 'text-caution'
              : undefined
          }
        >
          {checkLine(commitChecks[node.commitSha])}
        </span>
      )}
      {/* Only where the block above is not already accounting for
              this run: two sentences about the same run on one opened row
              is one of them too many. */}
      {run && !accountForRun && <LastRunLine run={run} />}
    </p>
  );
  const panelActions = (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => changeRow({ kind: 'assignee', assignee: assignValue || null })}
      >
        {assignLabel}
      </Button>
      {!closed && (
        <SendToClaude
          node={node}
          canSend={canSend}
          action={sendAction}
          pending={sendPending}
          batchAction={batchAction}
          batchPending={batchPending}
          reshapeAction={reshapeAction}
          reshapePending={reshapePending}
          overhaulAction={overhaulAction}
          overhaulPending={overhaulPending}
          running={run?.status === 'started'}
          run={run}
          resolving={beingResolved}
          quietAsk={quietAsk}
          onAskQuiet={() => setConfirmingSend(true)}
          quiet={!sendState.error && !sendState.message && !batchState.error && !batchState.message}
        />
      )}
    </>
  );
  const addChild = (
    <AddStep parentId={node.id} parentTitle={node.title} onDone={() => row.setAddingChild(false)} />
  );

  // The one press a feature's own page keeps in its header: the same Send the
  // row's opened panel leads with, asking first when the run has gone quiet.
  // It reads "Start building" on the title's line (plan #1688): on the
  // feature's own page it plainly sends that feature, and the count of rows
  // beneath, which is every row at any depth rather than the steps Progress
  // counts, is in its title instead. The verb shows on a phone too: Dash's
  // mark alone does not say what the press does.
  const sendShape = 'press-area';
  const sendButton =
    closed || node.track === 'overhaul' ? null : quietAsk ? (
      <Tooltip label={quietAsk} align="end">
        <DashAction
          routine={sendsTo(node)}
          type="button"
          size="sm"
          variant="secondary"
          disabled={beingResolved}
          onClick={() => setConfirmingSend(true)}
          className={sendShape}
        >
          Start building
        </DashAction>
      </Tooltip>
    ) : (
      <form action={sendAction}>
        <input type="hidden" name="id" value={node.id} />
        <Tooltip label={sendTip(node)} align="end">
          <DashAction
            routine={sendsTo(node)}
            type="submit"
            size="sm"
            variant="secondary"
            pending={sendPending}
            disabled={beingResolved}
            className={sendShape}
          >
            {sendPending ? 'Sending…' : 'Start building'}
          </DashAction>
        </Tooltip>
      </form>
    );

  return {
    moveChildren: children.move,
    row,
    sendButton,
    batchAction,
    node: criticStop ? { ...node, blockAsk: criticStopNeeds() } : node,
    health,
    need: waitNeed(node, resolving),
    assignee: (
      <AssigneeCell who={assignee.who} working={assignee.working} title={assigneeTitle(assignee)} />
    ),
    move: move.move ? (
      moveAfter && afterWord(move.move) ? (
        // Waiting on one step, the words link to it (on this page, its row).
        node.waitingOn.length === 1 ? (
          <a
            href={waitedOnHref(node, node.waitingOn[0])}
            className={cn('press-area', linkVariants({ tone: 'quiet' }))}
          >
            <StateLabel
              glyph={null}
              word={afterWord(move.move)!}
              tone={MOVE_TONE.waiting}
              title={`${move.title} Opens ${stepRef(node.waitingOn[0])}.`}
              focusable={false}
            />
          </a>
        ) : (
          <StateLabel
            glyph={null}
            word={afterWord(move.move)!}
            tone={MOVE_TONE.waiting}
            title={move.title}
          />
        )
      ) : (
        <MoveLabel
          move={move.move}
          title={move.title}
          className="max-w-full"
          wordClassName="whitespace-normal"
        />
      )
    ) : null,
    statusMenu,
    priorityMenu,
    menu,
    origin,
    addedBy,
    refTitles,
    closed,
    childLevel,
    addChildLabel,
    marks,
    priority,
    quickActions,
    confirmNotice,
    resultNotice,
    edit,
    body,
    meta,
    panelActions,
    addChild,
  };
}

/** A waiting move said by what it comes after, so it never repeats Health's "Waiting". */
function afterWord(move: Move): string | undefined {
  if (move.state !== 'waiting') return undefined;
  const name = move.waitingOn ? waitingOnName(move.waitingOn).trim() : '';
  return name ? `After ${name}` : 'After other steps';
}

export type PlanRowProps = Parameters<typeof usePlanRow>[0];

/**
 * The row itself: `usePlanRow`'s parts laid into the shared tree row, with
 * the feature's title linking to its own page (plan #1664).
 */
export function PlanRow(props: PlanRowProps) {
  const { node: own, trail, view, searching, unfolded, opened = false } = props;
  const parts = usePlanRow(props);
  const scopeLabel = useScopeLabel();
  const inset = rowInset(trail);
  // A feature is a build row at the top of its module. Its title opens the
  // feature's page; a step's title still opens its panel in place.
  const feature = trail.length === 0 && !props.asStep && own.kind === 'build';
  return (
    <SiblingMoveProvider move={parts.moveChildren}>
      <TreeRow
        node={parts.node}
        trail={trail}
        row={parts.row}
        health={parts.health}
        assignee={parts.assignee}
        need={parts.need}
        statusMenu={parts.statusMenu}
        menu={parts.menu}
        actions={PLAN_TREE_ACTIONS}
        origin={parts.origin}
        addedBy={parts.addedBy}
        titles={parts.refTitles}
        titleHref={feature ? featureHref(own.number) : undefined}
        source={props.source}
        dependencies={{ catalog: props.catalog, groupOf: (entry) => scopeLabel(entry.module) }}
        marks={parts.marks}
        priority={parts.priority}
        quickActions={parts.quickActions}
        notices={
          <>
            {parts.confirmNotice && (
              <li style={inset} className="pb-1.5 pr-3 text-small">
                {parts.confirmNotice}
              </li>
            )}
            {parts.resultNotice && (
              <li style={inset} className="pb-1.5 pr-3 text-small">
                {parts.resultNotice}
              </li>
            )}
          </>
        }
        edit={parts.edit}
        body={parts.body}
        meta={parts.meta}
        panelActions={parts.panelActions}
        addChild={parts.addChild}
        renderChild={(child, childTrail) => (
          <PlanRow
            // The shared row hands back the node it was given, so this is one.
            node={child as PlanNode}
            trail={childTrail}
            catalog={props.catalog}
            canSend={props.canSend}
            lastRuns={props.lastRuns}
            runRaises={props.runRaises}
            liveness={props.liveness}
            commitChecks={props.commitChecks}
            overhaulProgress={props.overhaulProgress}
            criticStops={props.criticStops}
            screenChanges={props.screenChanges}
            pictures={props.pictures}
            view={view}
            searching={searching}
            unfolded={unfolded}
            opened={opened}
          />
        )}
      />
    </SiblingMoveProvider>
  );
}

/**
 * An overhaul's progress beside its label: each rule count its spec's Contract
 * names, from where it started to its target, with the count now. Progress
 * on an overhaul is the old way shrinking, so these are what the row says
 * rather than how many steps have closed (docs/SPEC-LAYER-SPEC.md, Part 4).
 *
 * The count now is the one recorded at the last commit that passed the gate,
 * and the tooltip says so. Until the spec has a Contract there is nothing to
 * count, and the row says that rather than showing nothing, so an overhaul
 * with no counts does not read as one whose counts did not load.
 */
function OverhaulCounts({ progress }: { progress: OverhaulProgress | undefined }) {
  const quiet = 'shrink-0 text-micro text-ink-muted';
  // "No rule counts yet" says nothing to act on, and on a phone it squeezed
  // the title beside it to a letter a line, so it is left to wider screens.
  const placeholder = 'hidden shrink-0 text-micro text-ink-muted sm:inline';
  if (!progress || progress.state === 'no-spec') {
    return (
      <Tooltip
        className={placeholder}
        label="Its detail names no spec, so there are no rule counts to show."
      >
        <span>No rule counts yet</span>
      </Tooltip>
    );
  }
  if (progress.state === 'missing') {
    return (
      <Tooltip
        className={placeholder}
        label={`${progress.spec} could not be read, so its counts cannot be shown.`}
      >
        <span>No rule counts yet</span>
      </Tooltip>
    );
  }
  if (progress.state === 'no-contract') {
    return (
      <Tooltip
        className={placeholder}
        label={`${progress.spec} has no Contract naming the rules this overhaul brings to target yet.`}
      >
        <span>No rule counts yet</span>
      </Tooltip>
    );
  }
  const unread =
    progress.unread.length > 0
      ? ` ${progress.unread.join(', ')} ${progress.unread.length === 1 ? 'is' : 'are'} not a count with a target and a recorded value, so ${progress.unread.length === 1 ? 'it is' : 'they are'} not shown.`
      : '';
  return (
    <>
      {progress.counts.map((count) => (
        <Tooltip
          key={count.counter}
          label={`R${count.rule} of ${progress.spec}, counted by ${count.counter}. Now is the count at the last commit that passed the gate.${unread}`}
          className={cn(quiet, 'tabular-nums', count.now <= count.target && 'text-positive')}
        >
          <span>{countPhrase(count)}</span>
        </Tooltip>
      ))}
      {progress.counts.length === 0 && (
        <Tooltip
          className={placeholder}
          label={`${progress.spec}'s Contract names no rule the row can count.${unread}`}
        >
          <span>No rule counts yet</span>
        </Tooltip>
      )}
    </>
  );
}
