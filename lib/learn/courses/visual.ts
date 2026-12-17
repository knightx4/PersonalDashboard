/**
 * A concept's picture (docs/LEARN-DIGEST-SPEC.md, "A picture at the top"): a
 * row or two of symbols, each with a short label, joined by signs such as an
 * arrow, a plus or a question mark, and a caption under them. It gives the
 * idea at a glance before any words: cash or accrual, price plus costs less
 * depreciation, a loss carried into later years. Drawn by
 * app/learn/courses/[id]/l/[key]/concept-visual.tsx.
 */

/** The symbols a picture may use, each a lucide icon of that name. */
export const VISUAL_ICONS = [
  'ArrowDownUp',
  'Ban',
  'Banknote',
  'BookOpen',
  'Building',
  'Building2',
  'CalendarClock',
  'CalendarDays',
  'CalendarRange',
  'Calculator',
  'CircleMinus',
  'CirclePlus',
  'Coins',
  'FileText',
  'Flame',
  'FlaskConical',
  'Gauge',
  'Gavel',
  'Globe',
  'Handshake',
  'Hourglass',
  'Landmark',
  'Layers',
  'Lightbulb',
  'MapPin',
  'Percent',
  'PiggyBank',
  'Receipt',
  'Repeat',
  'Rocket',
  'Scale',
  'Scissors',
  'ScrollText',
  'Server',
  'ShieldCheck',
  'Store',
  'Tag',
  'TrendingDown',
  'TrendingUp',
  'Undo2',
  'User',
  'Users',
  'Wrench',
  'Zap',
] as const;
export type VisualIcon = (typeof VISUAL_ICONS)[number];

/** The signs between symbols. */
export const VISUAL_JOINS = ['→', '+', '−', '=', 'or', 'vs', '?'] as const;
export type VisualJoin = (typeof VISUAL_JOINS)[number];

export type VisualPart = { icon: VisualIcon; label: string } | { join: VisualJoin };
export type Visual = { rows: VisualPart[][]; caption: string };

const LABEL_MAX = 34;
const PARTS_MAX = 7;
const ROWS_MAX = 3;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Read a picture a session wrote, listing every problem with it. */
export function readVisual(
  raw: unknown,
  where: string,
): { visual: Visual | null; problems: string[] } {
  const problems: string[] = [];
  if (!isObject(raw)) return { visual: null, problems: [`${where} picture is not an object.`] };
  const rowsIn = Array.isArray(raw.rows) ? raw.rows : [];
  if (rowsIn.length === 0 || rowsIn.length > ROWS_MAX)
    problems.push(`${where} picture needs 1 to ${ROWS_MAX} rows.`);
  const rows = rowsIn.map((row, r) => {
    const parts = Array.isArray(row) ? row : [];
    if (parts.length === 0 || parts.length > PARTS_MAX)
      problems.push(`${where} picture row ${r + 1} needs 1 to ${PARTS_MAX} parts.`);
    return parts.flatMap((part, p): VisualPart[] => {
      const spot = `${where} picture row ${r + 1} part ${p + 1}`;
      if (!isObject(part)) {
        problems.push(`${spot} is not an object.`);
        return [];
      }
      if (typeof part.join === 'string') {
        if (!(VISUAL_JOINS as readonly string[]).includes(part.join)) {
          problems.push(`${spot} joins with ${part.join}; use one of ${VISUAL_JOINS.join(' ')}.`);
          return [];
        }
        return [{ join: part.join as VisualJoin }];
      }
      const icon = typeof part.icon === 'string' ? part.icon : '';
      const label = typeof part.label === 'string' ? part.label.trim() : '';
      if (!(VISUAL_ICONS as readonly string[]).includes(icon))
        problems.push(
          `${spot} names the symbol ${icon || 'nothing'}, which the picture cannot draw.`,
        );
      if (!label) problems.push(`${spot} has no label.`);
      if (label.length > LABEL_MAX)
        problems.push(`${spot} label runs ${label.length} characters; keep it to ${LABEL_MAX}.`);
      if (label.includes('—')) problems.push(`${spot} label has an em dash.`);
      return [{ icon: icon as VisualIcon, label }];
    });
  });
  const caption = typeof raw.caption === 'string' ? raw.caption.trim() : '';
  if (caption.includes('—')) problems.push(`${where} picture caption has an em dash.`);
  return { visual: problems.length > 0 ? null : { rows, caption }, problems };
}
