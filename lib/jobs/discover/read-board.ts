import 'server-only';

import { fetchBoard } from '@/lib/jobs/ats/board';
import type { JobBoardResult } from '@/lib/ask/job-board';
import { findBoard, LIVE_IO } from './boards';

/**
 * The open roles on the board a careers page or company site links to, for
 * Dash's read_job_board (note b60cc4a6). The board is found the way the
 * watchlist finds one (findBoard: a link the company published, never a
 * guessed token), through the fetch that refuses private addresses.
 */
export async function readJobBoard(url: string): Promise<JobBoardResult> {
  let found: Awaited<ReturnType<typeof findBoard>>;
  try {
    found = await findBoard({ website: null, postingUrl: url }, LIVE_IO);
  } catch (error) {
    return { ok: false, reason: 'unreachable', detail: `finding the board: ${errorText(error)}` };
  }
  if (!found.board) {
    return found.pages > 0
      ? { ok: false, reason: 'not_found' }
      : { ok: false, reason: 'unreachable', detail: 'no page of the site could be fetched' };
  }
  try {
    const postings = await fetchBoard(found.board.vendor, found.board.token);
    return {
      ok: true,
      vendor: found.board.vendor,
      token: found.board.token,
      postings: postings.map((posting) => ({
        title: posting.title,
        location: posting.location,
        url: posting.url,
      })),
    };
  } catch (error) {
    return {
      ok: false,
      reason: 'unreachable',
      detail: `reading the ${found.board.vendor} board ${found.board.token}: ${errorText(error)}`,
    };
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
