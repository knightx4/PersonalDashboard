-- Vital articles: Wikipedia's Level 4 list as something to read through.
--
-- learn.area_check_articles already holds the ten thousand Level 4 articles
-- (learn 0125), but as topics for Idea Space: a Level 3 article keeps the
-- heading it had on the Level 3 page, and nothing records the order the list
-- gives them. The Vital articles page (/learn/vital) draws the Level 4 list
-- as Wikipedia files it, so each row gains its place on that list:
--
--   vital_section  the Level 4 headings it sits under, outermost first,
--                  joined with " > " ("People > Writers > Ancient"). Null for
--                  an article no longer on the list.
--   vital_order    its position on the list, counted across all eleven
--                  section pages, so a group reads in Wikipedia's order.
--
--   vital_listed_at  when the list was last read with it on it.
--
-- All three are written by learn.set_vital_list(), called with the whole
-- list by /api/cron/vital-list (lib/learn/vital/refresh.ts) on the clock at
-- the end of this file. Its first call fills them for every article, Level 3
-- ones included; until then the Level 4 rows show under their own section.
--
--   learn.vital_reads
--       One row per article the person has marked read. Unmarking deletes
--       the row: a mark is a fact they can take back, not a history.
--
-- area_check_articles is shared reference data with no user_id, so the
-- backfill below writes no one's rows.

set search_path = learn, public, extensions;

alter table learn.area_check_articles add column if not exists vital_section text;
alter table learn.area_check_articles add column if not exists vital_order integer;
alter table learn.area_check_articles add column if not exists vital_listed_at timestamptz;

update learn.area_check_articles
   set vital_section = section
 where level = 4 and vital_section is null;

create index if not exists area_check_articles_vital_idx
  on learn.area_check_articles (vital_section, vital_order)
  where vital_section is not null;

comment on column learn.area_check_articles.vital_section is
  'The Level 4 vital articles headings the article sits under, joined with " > "; null when it is not on the Level 4 list.';
comment on column learn.area_check_articles.vital_order is
  'Position on the Level 4 list across its eleven section pages; null until the list has been read.';
comment on column learn.area_check_articles.vital_listed_at is
  'When the Level 4 list was last read with this article on it; the vital-list clock reads it again after a week.';

create table if not exists learn.vital_reads (
  -- Its own id, which is how Dash's lookups name a row; the key is the pair.
  id uuid not null default gen_random_uuid() unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references learn.area_check_articles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index if not exists vital_reads_user_read_at_idx on learn.vital_reads (user_id, read_at desc);

alter table learn.vital_reads enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'learn' and tablename = 'vital_reads' and policyname = 'vital_reads_own'
  ) then
    create policy vital_reads_own on learn.vital_reads for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;
end;
$$;

revoke all on learn.vital_reads from anon, authenticated;
grant select, insert, delete on learn.vital_reads to authenticated;
grant select, insert, update, delete on learn.vital_reads to service_role;

comment on table learn.vital_reads is
  'The Level 4 vital articles the person has marked read on /learn/vital, one row each.';

-- Read and total per top-level section, for the caller. One call instead of
-- paging ten thousand rows to count them.
create or replace function learn.vital_progress()
returns table (section text, total integer, read integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select split_part(a.vital_section, ' > ', 1) as section,
         count(*)::integer as total,
         count(r.article_id)::integer as read
    from learn.area_check_articles a
    left join learn.vital_reads r
      on r.article_id = a.id and r.user_id = (select auth.uid())
   where a.vital_section is not null
   group by 1
   order by min(coalesce(a.vital_order, 2147483647)), 1
$$;

revoke all on function learn.vital_progress() from public, anon;
grant execute on function learn.vital_progress() to authenticated, service_role;

-- The whole Level 4 list, as the import parsed it: a JSON array of
-- {title, section} in list order. Adds any title not held yet at level 4,
-- writes every listed article's place, and clears the place of any article
-- that has left the list. Reference data only; it touches no person's rows.
create or replace function learn.set_vital_list(p_articles jsonb)
returns table (listed integer, added integer, dropped integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_listed integer;
  v_added integer;
  v_dropped integer;
begin
  if jsonb_typeof(p_articles) is distinct from 'array' then
    raise exception 'set_vital_list takes a JSON array of {title, section}';
  end if;

  v_listed := jsonb_array_length(p_articles);

  insert into learn.area_check_articles (title, section, level)
  select v.title, v.section, 4
    from (
      select btrim(e->>'title') as title, btrim(e->>'section') as section
        from jsonb_array_elements(p_articles) as e
    ) v
   where v.title <> ''
     and not exists (
       select 1 from learn.area_check_articles a where lower(a.title) = lower(v.title)
     )
  on conflict (title) do nothing;
  get diagnostics v_added = row_count;

  update learn.area_check_articles a
     set vital_section = v.section,
         vital_order = v.ord,
         vital_listed_at = now()
    from (
      select btrim(e->>'title') as title, btrim(e->>'section') as section, ord::integer as ord
        from jsonb_array_elements(p_articles) with ordinality as t(e, ord)
    ) v
   where lower(a.title) = lower(v.title);

  update learn.area_check_articles a
     set vital_section = null,
         vital_order = null,
         vital_listed_at = null
   where a.vital_section is not null
     -- now() is the same throughout the call, so a row the update above
     -- did not reach is one the list no longer names.
     and a.vital_listed_at is distinct from now();
  get diagnostics v_dropped = row_count;

  return query select v_listed, v_added, v_dropped;
end;
$$;

revoke all on function learn.set_vital_list(jsonb) from public, anon, authenticated;
grant execute on function learn.set_vital_list(jsonb) to service_role;

-- The list's own clock. The topic import (learn 0127) was paused at the
-- person's ask (learn 0196) and stays paused: it embeds titles and reads
-- redirects for Idea Space. This job only reads the eleven list pages, about
-- a dozen requests and no model, through /api/cron/vital-list. It looks every
-- hour at forty-seven past, clear of the other jobs, and calls only when the
-- list has not been read in a week, so the first call comes within the hour
-- and after that about once a week.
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
          select 1 from learn.area_check_articles
           where vital_listed_at > now() - interval '7 days'
        )
      $job$
    )
  $schedule$;
end;
$$;
