'use client';

import { SubmitButton } from '@/components/ui/submit-button';

/**
 * Allow and Refuse, held while Supabase answers so neither is pressed twice.
 * The one pressed says so; the other is shut with its word unchanged.
 */
export function DecisionButtons() {
  return (
    <>
      <SubmitButton name="decision" value="allow" className="flex-1" pendingLabel="One moment…">
        Allow
      </SubmitButton>
      <SubmitButton name="decision" value="refuse" variant="secondary" className="flex-1" pendingLabel="Refusing…">
        Refuse
      </SubmitButton>
    </>
  );
}
