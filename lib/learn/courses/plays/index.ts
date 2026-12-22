import { assetOrStock } from './asset-or-stock';
import { basisBothSides } from './basis';
import { buyback } from './buyback';
import { controlTest } from './control-test';
import { distribution } from './distribution';
import { dividendsReceived } from './dividends-received';
import { gifts } from './gifts';
import { limit382 } from './limit-382';
import { merger } from './merger';
import { ownerLoan } from './owner-loan';
import { ownershipChange } from './ownership-change';
import { provision } from './provision';
import { qsbs } from './qsbs';
import { sandbox } from './sandbox';
import type { Play } from './types';

/** Every play a course can name (types.ts says what one is), in the order C Corporations meets them. */
export const PLAYS = {
  'control-test': controlTest,
  'basis-both-sides': basisBothSides,
  'dividends-received': dividendsReceived,
  gifts,
  'ownership-change': ownershipChange,
  'limit-382': limit382,
  distribution,
  'owner-loan': ownerLoan,
  buyback,
  qsbs,
  'asset-or-stock': assetOrStock,
  merger,
  provision,
  sandbox,
} satisfies Record<string, Play>;

export type PlayId = keyof typeof PLAYS;

export const isPlayId = (value: unknown): value is PlayId =>
  typeof value === 'string' && Object.hasOwn(PLAYS, value);
