-- The Level 4 list in a table of its own.
--
-- Learn 0199 kept each article's place on the list in three columns of
-- learn.area_check_articles. Writing them for ten thousand rows timed out on
-- its first real run (07:47 UTC, 11 December 2026): every row rewritten is a
-- new entry in that table's vector index. The list now lives in
-- learn.vital_list, one small row per article, replaced whole each time the
-- list is read, and the three columns go. Their values are moved first, so
-- nothing is lost.
--
--   learn.vital_list
--       article_id  the article in area_check_articles
--       section     the Level 4 headings it sits under, outermost first,
--                   joined with " > " ("People > Writers > Ancient")
--       ord         its position on the list across the section pages
--       listed_at   when the list was read
--
-- Shared reference data with no user_id, like the article table; the
-- statements below touch no person's rows.

set search_path = learn, public, extensions;

create table if not exists learn.vital_list (
  article_id uuid primary key references learn.area_check_articles (id) on delete cascade,
  section text not null,
  ord integer,
  listed_at timestamptz not null default now(),
  constraint vital_list_section_ck check (btrim(section) <> '')
);

create index if not exists vital_list_section_idx on learn.vital_list (section text_pattern_ops, ord);

alter table learn.vital_list enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'learn' and tablename = 'vital_list' and policyname = 'vital_list_select'
  ) then
    create policy vital_list_select on learn.vital_list for select to authenticated using (true);
  end if;
end;
$$;

revoke all on learn.vital_list from anon, authenticated;
grant select on learn.vital_list to authenticated;
grant all on learn.vital_list to service_role;

comment on table learn.vital_list is
  'Wikipedia''s Level 4 vital articles list: where each article sits on it and in what order, replaced whole when the list is read (learn 0201).';

-- What 0199 placed, before its columns go.
do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'learn' and table_name = 'area_check_articles' and column_name = 'vital_section'
  ) then
    execute $move$
      insert into learn.vital_list (article_id, section, ord, listed_at)
      select id, vital_section, vital_order, coalesce(vital_listed_at, created_at)
        from learn.area_check_articles
       where vital_section is not null
      on conflict (article_id) do nothing
    $move$;
  end if;
end;
$$;

drop index if exists learn.area_check_articles_vital_idx;
alter table learn.area_check_articles drop column if exists vital_section;
alter table learn.area_check_articles drop column if exists vital_order;
alter table learn.area_check_articles drop column if exists vital_listed_at;

create or replace function learn.vital_progress()
returns table (section text, total integer, read integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select split_part(l.section, ' > ', 1) as section,
         count(*)::integer as total,
         count(r.article_id)::integer as read
    from learn.vital_list l
    left join learn.vital_reads r
      on r.article_id = l.article_id and r.user_id = (select auth.uid())
   group by 1
   order by min(coalesce(l.ord, 2147483647)), 1
$$;

revoke all on function learn.vital_progress() from public, anon;
grant execute on function learn.vital_progress() to authenticated, service_role;

-- The whole list, as the import parsed it: a JSON array of {title, section}
-- in list order. Adds any title not held yet at level 4, then replaces the
-- list. Returns how many were listed, how many articles were new, and how
-- many rows the list now holds.
drop function if exists learn.set_vital_list(jsonb);

create function learn.set_vital_list(p_articles jsonb)
returns table (listed integer, added integer, kept integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_listed integer;
  v_added integer;
  v_kept integer;
begin
  if jsonb_typeof(p_articles) is distinct from 'array' then
    raise exception 'set_vital_list takes a JSON array of {title, section}';
  end if;

  v_listed := jsonb_array_length(p_articles);

  insert into learn.area_check_articles (title, section, level)
  select v.title, v.section, 4
    from (
      select distinct on (lower(btrim(e->>'title'))) btrim(e->>'title') as title, btrim(e->>'section') as section
        from jsonb_array_elements(p_articles) as e
       where btrim(coalesce(e->>'title', '')) <> '' and btrim(coalesce(e->>'section', '')) <> ''
    ) v
   where not exists (
     select 1 from learn.area_check_articles a where lower(a.title) = lower(v.title)
   )
  on conflict (title) do nothing;
  get diagnostics v_added = row_count;

  delete from learn.vital_list;

  insert into learn.vital_list (article_id, section, ord, listed_at)
  select distinct on (a.id) a.id, v.section, v.ord, now()
    from (
      select btrim(e->>'title') as title, btrim(e->>'section') as section, ord::integer as ord
        from jsonb_array_elements(p_articles) with ordinality as t(e, ord)
       where btrim(coalesce(e->>'section', '')) <> ''
    ) v
    join learn.area_check_articles a on lower(a.title) = lower(v.title)
   order by a.id, v.ord;
  get diagnostics v_kept = row_count;

  return query select v_listed, v_added, v_kept;
end;
$$;

revoke all on function learn.set_vital_list(jsonb) from public, anon, authenticated;
grant execute on function learn.set_vital_list(jsonb) to service_role;

-- The clock from 0199, now asking the new table when the list was last read.
do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net')
  then
    raise notice 'pg_cron/pg_net not available here -- skipping the vital list schedule. Expected on the local test database.';
    return;
  end if;

  execute 'create extension if not exists pg_cron';
  execute 'create extension if not exists pg_net';

  execute $unschedule$
    select cron.unschedule(jobid) from cron.job where jobname = 'vital-list-tick'
  $unschedule$;

  execute $schedule$
    select cron.schedule(
      'vital-list-tick',
      '47 * * * *',
      $job$
        select net.http_post(
          url := (
            select decrypted_secret from vault.decrypted_secrets where name = 'app_origin'
          ) || '/api/cron/vital-list',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (
              select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'
            )
          ),
          body := '{}'::jsonb,
          timeout_milliseconds := 295000
        )
        where not exists (
          select 1 from learn.vital_list
           where listed_at > now() - interval '7 days' and ord is not null
        )
      $job$
    )
  $schedule$;
end;
$$;
