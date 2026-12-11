import { NextResponse, type NextRequest } from 'next/server';
import { authorizeCron } from '@/inngest/cron/authorize';
import { createLearnServiceSupabase } from '@/inngest/learn/supabase-admin';
import { refreshVitalList } from '@/lib/learn/vital/refresh';

// A dozen list pages a second and a half apart, with room for a backoff.
export const maxDuration = 300;

/**
 * Reads Wikipedia's Level 4 vital articles list and writes each article's
 * place on it (learn 0199), for /learn/vital. Fired by the `vital-list-tick`
 * job when the list has not been read in a week, and callable by hand with
 * `Authorization: Bearer $CRON_SECRET`, like the other cron routes.
 */
async function tick(request: NextRequest) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  try {
    const summary = await refreshVitalList(createLearnServiceSupabase());
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return tick(request);
}

export async function POST(request: NextRequest) {
  return tick(request);
}
