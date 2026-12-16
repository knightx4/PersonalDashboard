-- Replacing the Level 4 list through the API.
--
-- learn.set_vital_list() (learn 0201) empties learn.vital_list before
-- writing the list again. Called by the service role through PostgREST, that
-- delete was refused with "DELETE requires a WHERE clause": the project runs
-- pg_safeupdate for the API's roles. The delete now says `where true`, which
-- is what it meant. It touches only the shared list, no person's rows.

set search_path = learn, public, extensions;

create or replace function learn.set_vital_list(p_articles jsonb)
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

  -- pg_safeupdate refuses a delete with no where clause on the API's roles.
  delete from learn.vital_list where true;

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
