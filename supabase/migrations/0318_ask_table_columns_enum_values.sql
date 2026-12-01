-- Enum columns report their allowed values, so Dash stops guessing them.
--
-- ask_table_columns (migration 0243) returns each column's name, type and
-- nullability for Dash's table_info lookup. A column of an enum type gave the
-- type name but not the values it takes, so a connected app filtered
-- job_search.roles by posting_status = "expired" (not a value; the type takes
-- open, closed, unknown) and the query failed three times in a day with a raw
-- "invalid input value for enum" from the database.
--
-- Each column now carries "values": the enum's labels in sort order for an
-- enum column, null for every other. table_info shows them, and query_rows
-- refuses a value the enum does not have before the query runs, naming the
-- ones it does (lib/ask/query.ts). The field is additive; a reader that does
-- not know it is unaffected.

create or replace function public.ask_table_columns(p_tables text[])
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  with listed as (
    select c.oid, n.nspname || '.' || c.relname as name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname || '.' || c.relname = any (p_tables)
      and c.relkind in ('r', 'p')
      and has_table_privilege(c.oid, 'select')
  ),
  cols as (
    select l.name as "table", a.attname::text as "column",
           format_type(a.atttypid, a.atttypmod) as type,
           not a.attnotnull as nullable,
           (select jsonb_agg(e.enumlabel order by e.enumsortorder)
              from pg_enum e where e.enumtypid = a.atttypid) as values
    from listed l
    join pg_attribute a on a.attrelid = l.oid and a.attnum > 0 and not a.attisdropped
    order by l.name, a.attnum
  ),
  links as (
    select l.name as "table", a.attname::text as "column",
           r.name as ref_table, ra.attname::text as ref_column
    from pg_constraint k
    join listed l on l.oid = k.conrelid
    join listed r on r.oid = k.confrelid
    cross join lateral unnest(k.conkey, k.confkey) as u(attnum, refnum)
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = u.attnum
    join pg_attribute ra on ra.attrelid = k.confrelid and ra.attnum = u.refnum
    where k.contype = 'f'
    order by l.name, a.attname
  )
  select jsonb_build_object(
    'columns', coalesce((select jsonb_agg(to_jsonb(cols)) from cols), '[]'::jsonb),
    'links', coalesce((select jsonb_agg(to_jsonb(links)) from links), '[]'::jsonb)
  );
$$;

revoke all on function public.ask_table_columns(text[]) from public, anon;
grant execute on function public.ask_table_columns(text[]) to authenticated, service_role;

comment on function public.ask_table_columns(text[]) is
  'Columns (with enum values) and foreign keys between the listed tables the caller may select from, for Dash''s table_info lookup.';
