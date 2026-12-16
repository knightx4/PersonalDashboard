'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth/server';
import { createLearnClient } from '@/lib/learn/auth/server';

/**
 * Marking Level 4 vital articles read or unread, one at a time or a whole
 * heading at once (learn 0199). The page has already drawn the change; this
 * keeps it. Row-level security holds the rows to the signed-in person.
 */

const MarkInput = z.object({
  ids: z.array(z.string().uuid()).min(1).max(3000),
  read: z.boolean(),
});

/** Ids per request, short enough for an `in` filter in a URL. */
const CHUNK = 150;

export type MarkVitalResult = { ok: true } | { ok: false; error: string };

// latency: optimistic -- the box is ticked at once, and a refused save puts it back with a toast
export async function markVitalRead(ids: string[], read: boolean): Promise<MarkVitalResult> {
  const user = await requireUser();
  const parsed = MarkInput.safeParse({ ids, read });
  if (!parsed.success) return { ok: false, error: 'Those articles could not be marked.' };

  const learn = await createLearnClient();
  for (let i = 0; i < parsed.data.ids.length; i += CHUNK) {
    const chunk = parsed.data.ids.slice(i, i + CHUNK);
    const { error } = parsed.data.read
      ? await learn
          .from('vital_reads')
          .upsert(
            chunk.map((articleId) => ({ user_id: user.id, article_id: articleId })),
            { onConflict: 'user_id,article_id', ignoreDuplicates: true },
          )
      : await learn.from('vital_reads').delete().eq('user_id', user.id).in('article_id', chunk);
    if (error) return { ok: false, error: `Could not save that: ${error.message}` };
  }

  // The overview's counts. The section page drew the change itself, and
  // re-rendering two thousand rows for one tick would be the slow way round.
  revalidatePath('/learn/vital');
  return { ok: true };
}
