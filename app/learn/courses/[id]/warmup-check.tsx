'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { markConceptsKnown } from '../actions';

/**
 * A topic's warm-up (docs/LEARN-DIGEST-SPEC.md, "Concept courses"): one
 * question on the ground the topic rests on. Whoever knew the answer presses
 * once and the concepts it covers are marked done, so the overview and the
 * map fold them. Nothing is marked by looking at the answer alone.
 */
export function WarmupCheck({
  courseId,
  skips,
  question,
  answer,
}: {
  courseId: string;
  skips: string[];
  question: React.ReactNode;
  answer: React.ReactNode;
}) {
  const router = useRouter();
  const [going, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const count = skips.length === 1 ? 'one concept' : `${skips.length} concepts`;

  const knew = () =>
    start(async () => {
      setFailed(false);
      try {
        await markConceptsKnown(courseId, skips);
        router.refresh();
      } catch {
        setFailed(true);
      }
    });

  return (
    <div className="space-y-2 border-l-2 border-border-strong pl-4">
      <p className="text-small text-ink-muted">Already know this? It covers {count} below.</p>
      {question}
      <Disclosure title="The answer">
        <div className="space-y-3">
          {answer}
          <Button variant="secondary" size="sm" onClick={knew} disabled={going}>
            {going ? 'Marking…' : `I knew it: skip ${count}`}
          </Button>
          {failed && (
            <p className="text-small text-ink-muted" role="alert">
              That did not save. Try again.
            </p>
          )}
        </div>
      </Disclosure>
    </div>
  );
}
