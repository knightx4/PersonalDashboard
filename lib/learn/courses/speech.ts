/**
 * What the Listen button reads (docs/LEARN-DIGEST-SPEC.md, "Listening"). A
 * course's text is markdown written to be read; these turn it into plain
 * sentences a device's own voice can say, and cut them into pieces short
 * enough that no browser drops them part way. No audio is made or paid for:
 * the page speaks through the device (the Web Speech API).
 */
import { gistOf, type Plan, type Step } from './digest';

/** One stretch of listening, named for the line the player shows while it plays. */
export type Segment = { label: string; text: string };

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

/** The overview pass, spoken: every topic and what it is about, then each concept's gist. */
export function courseSegments(plan: Plan): Segment[] {
  return plan.stages.flatMap((stage, index) => [
    {
      label: `Topic ${index + 1}: ${stage.title}`,
      text: `Topic ${index + 1}. ${speakable(stage.title)} ${speakable(stage.about)}`,
    },
    ...stage.steps.map((step) => ({
      label: step.title,
      text: `${speakable(step.title)} ${gistText(step)}`,
    })),
  ]);
}

/** Where each topic starts in `courseSegments`, so a topic's own button can start there. */
export function topicStarts(plan: Plan): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const stage of plan.stages) {
    starts.push(at);
    at += 1 + stage.steps.length;
  }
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
