import { basisBothSides } from './basis';
import { limit382 } from './limit-382';
import { qsbs } from './qsbs';
import type { Play } from './types';

/** Every play a course can name (types.ts says what one is). */
export const PLAYS = {
  'basis-both-sides': basisBothSides,
  'limit-382': limit382,
  qsbs,
} satisfies Record<string, Play>;

export type PlayId = keyof typeof PLAYS;

export const isPlayId = (value: unknown): value is PlayId =>
  typeof value === 'string' && Object.hasOwn(PLAYS, value);
