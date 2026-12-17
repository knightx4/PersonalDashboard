/**
 * What the Listen button reads (docs/LEARN-DIGEST-SPEC.md, "Listening"). A
 * course's text is markdown written to be read; these turn it into plain
 * sentences a device's own voice can say, and cut them into pieces short
 * enough that no browser drops them part way. No audio is made or paid for:
 * the page speaks through the device (the Web Speech API).
 */
import { gistOf, type Plan, type Step } from './digest';

/**
 * One stretch of listening, named for the line the player shows while it
 * plays. A topic's opening segment carries the topic's place, so a topic's own
 * button can start there.
 */
export type Segment = { label: string; text: string; topic?: number };

/**
 * The file name a segment's recording is kept under: a hash of exactly the
 * words it says (cyrb53, in base 36). A segment whose words change no longer
 * matches its old recording, so the player falls back to the device's voice
 * until it is recorded again rather than playing words the page no longer has.
 */
export function audioName(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * Markdown as words to be said. Tables and drawings do not survive being read
 * aloud, so a table is dropped; emphasis, links and list marks are taken off;
 * symbols a voice reads badly are spelled out.
 */
export function speakable(markdown: string): string {
  return (
    markdown
      .split('\n')
      .filter((line) => !/^\s*\|/.test(line))
      .map((line) =>
        line
          .replace(/^\s*#+\s*/, '')
          .replace(/^\s*(?:[-*]|\d+\.)\s+/, '')
          .trim(),
      )
      .filter(Boolean)
      // A list item or a heading with no stop of its own still ends a sentence.
      .map((line) => (/[.!?:;"”)]$/.test(line) ? line : `${line}.`))
      .join(' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\[\[[^\]]*\]\]/g, '')
      .replace(/[*_`]+/g, '')
      .replace(/§\s*/g, 'section ')
      .replace(/(\s)−(?=\$?\d)/g, '$1minus ')
      .replace(/−/g, ' minus ')
      .replace(/×/g, ' times ')
      .replace(/÷/g, ' divided by ')
      .replace(/\s*=\s*/g, ' equals ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/**
 * Text in pieces of at most `max` characters, broken between sentences where
 * it can be. Chrome stops a long utterance after about fifteen seconds, and a
 * short piece also lets the player pause and skip at a sentence.
 */
export function pieces(text: string, max = 220): string[] {
  const sentences = text.match(/[^.!?]+(?:[.!?]+["”)]?|$)\s*/g) ?? [];
  const out: string[] = [];
  let current = '';
  const push = (part: string) => {
    if (part.trim()) out.push(part.trim());
  };
  for (const sentence of sentences) {
    if (sentence.length > max) {
      push(current);
      current = '';
      // A sentence longer than a piece breaks at its commas, then at its words.
      let rest = sentence;
      while (rest.length > max) {
        const cut = Math.max(rest.lastIndexOf(', ', max), rest.lastIndexOf(' ', max));
        const at = cut > max / 3 ? cut + 1 : max;
        push(rest.slice(0, at));
        rest = rest.slice(at);
      }
      current = rest;
    } else if ((current + sentence).length > max) {
      push(current);
      current = sentence;
    } else {
      current += sentence;
    }
  }
  push(current);
  return out;
}

function gistText(step: Step): string {
  return gistOf(step)
    .map((block) => (block.type === 'text' ? speakable(block.body) : ''))
    .filter(Boolean)
    .join(' ');
}

/**
 * The course, spoken topic by topic: each topic and what it is about, then
 * either each concept's gist (the overview pass) or each concept in full, as
 * its own page reads it (`conceptSegments`).
 */
export function courseSegments(
  plan: Plan,
  depth: 'gists' | 'full' = 'gists',
  labels: Record<string, string> = {},
): Segment[] {
  return plan.stages.flatMap((stage, index) => [
    {
      label: `Topic ${index + 1}: ${stage.title}`,
      text: `Topic ${index + 1}. ${speakable(stage.title)} ${speakable(stage.about)}`,
      topic: index,
    },
    ...stage.steps.flatMap((step) =>
      depth === 'gists'
        ? [{ label: step.title, text: `${speakable(step.title)} ${gistText(step)}` }]
        : conceptSegments(step, labels).map((segment) => ({
            ...segment,
            label: `${step.title}: ${segment.label}`,
          })),
    ),
  ]);
}

/** Where each topic starts in a run of `courseSegments`, so a topic's own button can start there. */
export function topicStarts(segments: Segment[]): number[] {
  const starts: number[] = [];
  segments.forEach((segment, at) => {
    if (segment.topic !== undefined) starts[segment.topic] = at;
  });
  return starts;
}

/**
 * One concept, spoken: its gist, then every layer that is words alone, each
 * named as it starts. Worked examples are mostly tables and figures, which
 * need a screen, so only their sentences are read.
 */
export function conceptSegments(step: Step, labels: Record<string, string>): Segment[] {
  const segments: Segment[] = [];
  for (const block of step.blocks) {
    if (block.type !== 'text') continue;
    const layer = block.layer ?? 'gist';
    const text = speakable(block.body);
    if (!text) continue;
    const label = labels[layer] ?? layer;
    const last = segments.at(-1);
    if (last && last.label === label) last.text += ` ${text}`;
    else
      segments.push({
        label,
        text: layer === 'gist' ? `${speakable(step.title)} ${text}` : `${label}. ${text}`,
      });
  }
  return segments;
}

/**
 * The voice to start with when the person has not chosen one: an English
 * voice the device marks as premium or enhanced (Apple's downloadable
 * voices), then one that runs on the device, then any English one.
 */
export function bestVoice<V extends { name: string; lang: string; localService: boolean }>(
  voices: readonly V[],
  lang = 'en-US',
): V | null {
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'));
  const score = (voice: V) =>
    (/premium/i.test(voice.name) ? 8 : 0) +
    (/enhanced|natural|neural/i.test(voice.name) ? 6 : 0) +
    (voice.lang === lang ? 2 : 0) +
    (voice.localService ? 1 : 0) -
    // macOS ships novelty voices that read a page badly.
    (/albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i.test(
      voice.name,
    )
      ? 20
      : 0);
  return [...english].sort((a, b) => score(b) - score(a))[0] ?? null;
}
