import { describe, expect, it } from 'vitest';
import type { Plan, Step } from './digest';
import {
  audioName,
  bestVoice,
  conceptSegments,
  courseSegments,
  pieces,
  speakable,
  topicStarts,
} from './speech';

const step = (title: string, blocks: Step['blocks']): Step => ({
  key: 'A.1',
  title,
  gain: null,
  minutes: 3,
  blocks,
});

describe('speakable', () => {
  it('drops tables and markup and spells out the symbols a voice misreads', () => {
    const text = speakable(
      '**Bonus** deducts §168(k).\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n- 80% × $913,000 = $730,400\n- [Rev. Proc.](https://x.y) applies',
    );
    expect(text).toBe(
      'Bonus deducts section 168(k). 80% times $913,000 equals $730,400. Rev. Proc. applies.',
    );
  });

  it('reads a minus sign as a word', () => {
    expect(speakable('$1,145,000 − $10,000')).toBe('$1,145,000 minus $10,000.');
  });
});

describe('pieces', () => {
  it('breaks between sentences and keeps every piece short', () => {
    const text = Array.from({ length: 12 }, (_, at) => `Sentence number ${at} is here.`).join(' ');
    const out = pieces(text, 80);
    expect(out.every((part) => part.length <= 80)).toBe(true);
    expect(out.join(' ')).toBe(text);
  });

  it('cuts a sentence longer than a piece at a word', () => {
    const long = Array.from({ length: 60 }, () => 'word').join(' ') + '.';
    expect(pieces(long, 50).every((part) => part.length <= 50)).toBe(true);
  });
});

describe('segments', () => {
  const plan: Plan = {
    intro: '',
    budgetMinutes: 60,
    stages: [
      {
        key: 'A',
        title: 'How tax works',
        short: 'Tax',
        about: 'Book profit, adjusted.',
        after: [],
        steps: [
          step('Book and tax', [
            { type: 'text', title: null, body: 'They differ.', layer: 'gist' },
            { type: 'text', title: null, body: 'Detail.', layer: 'how' },
          ]),
        ],
      },
      {
        key: 'B',
        title: 'Entity',
        short: 'Entity',
        about: 'Form.',
        after: ['A'],
        steps: [
          step('C corp', [{ type: 'text', title: null, body: 'Two layers.', layer: 'gist' }]),
        ],
      },
    ],
  };

  it('reads each topic then its gists, and knows where each topic starts', () => {
    const segments = courseSegments(plan);
    expect(segments.map((segment) => segment.label)).toEqual([
      'Topic 1: How tax works',
      'Book and tax',
      'Topic 2: Entity',
      'C corp',
    ]);
    expect(segments[1].text).toBe('Book and tax. They differ.');
    expect(topicStarts(segments)).toEqual([0, 2]);
  });

  it('reads every concept in full when asked, and the topics still start right', () => {
    const segments = courseSegments(plan, 'full', { gist: 'The gist', how: 'How it works' });
    expect(segments.map((segment) => segment.label)).toEqual([
      'Topic 1: How tax works',
      'Book and tax: The gist',
      'Book and tax: How it works',
      'Topic 2: Entity',
      'C corp: The gist',
    ]);
    expect(segments[2].text).toBe('How it works. Detail.');
    expect(topicStarts(segments)).toEqual([0, 3]);
  });

  it('reads a concept layer by layer, naming each', () => {
    const segments = conceptSegments(plan.stages[0].steps[0], {
      gist: 'The gist',
      how: 'How it works',
    });
    expect(segments).toEqual([
      { label: 'The gist', text: 'Book and tax. They differ.' },
      { label: 'How it works', text: 'How it works. Detail.' },
    ]);
  });
});

describe('bestVoice', () => {
  it('prefers a premium English voice, and never a novelty one', () => {
    const voices = [
      { name: 'Zarvox', lang: 'en-US', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
      { name: 'Ava (Premium)', lang: 'en-US', localService: true },
      { name: 'Thomas', lang: 'fr-FR', localService: true },
    ];
    expect(bestVoice(voices)?.name).toBe('Ava (Premium)');
    expect(bestVoice(voices.slice(0, 2))?.name).toBe('Samantha');
  });
});

describe('audioName', () => {
  it('names a recording by its exact words', () => {
    expect(audioName('Topic 1. Tax.')).toBe(audioName('Topic 1. Tax.'));
    expect(audioName('Topic 1. Tax.')).not.toBe(audioName('Topic 1. Tax!'));
    expect(audioName('Topic 1. Tax.')).toMatch(/^[0-9a-z]+$/);
  });
});
