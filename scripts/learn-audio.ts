/**
 * Recorded voice for concept courses (docs/LEARN-DIGEST-SPEC.md, "Listening").
 *
 *   npx tsx scripts/learn-audio.ts texts <digest.json> > texts.json
 *   python3 scripts/learn-audio.py texts.json      # records what is missing
 *   npx tsx scripts/learn-audio.ts manifest        # writes lib/learn/courses/audio-files.ts
 *
 * `texts` lists every segment the Listen player can play for a course (the
 * overview, the course in full and each concept), once each, under the name
 * its recording is kept as. The recordings sit in public/learn-audio, and
 * `manifest` lists the ones there so the player knows which segments have a
 * recording and which fall back to the device's voice.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layerLabels, type Digest } from '../lib/learn/courses/digest';
import { audioName, conceptSegments, courseSegments } from '../lib/learn/courses/speech';

const DIR = 'public/learn-audio';
const MANIFEST = 'lib/learn/courses/audio-files.ts';

const [command, file] = process.argv.slice(2);

if (command === 'texts' && file) {
  const digest = JSON.parse(readFileSync(file, 'utf8')) as Digest;
  const plan = digest.plan;
  const labels = layerLabels(digest);
  const segments = [
    ...courseSegments(plan, 'gists'),
    ...courseSegments(plan, 'full', labels),
    ...plan.stages.flatMap((stage) => stage.steps.flatMap((step) => conceptSegments(step, labels))),
  ];
  const seen = new Map<string, string>();
  for (const segment of segments) seen.set(audioName(segment.text), segment.text);
  const out = [...seen].map(([name, text]) => ({ name, text }));
  process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
} else if (command === 'manifest') {
  const names = readdirSync(DIR)
    .filter((name) => name.endsWith('.mp3'))
    .map((name) => name.slice(0, -4))
    .sort();
  // Each recording's length in whole seconds, so the player can show how long a run takes.
  const seconds = names.map((name) =>
    Math.round(
      Number(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'csv=p=0',
          `${DIR}/${name}.mp3`,
        ]).toString(),
      ),
    ),
  );
  writeFileSync(
    MANIFEST,
    `/**
 * The segments with a recording in public/learn-audio, by the name
 * \`audioName\` gives their words, and how many seconds each runs. Written by
 * \`npx tsx scripts/learn-audio.ts manifest\`; do not edit by hand.
 */
export const RECORDED_VOICE = 'Heart';

export const RECORDED: ReadonlyMap<string, number> = new Map([
${names.map((name, at) => `  ['${name}', ${seconds[at]}],`).join('\n')}
]);
`,
  );
  console.log(`${names.length} recordings listed in ${MANIFEST}`);
} else {
  console.error('usage: learn-audio.ts texts <digest.json> | manifest');
  process.exit(1);
}
