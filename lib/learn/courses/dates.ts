/**
 * When each of a course's videos was posted (learn 0198). The lesson page
 * shows the month and year beside every clip, because a talk on a market, a
 * tax rule or a tool is only as current as its date.
 *
 * The date comes from TranscriptAPI's video metadata at one credit a video.
 * Each call is written to `learn.transcript_calls` under the outcome
 * 'metadata', so the month's credit meter counts it, and a run stops at the
 * credits the month has left. A video already dated is never asked again.
 */
import 'server-only';
import type { LearnSupabaseClient } from '@/lib/learn/db/schema-name';
import { fetchVideoPublished } from '@/lib/learn/providers/transcriptapi';
import { loadCreditState } from '@/lib/learn/youtube/transcripts';
import { publishedOnFrom } from './digest';
import { loadLectures, savePublishedOn } from './store';

export type DatingResult = {
  dated: string[];
  /** Lectures with no date after the run, and why. */
  undated: { code: string; why: string }[];
  credits: number;
};

export async function dateLectures(
  learn: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<DatingResult> {
  const lectures = await loadLectures(learn, userId, courseId);
  const waiting = lectures.filter((lecture) => !lecture.publishedOn);
  const result: DatingResult = { dated: [], undated: [], credits: 0 };
  let remaining = (await loadCreditState(learn)).remaining;
  for (const lecture of waiting) {
    if (remaining <= 0) {
      result.undated.push({ code: lecture.code, why: "the month's credits are spent" });
      continue;
    }
    const fetched = await fetchVideoPublished(lecture.videoId);
    const { error } = await learn.from('transcript_calls').insert({
      video_id: lecture.videoId,
      status: fetched.status,
      credits: fetched.credits,
      outcome: fetched.ok ? 'metadata' : fetched.outcome,
      trigger: 'press',
      detail: fetched.ok ? null : fetched.detail.slice(0, 500),
    });
    if (error) console.error(`[learn.transcript_calls] ${lecture.videoId}: ${error.message}`);
    result.credits += fetched.credits;
    remaining -= fetched.credits;
    if (!fetched.ok) {
      result.undated.push({ code: lecture.code, why: fetched.detail });
      if (fetched.outcome === 'out-of-credits' || fetched.outcome === 'unauthorized') remaining = 0;
      continue;
    }
    const day = publishedOnFrom(fetched.publishDate);
    if (!day) {
      result.undated.push({ code: lecture.code, why: `no date in "${fetched.publishDate}"` });
      continue;
    }
    await savePublishedOn(learn, userId, courseId, lecture.code, day);
    result.dated.push(lecture.code);
  }
  return result;
}
