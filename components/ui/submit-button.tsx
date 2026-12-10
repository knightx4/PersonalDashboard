'use client';

import { useFormStatus } from 'react-dom';
import { Button, type ButtonProps } from '@/components/ui/button';
import { DashAction, type DashActionProps } from '@/components/ui/dash-action';

/**
 * The submit button of a form that posts a server action and waits for it
 * (the pending tier, docs/LATENCY-PENDING.md). It reads the form's own
 * status, so a server component can use it on a `<form action={…}>` with no
 * hook of its own: while the action runs the button is shut, marked busy and
 * says `pendingLabel` in place of its children.
 *
 * Where a form has more than one submit button, only the one pressed says
 * `pendingLabel`; the others are shut with their words unchanged. The
 * pressed one is known by its `formAction`, or by its `name` and `value`
 * in the data the form sent.
 *
 * It must sit inside the form it submits, since that is where
 * `useFormStatus` looks. A button outside the form, or one whose write runs
 * in a transition, passes `pending` and `pendingLabel` to Button itself.
 */
export function SubmitButton({
  pendingLabel = 'Saving…',
  pending,
  disabled,
  ...props
}: Omit<ButtonProps, 'type'> & {
  /** Defaults to "Saving…"; name the verb where it is not a save: "Deleting…". */
  pendingLabel?: React.ReactNode;
}) {
  const status = useFormStatus();
  const pressed = status.pending && pressedThis(status, props);
  return (
    <Button
      type="submit"
      pending={pending || pressed}
      pendingLabel={pendingLabel}
      disabled={disabled || status.pending}
      {...props}
    />
  );
}

/** Whether the form's submission in flight came from this button. Exported for its test. */
export function pressedThis(
  status: { data: FormData | null; action: unknown },
  { formAction, name, value }: Pick<ButtonProps, 'formAction' | 'name' | 'value'>,
): boolean {
  if (typeof formAction === 'function') return status.action === formAction;
  if (name && status.data) return status.data.get(name) === String(value ?? '');
  return true;
}

/**
 * SubmitButton for a press that hands work to Dash: the same form status,
 * drawn as a DashAction, whose mark turns to working as the label changes.
 */
export function SubmitDashAction({ pendingLabel = 'Starting…', pending, disabled, ...props }: DashActionProps) {
  const status = useFormStatus();
  const pressed = status.pending && pressedThis(status, props);
  return (
    <DashAction
      {...props}
      type="submit"
      pending={pending || pressed}
      pendingLabel={pendingLabel}
      disabled={disabled || status.pending}
    />
  );
}
