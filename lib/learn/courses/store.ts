import 'server-only';

import type { LearnSupabaseClient } from '@/lib/learn/db/schema-name';
import {
  checkDigest,
  checkLectures,
  digestTotals,
  type Digest,
  type Lecture,
} from '@/lib/learn/courses/digest';
import {
  BUILD_STALE_MS,
  BUILD_STEPS,
  freshSteps,
  type BuildStep,
  type CourseProgress,
  type CourseStatus,
  type StepKey,
  type StepState,
} from '@/lib/learn/courses/build';
import {
  checkOutline,
  checkStage,
  draftProgress,
  readDraft,
  type Draft,
} from '@/lib/learn/courses/draft';
import { stageMathsProblems } from '@/lib/learn/courses/maths';

/**
 * Reading and writing course digests (learn 0194). The pages read with the
 * person's own client; the routine's script (scripts/learn-course.ts) writes
 * with the service role, always for one user id.
 */

export type CourseTotals = Partial<ReturnType<typeof digestTotals>> & { videos?: number };

export type CourseSummary = {
  id: string;
  title: string;
  provider: string | null;
  sourceUrl: string | null;
  about: string | null;
  goal: string | null;
  budgetMinutes: number;
  catalogueKey: string | null;
  status: CourseStatus;
  steps: BuildStep[];
  totals: CourseTotals;
  progress: CourseProgress;
  error: string | null;
  runUrl: string | null;
  requestedAt: string;
  takenAt: string | null;
  builtAt: string | null;
  /** When the build last reported; a build quiet for BUILD_STALE_MS can be resumed. */
  updatedAt: string | null;
};

export type Course = CourseSummary & { digest: Digest | null; lectures: Lecture[] };

const SUMMARY_COLUMNS =
  'id, title, provider, source_url, about, goal, budget_minutes, catalogue_key, status, steps, totals, progress, error, run_url, requested_at, taken_at, built_at, updated_at';

type Row = Record<string, unknown>;

function readSummary(row: Row): CourseSummary {
  const progress = (row.progress ?? {}) as Partial<CourseProgress>;
  return {
    id: row.id as string,
    title: row.title as string,
    provider: (row.provider as string | null) ?? null,
    sourceUrl: (row.source_url as string | null) ?? null,
    about: (row.about as string | null) ?? null,
    goal: (row.goal as string | null) ?? null,
    budgetMinutes: (row.budget_minutes as number) ?? 180,
    catalogueKey: (row.catalogue_key as string | null) ?? null,
    status: row.status as CourseStatus,
    steps: Array.isArray(row.steps) ? (row.steps as BuildStep[]) : [],
    totals: (row.totals ?? {}) as CourseTotals,
    progress: readProgress(progress),
    error: (row.error as string | null) ?? null,
    runUrl: (row.run_url as string | null) ?? null,
    requestedAt: row.requested_at as string,
    takenAt: (row.taken_at as string | null) ?? null,
    builtAt: (row.built_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
  };
}

function readLecture(row: Row): Lecture {
  return {
    code: row.code as string,
    title: row.title as string,
    videoId: row.video_id as string,
    durationSeconds: row.duration_seconds as number,
    speaker: (row.speaker as string | null) ?? null,
    publishedOn: (row.published_on as string | null) ?? null,
  };
}

/** The person's courses, the ones being built first, then newest. */
export async function loadCourses(
  client: LearnSupabaseClient,
  userId: string,
): Promise<CourseSummary[]> {
  const { data, error } = await client
    .from('courses')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', userId)
    .order('requested_at', { ascending: false });
  if (error) throw new Error(`Reading courses failed: ${error.message}`);
  const rows = ((data ?? []) as Row[]).map(readSummary);
  const open = (course: CourseSummary) =>
    course.status === 'queued' || course.status === 'building' ? 0 : 1;
  return rows.sort((a, b) => open(a) - open(b));
}

export async function loadLectures(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<Lecture[]> {
  const { data, error } = await client
    .from('course_lectures')
    .select('code, title, video_id, duration_seconds, speaker, published_on')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .order('position');
  if (error) throw new Error(`Reading the course's lectures failed: ${error.message}`);
  return ((data ?? []) as Row[]).map(readLecture);
}

/** One course with its digest and lectures, or null when it is not this person's. */
export async function loadCourse(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<Course | null> {
  const { data, error } = await client
    .from('courses')
    .select(`${SUMMARY_COLUMNS}, digest`)
    .eq('user_id', userId)
    .eq('id', courseId)
    .maybeSingle();
  if (error) throw new Error(`Reading the course failed: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as Row;
  const lectures = await loadLectures(client, userId, courseId);
  return { ...readSummary(row), digest: (row.digest as Digest | null) ?? null, lectures };
}

export type NewCourse = {
  title: string;
  provider?: string | null;
  sourceUrl?: string | null;
  about?: string | null;
  goal?: string | null;
  budgetMinutes?: number;
  catalogueKey?: string | null;
};

/** Queue a course for the routine. A catalogue course already asked for is found, not queued twice. */
export async function queueCourse(
  client: LearnSupabaseClient,
  userId: string,
  course: NewCourse,
): Promise<{ id: string; created: boolean }> {
  if (course.catalogueKey) {
    const { data } = await client
      .from('courses')
      .select('id')
      .eq('user_id', userId)
      .eq('catalogue_key', course.catalogueKey)
      .maybeSingle();
    if (data) return { id: (data as { id: string }).id, created: false };
  }
  const { data, error } = await client
    .from('courses')
    .insert({
      user_id: userId,
      title: course.title.trim().slice(0, 300),
      provider: course.provider ?? null,
      source_url: course.sourceUrl ?? null,
      about: course.about ?? null,
      goal: course.goal?.trim() || null,
      budget_minutes: course.budgetMinutes ?? 180,
      catalogue_key: course.catalogueKey ?? null,
      status: 'queued',
      steps: freshSteps(),
    })
    .select('id')
    .single();
  if (error) throw new Error(`Queuing the course failed: ${error.message}`);
  return { id: (data as { id: string }).id, created: true };
}

/** Take the oldest queued course, or one whose build went quiet, for the routine's session. */
export async function takeCourse(
  client: LearnSupabaseClient,
  userId: string,
  courseId?: string,
): Promise<CourseSummary | null> {
  const stale = new Date(Date.now() - BUILD_STALE_MS).toISOString();
  let query = client.from('courses').select(SUMMARY_COLUMNS).eq('user_id', userId);
  query = courseId
    ? query.eq('id', courseId).in('status', ['queued', 'building', 'failed'])
    : query.or(`status.eq.queued,and(status.eq.building,updated_at.lt.${stale})`);
  const { data, error } = await query.order('requested_at').limit(1);
  if (error) throw new Error(`Reading the queue failed: ${error.message}`);
  const row = ((data ?? []) as Row[])[0];
  if (!row) return null;
  const now = new Date().toISOString();
  const steps =
    Array.isArray(row.steps) && (row.steps as BuildStep[]).length > 0
      ? (row.steps as BuildStep[])
      : freshSteps();
  const { error: failed } = await client
    .from('courses')
    .update({ status: 'building', taken_at: now, updated_at: now, error: null, steps })
    .eq('id', row.id as string)
    .eq('user_id', userId);
  if (failed) throw new Error(`Taking the course failed: ${failed.message}`);
  return readSummary({ ...row, status: 'building', taken_at: now, steps });
}

/** Report where the build is, so the course's page can show it. */
export async function reportStep(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  key: StepKey,
  state: StepState,
  detail: string | null,
): Promise<BuildStep[]> {
  const { data, error } = await client
    .from('courses')
    .select('steps')
    .eq('id', courseId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) throw new Error(`No course ${courseId} for the owner.`);
  // A build taken before the stages were renamed keeps what it reported, under today's stages.
  const stored = Array.isArray((data as Row).steps) ? ((data as Row).steps as BuildStep[]) : [];
  const current = freshSteps().map(
    (fresh) => stored.find((step) => step.key === fresh.key) ?? fresh,
  );
  const now = new Date().toISOString();
  const at = BUILD_STEPS.findIndex((step) => step.key === key);
  const steps = current.map((step, index) => {
    if (step.key === key) return { ...step, state, detail, at: now };
    // Reporting a later stage settles the ones before it.
    if (index < at && step.state !== 'done')
      return { ...step, state: 'done' as const, at: step.at ?? now };
    return step;
  });
  const { error: failed } = await client
    .from('courses')
    .update({ steps, updated_at: now })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (failed) throw new Error(`Reporting the step failed: ${failed.message}`);
  return steps;
}

/** Keep the series' videos, in the order given. Lectures already noted keep their notes. */
export async function saveLectures(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  input: unknown,
): Promise<{ ok: true; lectures: Lecture[] } | { ok: false; problems: string[] }> {
  const checked = checkLectures(input);
  if (!checked.ok) return checked;
  const rows = checked.lectures.map((lecture, position) => ({
    course_id: courseId,
    user_id: userId,
    code: lecture.code,
    position,
    title: lecture.title,
    speaker: lecture.speaker,
    video_id: lecture.videoId,
    duration_seconds: lecture.durationSeconds,
    // Only when the inventory names it, so saving the videos again does not
    // blank a date `learn:course dates` already filled.
    ...(lecture.publishedOn ? { published_on: lecture.publishedOn } : {}),
  }));
  // Dated and undated rows go up separately: one upsert sends every key of
  // every row, which would write null over the dates the undated rows lack.
  for (const batch of [
    rows.filter((row) => 'published_on' in row),
    rows.filter((row) => !('published_on' in row)),
  ]) {
    if (batch.length === 0) continue;
    const { error } = await client
      .from('course_lectures')
      .upsert(batch, { onConflict: 'course_id,code' });
    if (error) throw new Error(`Saving the lectures failed: ${error.message}`);
  }
  const seconds = checked.lectures.reduce((sum, lecture) => sum + lecture.durationSeconds, 0);
  await client
    .from('courses')
    .update({
      totals: { videos: checked.lectures.length, runtimeMinutes: Math.round(seconds / 60) },
      updated_at: new Date().toISOString(),
    })
    .eq('id', courseId)
    .eq('user_id', userId);
  return checked;
}

/** Keep the day one lecture's video was posted (learn 0198). */
export async function savePublishedOn(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  code: string,
  publishedOn: string,
): Promise<void> {
  const { error } = await client
    .from('course_lectures')
    .update({ published_on: publishedOn })
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .eq('code', code);
  if (error) throw new Error(`Saving the posting date for ${code} failed: ${error.message}`);
}

/** Keep one lecture's notes file. */
export async function saveNotes(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  code: string,
  notes: string,
): Promise<void> {
  const body = notes.trim();
  if (body.length < 400)
    throw new Error(
      `The notes for ${code} are ${body.length} characters; a lecture's notes run to thousands.`,
    );
  const { data, error } = await client
    .from('course_lectures')
    .update({ notes: body, noted_at: new Date().toISOString() })
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .eq('code', code)
    .select('code');
  if (error) throw new Error(`Saving the notes for ${code} failed: ${error.message}`);
  if (!data || data.length === 0) throw new Error(`The course has no lecture ${code}.`);
}

/** Lectures and which of them have notes, for the count check before synthesis (rule D4). */
export async function noteCounts(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<{ total: number; noted: number; missing: string[] }> {
  const { data, error } = await client
    .from('course_lectures')
    .select('code, noted_at')
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .order('position');
  if (error) throw new Error(`Reading the lectures failed: ${error.message}`);
  const rows = (data ?? []) as { code: string; noted_at: string | null }[];
  const missing = rows.filter((row) => !row.noted_at).map((row) => row.code);
  return { total: rows.length, noted: rows.length - missing.length, missing };
}

/** Check the digest against the stored lectures and keep it. */
export async function saveDigest(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  input: unknown,
): Promise<{ ok: true; totals: CourseTotals } | { ok: false; problems: string[] }> {
  const lectures = await loadLectures(client, userId, courseId);
  // A concept course is written from its map, with no lecture series behind it.
  const concepts = (input as { format?: unknown } | null)?.format === 'concepts';
  if (lectures.length === 0 && !concepts)
    return {
      ok: false,
      problems: ['The course has no lectures stored; save the inventory first.'],
    };
  const counts = concepts
    ? { missing: [] as string[], total: 0 }
    : await noteCounts(client, userId, courseId);
  if (counts.missing.length > 0) {
    return {
      ok: false,
      problems: [
        `${counts.missing.length} of ${counts.total} lectures have no notes (${counts.missing.join(', ')}); a digest is built from every lecture.`,
      ],
    };
  }
  const checked = checkDigest(input, lectures);
  if (!checked.ok) return checked;
  const totals: CourseTotals = {
    ...digestTotals(checked.digest, lectures),
    videos: lectures.length,
  };
  const now = new Date().toISOString();
  // Every stage is done; what each reported (its counts) stays on the page.
  const { data: kept } = await client
    .from('courses')
    .select('steps')
    .eq('id', courseId)
    .eq('user_id', userId)
    .maybeSingle();
  const reported = Array.isArray((kept as Row | null)?.steps)
    ? ((kept as Row).steps as BuildStep[])
    : [];
  const steps = freshSteps().map((step) => {
    const before = reported.find((item) => item.key === step.key);
    return {
      ...step,
      detail: before?.detail ?? null,
      state: 'done' as const,
      at: before?.at ?? now,
    };
  });
  const { error } = await client
    .from('courses')
    .update({
      digest: checked.digest,
      totals,
      status: 'ready',
      built_at: now,
      updated_at: now,
      error: null,
      steps,
    })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (error) throw new Error(`Saving the digest failed: ${error.message}`);
  return { ok: true, totals };
}

export async function failCourse(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  why: string,
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await client
    .from('courses')
    .update({ status: 'failed', error: why.slice(0, 1000), updated_at: now })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (error) throw new Error(`Recording the failure failed: ${error.message}`);
}

/** Put a failed course back in the queue. */
export async function requeueCourse(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await client
    .from('courses')
    .update({ status: 'queued', error: null, requested_at: now, updated_at: now })
    .eq('id', courseId)
    .eq('user_id', userId)
    .eq('status', 'failed');
  if (error) throw new Error(`Queuing the course again failed: ${error.message}`);
}

/** A course's progress as stored, with every part present; a course with no drill answered has an empty map. */
function readProgress(value: unknown): CourseProgress {
  const stored = (value ?? {}) as Partial<CourseProgress>;
  const drills =
    stored.drills && typeof stored.drills === 'object' && !Array.isArray(stored.drills)
      ? stored.drills
      : {};
  return { clips: stored.clips ?? [], lessons: stored.lessons ?? [], drills };
}

/**
 * Keep a drill's result (drill.ts), by step and block. Only the last try is
 * kept: the page shows how the last try went and offers another.
 */
export async function setDrillResult(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  key: string,
  right: number,
  of: number,
): Promise<CourseProgress> {
  if (!/^[A-Za-z0-9]{1,4}\.\d{1,3}#\d{1,3}$/.test(key)) throw new Error('That is not a drill.');
  if (
    !Number.isInteger(of) ||
    of < 1 ||
    of > 20 ||
    !Number.isInteger(right) ||
    right < 0 ||
    right > of
  )
    throw new Error('That result does not add up.');
  const { data, error } = await client
    .from('courses')
    .select('progress')
    .eq('id', courseId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) throw new Error('That course is not here.');
  const progress = readProgress((data as Row).progress);
  progress.drills = { ...progress.drills, [key]: { right, of, at: new Date().toISOString() } };
  const { error: failed } = await client
    .from('courses')
    .update({ progress })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (failed) throw new Error(`Saving that failed: ${failed.message}`);
  return progress;
}

/** Tick or untick a step of the plan (`lessons`); `clips` is from the first shape and unused. */
export async function setProgress(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  kind: 'clips' | 'lessons',
  key: string,
  done: boolean,
): Promise<CourseProgress> {
  const { data, error } = await client
    .from('courses')
    .select('progress')
    .eq('id', courseId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) throw new Error('That course is not here.');
  const progress = readProgress((data as Row).progress);
  const kept = new Set(progress[kind]);
  if (done) kept.add(key);
  else kept.delete(key);
  progress[kind] = [...kept];
  const { error: failed } = await client
    .from('courses')
    .update({ progress })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (failed) throw new Error(`Saving that failed: ${failed.message}`);
  return progress;
}

export { freshSteps };

/** A build's work in progress (learn 0197). */
export async function loadDraft(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<Draft> {
  const { data, error } = await client
    .from('courses')
    .select('draft')
    .eq('id', courseId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) throw new Error(`No course ${courseId} for the owner.`);
  return readDraft((data as Row).draft);
}

async function writeDraft(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  draft: Draft,
): Promise<void> {
  const { error } = await client
    .from('courses')
    .update({ draft, updated_at: new Date().toISOString() })
    .eq('id', courseId)
    .eq('user_id', userId);
  if (error) throw new Error(`Keeping the draft failed: ${error.message}`);
}

/**
 * Keep the designed outline. A new outline starts the writing again: stages
 * written against an earlier one are dropped, since their place may have
 * moved.
 */
export async function saveOutline(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  outline: unknown,
): Promise<ReturnType<typeof checkOutline>> {
  const lectures = await loadLectures(client, userId, courseId);
  const checked = checkOutline(outline, lectures);
  if (!checked.ok) return checked;
  await writeDraft(client, userId, courseId, {
    outline: outline as Draft['outline'],
    stages: {},
    reviewed: [],
  });
  return checked;
}

/** Keep one written stage, checked in its place; `reviewed` when a second reader has rechecked it. */
export async function saveStage(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
  key: string,
  stage: unknown,
  reviewed: boolean,
): Promise<
  | { ok: true; steps: number; clips: number; progress: ReturnType<typeof draftProgress> }
  | { ok: false; problems: string[] }
> {
  const [draft, lectures] = await Promise.all([
    loadDraft(client, userId, courseId),
    loadLectures(client, userId, courseId),
  ]);
  const checked = checkStage(draft.outline, key, stage, lectures);
  if (!checked.ok) return checked;
  if (draft.outline?.maths === true) {
    const maths = stageMathsProblems(stage);
    if (maths.length > 0) return { ok: false, problems: maths };
  }
  const next: Draft = {
    outline: draft.outline,
    stages: { ...draft.stages, [key]: stage as Draft['stages'][string] },
    // A stage written again is rechecked again.
    reviewed: reviewed
      ? [...new Set([...draft.reviewed, key])]
      : draft.reviewed.filter((item) => item !== key),
  };
  await writeDraft(client, userId, courseId, next);
  return { ...checked, progress: draftProgress(next) };
}

/**
 * Put a build that went quiet back in the queue, keeping everything it kept:
 * its notes, its outline and its stages. The routine's session picks up from
 * there (takeCourse keeps the steps).
 */
export async function resumeCourse(
  client: LearnSupabaseClient,
  userId: string,
  courseId: string,
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await client
    .from('courses')
    .update({ status: 'queued', error: null, updated_at: now })
    .eq('id', courseId)
    .eq('user_id', userId)
    .eq('status', 'building')
    .lt('updated_at', new Date(Date.now() - BUILD_STALE_MS).toISOString());
  if (error) throw new Error(`Resuming the build failed: ${error.message}`);
}
