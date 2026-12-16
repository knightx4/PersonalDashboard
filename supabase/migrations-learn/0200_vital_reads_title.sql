-- The title of each vital article marked read, on the mark itself.
--
-- learn.vital_reads (learn 0199) names an article only by its id in the
-- shared Level 4 list. Dash's lookups search a source by its own text
-- columns (lib/learn/sources.ts), so the mark carries the article's title,
-- copied in by a trigger when the mark is made. A mark already made gets
-- its title below; only that column is written.

set search_path = learn, public, extensions;

alter table learn.vital_reads add column if not exists title text;

create or replace function learn.vital_reads_title()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.title is null then
    select a.title into new.title from learn.area_check_articles a where a.id = new.article_id;
  end if;
  return new;
end;
$$;

create or replace trigger vital_reads_title before insert on learn.vital_reads
  for each row execute function learn.vital_reads_title();

update learn.vital_reads r
   set title = a.title
  from learn.area_check_articles a
 where a.id = r.article_id
   and r.title is null
   and r.user_id = core.dev_owner_id();
