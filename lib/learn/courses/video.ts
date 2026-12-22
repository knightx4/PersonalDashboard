/**
 * A concept's video (docs/LEARN-DIGEST-SPEC.md, "A video at the top"): a
 * narrated explainer of three to five minutes, made for the app and kept in
 * `public/learn-video` as `<file>.mp4` with captions in `<file>.vtt` and a
 * still in `<file>.jpg`. It is written to be followed by ear as well, so it
 * can play with the screen off. Drawn by
 * app/learn/courses/[id]/l/[key]/concept-video.tsx.
 */

/** The videos in public/learn-video. A step may only name one of these. */
export const VIDEO_FILES = [
  'ccorp-basis-both-sides',
  'ccorp-382-limit',
  'ccorp-earnings-and-profits',
  'ccorp-asset-or-stock',
  'ccorp-reverse-triangular-merger',
] as const;
export type VideoFile = (typeof VIDEO_FILES)[number];

export type Video = { file: VideoFile; title: string; minutes: number };

const TITLE_MAX = 60;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Where a video's files are served from. */
export const videoPaths = (file: VideoFile) => ({
  src: `/learn-video/${file}.mp4`,
  captions: `/learn-video/${file}.vtt`,
  poster: `/learn-video/${file}.jpg`,
});

/** Read a video a session wrote, listing every problem with it. */
export function readVideo(
  raw: unknown,
  where: string,
): { video: Video | null; problems: string[] } {
  const problems: string[] = [];
  if (!isObject(raw)) return { video: null, problems: [`${where} video is not an object.`] };
  const file = typeof raw.file === 'string' ? raw.file : '';
  if (!(VIDEO_FILES as readonly string[]).includes(file))
    problems.push(`${where} video names ${file || 'no file'}, which public/learn-video lacks.`);
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) problems.push(`${where} video has no title.`);
  if (title.length > TITLE_MAX)
    problems.push(`${where} video title runs ${title.length} characters; keep it to ${TITLE_MAX}.`);
  if (title.includes('—')) problems.push(`${where} video title has an em dash.`);
  const minutes = typeof raw.minutes === 'number' ? raw.minutes : NaN;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10)
    problems.push(`${where} video runs ${raw.minutes} minutes; give a whole number from 1 to 10.`);
  return {
    video: problems.length > 0 ? null : { file: file as VideoFile, title, minutes },
    problems,
  };
}
