import { readableName, type Source } from '@/lib/sources/types';
import { AskInputError, clip, idPrefixRange, isUuid, MATCHED_SET_CAP, matchedNote, optionalString, type AskContext, type AskRow, type AskSchema, type AskToolResult } from './db';
import { asText, fallbackHref, LISTABLE, listableSource, ownerColumn, sourceWorkspace, viaSelect, viaTitle } from './list-rows';
import { listableShapes, type TableColumn, type TableShape } from './table-info';

/**
 * query_rows: the person's rows in one table that meet a list of conditions
 * (plan #2109.4). It lists them, counts them, or counts them by the values of
 * one column, so "how many applications at each status" or "which
 * applications have no cover letter mark" is one call, not a list_rows read
 * and a count made by eye.
 *
 * Read only, like every lookup. The tables are the ones list_rows reads, and
 * every column named, in a condition, the columns asked for, the order or the
 * grouping, is checked against the table's real columns (listableShapes,
 * lib/ask/table-info.ts) before anything is sent. The query is built with the
 * supabase-js filter methods, never from SQL text, and always carries the
 * owner filter as well as row level security.
 *
 * A condition is parsed into a `Condition` of one of two kinds. `column`
 * compares one of the table's own columns. `linked` (plan #2109.5) keeps the
 * rows that have, or lack, a row of another table linked to them by a foreign
 * key, so "which applications have no answers" is one call:
 *
 * - When this table holds the key (applications.role_id), the condition is
 *   the key column being set or not.
 * - When the other table holds it (application_answers.application_id), the
 *   other table is embedded under an alias, its rows filtered to the person,
 *   and the alias is tested for null: PostgREST's anti-join, and with
 *   `not.is.null` its semi-join. PostgREST embeds only within one schema, so a
 *   link of this kind from another schema is refused with the ones that work.
 */

/** The most rows listed by one call. */
export const QUERY_ROWS_MAX = 200;
const QUERY_ROWS_DEFAULT = 50;
/** Grouping reads the grouped column this many rows to a page, and no more than GROUP_ROWS in all. */
const GROUP_PAGE = 1000;
const GROUP_ROWS = 20000;
/** Characters kept of each column, for each row. open_row reads one row in full. */
const COLUMN_CHARS = 400;
/** The most values one_of takes. */
const ONE_OF_MAX = 100;

export const QUERY_OPS = ['equals', 'not_equals', 'greater', 'less', 'one_of', 'contains', 'empty', 'not_empty'] as const;
export type QueryOp = (typeof QUERY_OPS)[number];

type Scalar = string | number | boolean;

/** The most linked conditions one call takes. */
const LINKED_MAX = 5;

/** A row's own column compared with a value. */
export type ColumnCondition = {
  kind: 'column';
  column: string;
  op: QueryOp;
  /** A scalar for equals, not_equals, greater, less and contains; a list for one_of; absent for empty and not_empty. */
  value: Scalar | Scalar[] | null;
  type: string;
};

/**
 * The row has (present) or lacks a row of `table` linked to it. `holder` says
 * which side holds the key: 'this' when it is this table's column `via`, and
 * 'other' when it is `via` on the other table, which is then embedded as
 * `alias` and filtered to `owner` = `userId`.
 */
export type LinkedCondition = {
  kind: 'linked';
  table: string;
  present: boolean;
  holder: 'this' | 'other';
  via: string;
  alias: string;
  owner: string;
  userId: string;
};

/** One condition a row must meet. */
export type Condition = ColumnCondition | LinkedCondition;

/** How a column's type is treated: as text, as a list, or as anything else. */
function typeKind(type: string): 'text' | 'array' | 'other' {
  if (type.endsWith('[]')) return 'array';
  if (/^(text|character varying|character|citext)\b/.test(type)) return 'text';
  return 'other';
}

function isScalar(value: unknown): value is Scalar {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean';
}

/** A value inside a PostgREST or-filter, quoted so commas, dots and brackets stay part of it. */
function quoted(value: Scalar): string {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** % and _ as themselves in an ilike pattern. */
function likeEscaped(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Names connected apps and Dash guess for a column, read as the column they
 * mean. Each is a name another tool uses for the same value: change_role and
 * save_job take a role's link as posting_url and store it in jd_url, so a
 * client that has seen one asks query_rows for posting_url (20 November: two
 * calls refused in a day, nine in a week). Only names whose value is the very
 * same column belong here; a guess in other units (pay_min against
 * comp_min_cents, in cents) stays refused.
 *
 * Added 25 November from the connector's refused query_rows calls over 45
 * days: an interview's round was asked for as round_number twice, and an
 * application's submitted_at as applied_at and as sent_on; each names the very
 * same value. A stage given to roles (pipeline_stage, status) stays refused,
 * since it lives on another table; a company given to applications (company,
 * company_name) is read through LINKED_COLUMN_FILTERS instead.
 *
 * Added 26 November: a connected app filtered job_search.contacts by `name`,
 * which the table keeps as full_name.
 *
 * Added 30 November: a connected app asked job_search.roles for `url` three
 * times in a day (fitch, blackrock, moodys), the short name for the same
 * posting link posting_url already reads as jd_url.
 */
export const COLUMN_ALIASES: Record<string, Record<string, string>> = {
  'job_search.roles': { posting_url: 'jd_url', url: 'jd_url', description: 'jd_text' },
  'job_search.applications': { applied_at: 'submitted_at', sent_on: 'submitted_at' },
  'job_search.interviews': { round_number: 'round' },
  'job_search.resume_versions': { content: 'text_content' },
  'job_search.contacts': { name: 'full_name' },
  'core.conversation_turns': { content: 'body', text: 'body' },
};

/**
 * A value a client keeps naming for an enum column, with the real value it
 * means. A guess in `where` is refused, not remapped, because it changes which
 * rows come back (checkEnumValue) — but a named synonym is not a guess: it
 * means one of the column's values and nothing else, the way COLUMN_ALIASES is
 * one real column and nothing else. posting_status is open, closed or unknown;
 * a posting the model calls "expired", "removed", "inactive" or "closed" is the
 * one value closed, so query_rows reads it as closed and says so, rather than
 * refusing it a second and third day running (connector calls 8f2b811e and
 * 741e9ecc on 1 December, after migration 0318 named the values and the model
 * still sent "expired"). A value the enum has is never aliased, and a value
 * that is neither is still refused.
 */
export const ENUM_VALUE_ALIASES: Record<string, Record<string, Record<string, string>>> = {
  'job_search.roles': {
    posting_status: { expired: 'closed', removed: 'closed', inactive: 'closed', gone: 'closed', dead: 'closed' },
  },
};

/**
 * A column a client keeps naming for a value that lives on a table this one
 * links to, with the path that reaches it. A `linked` condition tests only
 * whether a linked row is there, not its value, so filtering by the other
 * table's column takes two calls; the error lists this table's columns and
 * then says how to get there. Added 26 November: a connected app filtered
 * job_search.applications by company_id, which is the role's company, not the
 * application's (company_name was refused the same way before).
 */
export const LINKED_COLUMN_HINTS: Record<string, Record<string, string>> = {
  'job_search.applications': {
    company_id:
      "an application's company is its role's: query job_search.roles with company_id for the role ids, then this table with role_id one_of them",
    company_name:
      "an application's company is its role's: find the company id in job_search.companies, query job_search.roles with that company_id for the role ids, then this table with role_id one_of them",
  },
};

/**
 * A column a client names on a table that does not hold it, which a lookup of
 * the linked table turns into a filter this table can take. A client filtering
 * job_search.applications by company_id means the applications whose role is
 * at that company; the hint in LINKED_COLUMN_HINTS (26 November) said to ask
 * the roles first, and connected apps sent company_id again on 5 December. Now
 * the lookup reads the person's roles at that company and filters role_id by
 * them, and the note says so. Only equals and one_of on an id are read this
 * way; any other op still meets the hint.
 *
 * `by` is a first hop, for a name rather than an id. On 7 December a connected
 * app filtered job_search.applications by `company` contains "Fitch", was
 * refused, and spent two more calls finding the roles. A company named that
 * way is read through job_search.companies by name (equals, one_of or
 * contains), then the roles at those companies, then role_id.
 */
type LinkedFilter = { through: string; key: string; column: string; by?: { through: string; column: string } };

const COMPANY_BY_NAME: LinkedFilter = {
  through: 'job_search.roles',
  key: 'role_id',
  column: 'company_id',
  by: { through: 'job_search.companies', column: 'name' },
};

export const LINKED_COLUMN_FILTERS: Record<string, Record<string, LinkedFilter>> = {
  'job_search.applications': {
    company_id: { through: 'job_search.roles', key: 'role_id', column: 'company_id' },
    company: COMPANY_BY_NAME,
    company_name: COMPANY_BY_NAME,
  },
};

/** The ids of the person's rows of `table` that meet one condition on `column`. */
async function ownIdsWhere(
  ctx: AskContext,
  table: string,
  shapes: Map<string, TableShape>,
  column: string,
  op: unknown,
  value: unknown,
  at: number,
): Promise<string[] | null> {
  const columns = new Map((shapes.get(table)?.columns ?? []).map((col) => [col.column, col]));
  const source = listableSource(table);
  if (!columns.has(column) || !source) return null;
  const [condition] = parseConditions([{ column, op, value }], table, columns);
  const [schema] = table.split('.') as [AskSchema, string];
  const client = await ctx.db(schema);
  const { data, error } = await applyCondition(
    client.from(readableName(source)).select('id').eq(ownerColumn(source) as string, ctx.userId),
    condition,
  ).range(0, ONE_OF_MAX);
  if (error) throw new AskInputError(`Condition ${at}: ${table} refused the query: ${error.message}`);
  const ids = ((data ?? []) as { id: string }[]).map((r) => r.id);
  if (ids.length > ONE_OF_MAX) {
    throw new AskInputError(`Condition ${at}: more than ${ONE_OF_MAX} rows of ${table} match; narrow the value.`);
  }
  return ids;
}

/**
 * The where with each LINKED_COLUMN_FILTERS condition replaced by its key
 * filter, read from the person's own rows of the linked table. `none` is set
 * when a condition reaches no linked row, so nothing can match.
 */
async function throughLinked(
  ctx: AskContext,
  table: string,
  raw: unknown,
  shapes: Map<string, TableShape>,
): Promise<{ where: unknown; notes: string[]; none: boolean }> {
  const filters = LINKED_COLUMN_FILTERS[table];
  if (!filters || !Array.isArray(raw)) return { where: raw, notes: [], none: false };
  const notes: string[] = [];
  let none = false;
  const where: unknown[] = [];
  for (const [i, item] of raw.entries()) {
    const c = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const name = typeof c.column === 'string' ? c.column.trim() : '';
    const filter = filters[name];
    const ops = filter?.by ? ['equals', 'one_of', 'contains'] : ['equals', 'one_of'];
    if (!filter || !ops.includes(c.op as string)) {
      where.push(item);
      continue;
    }
    let op: unknown = c.op;
    let value: unknown = c.value;
    let first: string[] | null = null;
    if (filter.by) {
      first = await ownIdsWhere(ctx, filter.by.through, shapes, filter.by.column, c.op, c.value, i + 1);
      if (first === null) {
        where.push(item);
        continue;
      }
      op = 'one_of';
      value = first;
    }
    const ids = first?.length === 0 ? [] : await ownIdsWhere(ctx, filter.through, shapes, filter.column, op, value, i + 1);
    if (ids === null) {
      where.push(item);
      continue;
    }
    const path = filter.by
      ? `${filter.by.through} by ${filter.by.column} (${first!.length} matched) and ${filter.through}`
      : filter.through;
    notes.push(
      `Read ${name} through ${path}, since ${table} keeps no ${name}: ${ids.length} of the person's ${filter.through} rows matched, and ${filter.key} was filtered to ${ids.length === 1 ? 'that one' : 'those'}.`,
    );
    if (ids.length === 0) none = true;
    else where.push({ column: filter.key, op: 'one_of', value: ids });
  }
  return { where, notes, none };
}

/** The column a name means in this table: itself, or the column it is an alias for. */
export function columnName(columns: Map<string, TableColumn>, table: string, name: string): string | null {
  if (columns.has(name)) return name;
  const alias = COLUMN_ALIASES[table]?.[name];
  return alias && columns.has(alias) ? alias : null;
}

/** "Read posting_url as jd_url." for each alias the call named, or null. */
function aliasNote(table: string, columns: Map<string, TableColumn>, input: Record<string, unknown>): string | null {
  const named: unknown[] = [];
  if (Array.isArray(input.columns)) named.push(...input.columns);
  if (Array.isArray(input.where)) for (const c of input.where) named.push((c as { column?: unknown } | null)?.column);
  if (input.order && typeof input.order === 'object') named.push((input.order as { column?: unknown }).column);
  named.push(input.group_by);
  const read = new Map<string, string>();
  for (const name of named) {
    if (typeof name !== 'string') continue;
    const real = columnName(columns, table, name.trim());
    if (real && real !== name.trim()) read.set(name.trim(), real);
  }
  if (read.size === 0) return null;
  return `Read ${[...read].map(([from, to]) => `${from} as ${to}`).join(', ')}: ${table} keeps ${read.size === 1 ? 'that value' : 'those values'} under the second name.`;
}

/** "Read posting_status \"expired\" as closed." for each enum synonym the where named, or null. */
function enumAliasNote(table: string, columns: Map<string, TableColumn>, input: Record<string, unknown>): string | null {
  const aliases = ENUM_VALUE_ALIASES[table];
  if (!aliases || !Array.isArray(input.where)) return null;
  const read = new Set<string>();
  for (const c of input.where) {
    const name = (c as { column?: unknown } | null)?.column;
    if (typeof name !== 'string') continue;
    const real = columnName(columns, table, name.trim());
    const column = real ? columns.get(real) : undefined;
    const map = column ? aliases[column.column] : undefined;
    if (!map) continue;
    const values = (c as { value?: unknown }).value;
    for (const v of Array.isArray(values) ? values : [values]) {
      if (typeof v === 'string' && map[v] && !column!.values?.includes(v)) read.add(`${column!.column} "${v}" as ${map[v]}`);
    }
  }
  return read.size === 0 ? null : `Read ${[...read].join(', ')}: ${table} keeps no such value, and that is the one it means.`;
}

function columnOf(columns: Map<string, TableColumn>, table: string, name: unknown, what: string): TableColumn {
  if (typeof name !== 'string' || !name.trim()) throw new AskInputError(`${what} must name a column.`);
  const real = columnName(columns, table, name.trim());
  const column = real ? columns.get(real) : undefined;
  if (!column) {
    const hint = LINKED_COLUMN_HINTS[table]?.[name.trim()];
    const reach = hint ? ` To filter by ${name.trim()}, ${hint}.` : '';
    throw new AskInputError(`${table} has no column ${name.trim()}.${reach} Its columns: ${[...columns.keys()].join(', ')}.`);
  }
  return column;
}

/**
 * The value an enum condition really filters by. A value the column has is
 * kept. A named synonym (ENUM_VALUE_ALIASES) is read as the one value it means,
 * the way a column alias is read as the one column it means. Any other value is
 * refused before the query runs, named against the ones the column does have,
 * so the model picks a real one rather than meeting a raw "invalid input value
 * for enum" from the database (migration 0318: a connected app filtered
 * posting_status by "expired", which the type does not take, three times in a
 * day). A guess is never remapped, since it would change which rows come back.
 */
function enumValue(table: string, column: TableColumn, where: string, value: Scalar): Scalar {
  if (!column.values || column.values.length === 0) return value;
  if (typeof value === 'string') {
    if (column.values.includes(value)) return value;
    const alias = ENUM_VALUE_ALIASES[table]?.[column.column]?.[value];
    if (alias && column.values.includes(alias)) return alias;
  }
  throw new AskInputError(`${where}: ${column.column} does not have the value "${value}". It takes one of: ${column.values.join(', ')}.`);
}

/**
 * A value an id column can be filtered by: a whole id, or its first 8 or more
 * characters (idPrefixRange). Anything else is refused before the query runs.
 * The database refuses it too, but a count_only query asks for no body, so
 * its refusal came back with no reason: on 3 December 2026 a connected app's
 * one_of over contact ids "39babf60-0000" and "x" failed as "refused the
 * query: " with nothing after it, and on 29 November roles.company_id took a
 * company's slug, "middesk".
 */
function idValue(column: TableColumn, where: string, value: Scalar): Scalar {
  if (column.type !== 'uuid') return value;
  if (typeof value === 'string' && (isUuid(value.trim()) || idPrefixRange(value))) return value;
  throw new AskInputError(
    `${where}: ${column.column} holds ids, and "${value}" is not one. Give a row's id as a lookup returned it, or its first 8 characters; to find a row by its name, filter the name column or use search.`,
  );
}

/** The conditions as given, checked against the table's columns. */
export function parseConditions(raw: unknown, table: string, columns: Map<string, TableColumn>): ColumnCondition[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new AskInputError('where must be a list of conditions.');
  return raw.map((item, i): ColumnCondition => {
    if (!item || typeof item !== 'object') throw new AskInputError(`Condition ${i + 1} must be an object.`);
    const c = item as Record<string, unknown>;
    const column = columnOf(columns, table, c.column, `Condition ${i + 1}`);
    const op = c.op as QueryOp;
    if (!QUERY_OPS.includes(op)) throw new AskInputError(`Condition ${i + 1} needs op, one of ${QUERY_OPS.join(', ')}.`);
    const base = { kind: 'column' as const, column: column.column, op, type: column.type };
    if (op === 'empty' || op === 'not_empty') return { ...base, value: null };
    if (op === 'one_of') {
      const values = c.value;
      if (!Array.isArray(values) || values.length === 0 || values.length > ONE_OF_MAX || !values.every(isScalar)) {
        throw new AskInputError(`Condition ${i + 1} (one_of) needs value as a list of 1 to ${ONE_OF_MAX} values.`);
      }
      const resolved = values.map((value) => idValue(column, `Condition ${i + 1} (one_of)`, enumValue(table, column, `Condition ${i + 1} (one_of)`, value)));
      return { ...base, value: [...new Set(resolved)] };
    }
    if (!isScalar(c.value)) {
      throw new AskInputError(`Condition ${i + 1} (${op}) needs a value. For a column with nothing in it, use empty.`);
    }
    if (op === 'contains' && typeKind(column.type) === 'other') {
      // Name the columns contains does work on, so a content search retries on
      // the right one. "Use equals or one_of" cannot serve a substring search:
      // a connected app searched learn.courses for "1099" in digest and steps
      // (both jsonb) on 14 December (connector calls 0693ca3a, 5f62fa97), where
      // title, about and goal hold the text. jsonb holds built content this
      // query cannot search by substring.
      const open = [...columns.values()].filter((c) => typeKind(c.type) !== 'other').map((c) => c.column);
      const where = open.length ? ` Here contains works on ${open.join(', ')}.` : '';
      throw new AskInputError(
        `contains works on text and list columns; ${column.column} is ${column.type}.${where} For an exact match use equals or one_of.`,
      );
    }
    return { ...base, value: idValue(column, `Condition ${i + 1} (${op})`, enumValue(table, column, `Condition ${i + 1} (${op})`, c.value)) };
  });
}

/** One way a row of `table` can be linked to a row of another. */
type Link = { other: string; holder: 'this' | 'other'; via: string };

/**
 * Every link between `table` and the readable tables in `open`: the keys this
 * table holds, then the keys other tables hold that point at it. A table that
 * points at itself (a parent_id) is listed once, as the other side, since
 * "has a parent" is already the key column being set.
 */
function linksOf(table: string, shapes: Map<string, TableShape>, open: ReadonlySet<string>): Link[] {
  const holds: Link[] = (shapes.get(table)?.links ?? [])
    .filter((l) => open.has(l.table) && l.table !== table)
    .map((l) => ({ other: l.table, holder: 'this', via: l.column }));
  const heldBy: Link[] = [...shapes]
    .filter(([name]) => open.has(name))
    .flatMap(([name, s]) =>
      s.links.filter((l) => l.table === table).map((l) => ({ other: name, holder: 'other' as const, via: l.column })),
    );
  return [...holds, ...heldBy];
}

function linkWords(links: readonly Link[]): string {
  if (links.length === 0) return 'none';
  return links.map((l) => `${l.other} via ${l.via}`).join(', ');
}

/**
 * The linked conditions as given: each names a readable table linked to this
 * one, whether a linked row must be there, and, where the two tables are
 * linked more than one way, the key column to follow.
 */
export function parseLinked(
  raw: unknown,
  table: string,
  shapes: Map<string, TableShape>,
  open: ReadonlySet<string>,
  userId: string,
): LinkedCondition[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new AskInputError('linked must be a list of conditions.');
  if (raw.length > LINKED_MAX) throw new AskInputError(`Give at most ${LINKED_MAX} linked conditions.`);
  const links = linksOf(table, shapes, open);
  const schema = table.split('.')[0];
  return raw.map((item, i): LinkedCondition => {
    if (!item || typeof item !== 'object') throw new AskInputError(`Linked condition ${i + 1} must be an object.`);
    const c = item as Record<string, unknown>;
    const other = typeof c.table === 'string' ? c.table.trim() : '';
    if (typeof c.present !== 'boolean') {
      throw new AskInputError(
        `Linked condition ${i + 1} needs present: true for rows that have a linked row, false for rows that have none.`,
      );
    }
    const via = typeof c.via === 'string' && c.via.trim() ? c.via.trim() : null;
    const found = links.filter((l) => l.other === other && (!via || l.via === via));
    if (found.length === 0) {
      const what = other
        ? `${table} is not linked to ${other}${via ? ` via ${via}` : ''}.`
        : `Linked condition ${i + 1} needs a table.`;
      throw new AskInputError(`${what} Its links: ${linkWords(links)}.`);
    }
    if (found.length > 1) {
      throw new AskInputError(
        `${table} is linked to ${other} more than one way; give via, one of: ${found.map((l) => l.via).join(', ')}.`,
      );
    }
    const link = found[0];
    if (link.holder === 'other' && other.split('.')[0] !== schema) {
      const usable = links.filter((l) => l.holder === 'this' || l.other.split('.')[0] === schema);
      throw new AskInputError(
        `${other} is in another schema, and a query can only follow its link to ${table} within one. Query ${other} instead, or use one of: ${linkWords(usable)}.`,
      );
    }
    const source = listableSource(other);
    return {
      kind: 'linked',
      table: other,
      present: c.present,
      holder: link.holder,
      via: link.via,
      alias: `linked_${i}`,
      owner: (source && ownerColumn(source)) ?? 'user_id',
      userId,
    };
  });
}

/** The embeds that linked conditions on keys held by other tables add to a select. */
export function linkedEmbeds(conditions: readonly Condition[]): string[] {
  return conditions
    .filter((c): c is LinkedCondition => c.kind === 'linked' && c.holder === 'other')
    .map((c) => `${c.alias}:${c.table.split('.')[1]}!${c.via}(${c.via})`);
}

/**
 * The supabase-js filter methods a condition uses. Typed loosely, since the
 * builder's own types follow a schema this code does not have.
 */
type Filterable<Q> = {
  eq(column: string, value: unknown): Q;
  neq(column: string, value: unknown): Q;
  gt(column: string, value: unknown): Q;
  gte(column: string, value: unknown): Q;
  lte(column: string, value: unknown): Q;
  lt(column: string, value: unknown): Q;
  in(column: string, values: readonly unknown[]): Q;
  is(column: string, value: null): Q;
  not(column: string, operator: string, value: unknown): Q;
  ilike(column: string, pattern: string): Q;
  contains(column: string, value: unknown): Q;
  or(filters: string): Q;
};

export function applyCondition<Q extends Filterable<Q>>(query: Q, c: Condition): Q {
  if (c.kind === 'linked') {
    if (c.holder === 'this') return c.present ? query.not(c.via, 'is', null) : query.is(c.via, null);
    // Only the person's own linked rows count, as row level security also says.
    const own = query.eq(`${c.alias}.${c.owner}`, c.userId);
    return c.present ? own.not(c.alias, 'is', null) : own.is(c.alias, null);
  }
  const kind = typeKind(c.type);
  const col = c.column;
  switch (c.op) {
    case 'equals': {
      // An id cut to its first 8 characters reads as the ids it starts.
      const range = c.type === 'uuid' && typeof c.value === 'string' ? idPrefixRange(c.value) : null;
      return range ? query.gte(col, range[0]).lte(col, range[1]) : query.eq(col, c.value);
    }
    case 'not_equals':
      // A row with nothing in the column is not equal to the value either;
      // SQL's <> alone would leave it out.
      return query.or(`${col}.is.null,${col}.neq.${quoted(c.value as Scalar)}`);
    case 'greater':
      return query.gt(col, c.value);
    case 'less':
      return query.lt(col, c.value);
    case 'one_of': {
      const values = c.value as Scalar[];
      const ranges = c.type === 'uuid' ? values.map((v) => (typeof v === 'string' ? idPrefixRange(v) : null)) : [];
      if (!ranges.some(Boolean)) return query.in(col, values);
      return query.or(
        values
          .map((v, i) => {
            const range = ranges[i];
            return range ? `and(${col}.gte.${range[0]},${col}.lte.${range[1]})` : `${col}.eq.${quoted(v)}`;
          })
          .join(','),
      );
    }
    case 'contains':
      return kind === 'array' ? query.contains(col, [c.value]) : query.ilike(col, `%${likeEscaped(String(c.value))}%`);
    case 'empty':
      if (kind === 'text') return query.or(`${col}.is.null,${col}.eq.""`);
      if (kind === 'array') return query.or(`${col}.is.null,${col}.eq.{}`);
      return query.is(col, null);
    case 'not_empty': {
      const set = query.not(col, 'is', null);
      if (kind === 'text') return set.neq(col, '');
      if (kind === 'array') return set.neq(col, '{}');
      return set;
    }
  }
}

function limitOf(input: Record<string, unknown>): number {
  const raw = typeof input.limit === 'number' && Number.isFinite(input.limit) ? Math.floor(input.limit) : QUERY_ROWS_DEFAULT;
  return Math.min(Math.max(raw, 1), QUERY_ROWS_MAX);
}

/** How a grouped value is keyed and shown: null stays null, anything not text as JSON. */
function groupValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (isScalar(value)) return value;
  return JSON.stringify(value);
}

function describe(conditions: Condition[]): string {
  if (conditions.length === 0) return 'all their rows';
  const words: Record<QueryOp, string> = {
    equals: '=',
    not_equals: '≠',
    greater: '>',
    less: '<',
    one_of: 'one of',
    contains: 'contains',
    empty: 'is empty',
    not_empty: 'is not empty',
  };
  return `rows where ${conditions
    .map((c) =>
      c.kind === 'linked'
        ? `${c.present ? 'a' : 'no'} ${c.table} row is linked (via ${c.via})`
        : [c.column, words[c.op], c.value === null ? null : JSON.stringify(c.value)].filter(Boolean).join(' '),
    )
    .join(' and ')}`;
}

export async function queryRowsLookup(ctx: AskContext, input: Record<string, unknown>): Promise<AskToolResult> {
  const table = optionalString(input, 'table');
  if (!table) throw new AskInputError('Give the table to query.');
  const source = listableSource(table);
  if (!source) throw new AskInputError(`${table} is not a table Dash can read. table_info lists them.`);
  const workspace = sourceWorkspace(source);
  if (workspace && !ctx.enabledModules.includes(workspace)) {
    throw new AskInputError(`${table} is in a workspace that is switched off, so it cannot be read.`);
  }

  const shapes = await listableShapes(ctx);
  const columns = new Map((shapes.get(table)?.columns ?? []).map((c) => [c.column, c]));
  if (columns.size === 0) throw new Error(`${table}: no columns came back from ask_table_columns`);

  const through = await throughLinked(ctx, table, input.where, shapes);
  const result = await queried(ctx, input, table, source, shapes, columns, through.where, through.none);
  if (!result.ok || through.notes.length === 0) return result;
  return { ...result, note: [...through.notes, result.note].filter(Boolean).join(' ') };
}

async function queried(
  ctx: AskContext,
  input: Record<string, unknown>,
  table: string,
  source: Source,
  shapes: Map<string, TableShape>,
  columns: Map<string, TableColumn>,
  where: unknown,
  none: boolean,
): Promise<AskToolResult> {
  const open = new Set(
    LISTABLE.filter((s) => {
      const w = sourceWorkspace(s);
      return !w || ctx.enabledModules.includes(w);
    }).map((s) => s.table),
  );
  const conditions: Condition[] = [
    ...parseConditions(where, table, columns),
    ...parseLinked(input.linked, table, shapes, open, ctx.userId),
  ];
  const embeds = linkedEmbeds(conditions);
  const groupBy = input.group_by === undefined || input.group_by === null ? null : columnOf(columns, table, input.group_by, 'group_by');
  const countOnly = input.count_only === true;
  if (groupBy && countOnly) throw new AskInputError('Give group_by or count_only, not both: group_by already counts.');
  if (none) {
    return {
      ok: true,
      rows: [],
      totals: groupBy ? { matched: 0, shown: 0, group_by: groupBy.column, groups: [] } : { matched: 0, shown: 0 },
      note: `Nothing in ${table} can match, so none was read.`,
    };
  }

  const [schema, name] = table.split('.') as [AskSchema, string];
  const owner = ownerColumn(source) as string;
  const client = await ctx.db(schema);
  const scoped = (select: string, options?: { count: 'exact'; head?: boolean }) => {
    let query = client.from(readableName(source)).select([select, ...embeds].join(', '), options).eq(owner, ctx.userId);
    for (const c of conditions) query = applyCondition(query, c);
    return query;
  };
  const what = describe(conditions);
  // Every matched row's ref, for the set a write can name (plan #2472.1).
  const refColumn = source.ref ?? 'id';
  const allRefs: RefsPage = () => scoped(refColumn).order(refColumn).range(0, MATCHED_SET_CAP - 1);

  if (countOnly) {
    const { count, error } = await scoped(owner, { count: 'exact', head: true });
    if (error) throw new AskInputError(`${table} refused the query: ${error.message}`);
    const matched = count ?? 0;
    return {
      ok: true,
      rows: [],
      totals: { matched, shown: 0 },
      note: `Counted ${what} in ${table}: ${matched} matched, listing none (count_only).`,
      matchedSet: await setOf(table, refColumn, matched, null, allRefs),
    };
  }

  if (groupBy) {
    // Pages are cut from one order, so the tie-break has to be unique or a
    // row could fall between two pages.
    const unique = source.ref ?? (columns.has('id') ? 'id' : owner);
    return groupedCount(table, groupBy.column, what, (from, count) =>
      scoped(groupBy.column, count ? { count: 'exact' } : undefined)
        .order(groupBy.column)
        .order(unique)
        .range(from, from + GROUP_PAGE - 1),
    );
  }

  return listed(
    table,
    source,
    columns,
    input,
    what,
    (select, order, ascending, limit) =>
      scoped(select, { count: 'exact' }).order(order, { ascending, nullsFirst: false }).range(0, limit - 1),
    allRefs,
  );
}

type Page = PromiseLike<{ data: unknown; error: { message: string } | null; count?: number | null }>;
/** The refs of the rows that match, up to MATCHED_SET_CAP. */
type RefsPage = () => Page;

/**
 * Every row that matched, as the set runDash names: the refs already read
 * when the listing holds them all, otherwise read once more, and none when
 * more than MATCHED_SET_CAP matched, since a change could not take them.
 */
async function setOf(
  table: string,
  refColumn: string,
  matched: number,
  listed: string[] | null,
  refs: RefsPage,
): Promise<{ table: string; refs: string[]; matched: number }> {
  if (matched === 0 || matched > MATCHED_SET_CAP) return { table, refs: [], matched };
  if (listed && listed.length >= matched) return { table, refs: listed, matched };
  const { data, error } = await refs();
  if (error) throw new AskInputError(`${table} refused the query: ${error.message}`);
  const read = ((data ?? []) as Record<string, unknown>[]).map((row) => String(row[refColumn] ?? ''));
  // Rows added or removed between the count and this read: the read is the set.
  return { table, refs: read, matched: read.length < MATCHED_SET_CAP ? read.length : matched };
}

/** The rows counted by the values of one column, most common first, read a page at a time. */
async function groupedCount(
  table: string,
  column: string,
  what: string,
  page: (from: number, count: boolean) => Page,
): Promise<AskToolResult> {
  const counts = new Map<string, { value: string | number | boolean | null; count: number }>();
  let read = 0;
  let total = 0;
  for (;;) {
    const result = await page(read, read === 0);
    if (result.error) throw new AskInputError(`${table} refused the query: ${result.error.message}`);
    const rows = (result.data ?? []) as Record<string, unknown>[];
    if (read === 0) total = Math.max(result.count ?? rows.length, rows.length);
    for (const row of rows) {
      const value = groupValue(row[column]);
      const key = JSON.stringify(value);
      const entry = counts.get(key) ?? { value, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
    read += rows.length;
    if (rows.length === 0 || read >= total || read >= GROUP_ROWS) break;
  }
  const groups = [...counts.values()].sort((a, b) => b.count - a.count);
  const partial = read < total;
  const counted = partial ? `, counting the first ${read} into groups` : '';
  return {
    ok: true,
    rows: [],
    totals: { matched: total, shown: 0, group_by: column, groups },
    note: `Counted ${what} in ${table} by ${column}: ${total} matched${counted}, in ${groups.length} groups; listing none. A null value is the group of rows with nothing in ${column}.`,
  };
}

/** The rows that match, in the order asked, up to the limit, with the number that matched. */
async function listed(
  table: string,
  source: Source,
  columns: Map<string, TableColumn>,
  input: Record<string, unknown>,
  what: string,
  page: (select: string, order: string, ascending: boolean, limit: number) => Page,
  refs: RefsPage,
): Promise<AskToolResult> {
  const limit = limitOf(input);
  const refColumn = source.ref ?? 'id';

  let asked: string[];
  // Columns asked for that the table does not have. Connected apps guess
  // names (posting_url, content, notes) next to real ones; a guess only
  // changes what is shown, so it is left out and named, and the rows still
  // come back. Only when every name is a guess is the call refused.
  let unknown: string[] = [];
  if (input.columns === undefined || input.columns === null) {
    asked = [...source.search, ...(source.facts ?? [])].filter((c) => columns.has(c));
  } else {
    if (!Array.isArray(input.columns)) throw new AskInputError('columns must be a list of column names.');
    const names = input.columns.map((c) => (typeof c === 'string' ? c.trim() : c));
    const guessed = (c: unknown): c is string => typeof c === 'string' && c !== '' && !columnName(columns, table, c);
    unknown = names.filter(guessed);
    const known = names.filter((c) => !guessed(c));
    if (known.length === 0 && unknown.length > 0) columnOf(columns, table, unknown[0], 'Each of columns');
    asked = [...new Set(known.map((c) => columnOf(columns, table, c, 'Each of columns').column))];
  }

  const orderIn = input.order && typeof input.order === 'object' ? (input.order as Record<string, unknown>) : null;
  const orderColumn = orderIn ? columnOf(columns, table, orderIn.column, 'order').column : (source.newest ?? 'created_at');
  const ascending = orderIn?.ascending === true;

  const plain = [...new Set([refColumn, ...(columns.has('id') ? ['id'] : []), source.title, ...asked])];
  const select = source.titleVia ? [...plain, viaSelect(source.titleVia)] : plain;

  const { data, error, count } = await page(select.join(', '), orderColumn, ascending, limit);
  if (error) throw new AskInputError(`${table} refused the query: ${error.message}`);
  const found = (data ?? []) as unknown as Record<string, unknown>[];
  const matched = Math.max(count ?? found.length, found.length);

  const rows: AskRow[] = found.map((row) => {
    const canonical = String(row[refColumn] ?? row.id ?? '');
    const title = (source.titleVia ? viaTitle(row, source.titleVia) : null) ?? asText(row[source.title]) ?? canonical;
    const detail: Record<string, string | null> = {};
    for (const column of asked) if (column !== source.title) detail[column] = clip(asText(row[column]), COLUMN_CHARS);
    return {
      table,
      ref: canonical,
      title: clip(title, 200) ?? canonical,
      href: source.href ? source.href(canonical) : fallbackHref(source),
      detail,
    };
  });

  const order = `${orderColumn} ${ascending ? 'ascending' : 'descending'}`;
  const notes = [
    `Read ${what} in ${table}, by ${order}: ${matchedNote(matched, rows.length)}.`,
    aliasNote(table, columns, input),
    enumAliasNote(table, columns, input),
    unknown.length > 0
      ? `Left out ${unknown.join(', ')}: ${table} has no column of ${unknown.length === 1 ? 'that name' : 'those names'}. Its columns: ${[...columns.keys()].join(', ')}.`
      : null,
    source.note ? `About this table: ${source.note}` : null,
  ].filter(Boolean);
  const listedRefs = found.map((row) => String(row[refColumn] ?? row.id ?? ''));
  return {
    ok: true,
    rows,
    totals: { matched, shown: rows.length },
    note: notes.join(' '),
    matchedSet: await setOf(table, refColumn, matched, listedRefs, refs),
  };
}
