-- learn 0212: give the steps of four concept courses their keys
-- (docs/LEARN-DIGEST-SPEC.md, "Concept courses").
--
-- Migrations 0206 to 0209 inserted each digest as it was written, before
-- checkDigest had filled it in. So no step had a `key` or `minutes`, and the
-- warm-ups named concepts by number (1) where the app reads keys (`A.1`).
-- Start linked to a lesson called "undefined" and every lesson page answered
-- "Not found". This writes the values checkDigest gives the same digests: a
-- step's key is its stage's key and its place in it, and the minutes are
-- listed below. Data, not schema: the owner's four courses, against
-- core.dev_owner_id() as CLAUDE.md requires. Applying it twice changes
-- nothing, and a database without the courses has nothing to change.

do $do$
declare
  item record;
  course uuid;
  stages jsonb;
begin
  for item in
    select *
    from (values
      ('C Corporations: Concept by Concept',
        '{"A":[3,2,2,2],"B":[2,2,2,2,2],"C":[2,3,2],"D":[2,2,2,2,2],"E":[2,2,2],"F":[3,2,2],"G":[3,3,2],"H":[2,2,3,2,3],"I":[2,2,2],"J":[3,1]}'::jsonb),
      ('Partnerships, LLCs and S Corporations: Concept by Concept',
        '{"A":[2,2,2,2,2],"B":[2,2,2,2],"C":[2,2,2,2],"D":[2,2,2,2],"E":[2,2,2],"F":[2,2,2,2],"G":[2,2,2,2],"H":[2,2,2,2],"I":[2,2,2,2],"J":[2,2,1,2,2],"K":[3,1]}'::jsonb),
      ('Tax Strategy, States and Practice: Concept by Concept',
        '{"A":[2,2,2],"B":[2,2,2,2],"C":[2,2,2,2,2],"D":[2,2,2,2,2],"E":[2,2,2,2],"F":[2,2,2,2,2,2],"G":[2,2,2],"H":[2,2,2,2],"I":[2,2],"J":[2,1]}'::jsonb),
      ('Small Business and Startup Finance: Concept by Concept',
        '{"A":[2,2,2,2,2,2],"B":[2,2,2,2],"C":[2,2,2,2,2,2],"D":[2,2,2,2,2,2],"E":[2,2,2,2],"F":[2,2,2,2],"G":[2,2,2],"H":[2,2,2,2],"I":[2,2,2,2],"J":[2,1]}'::jsonb)
    ) as wanted (title, minutes)
  loop
    course := null;
    select id into course
    from learn.courses
    where user_id = core.dev_owner_id()
      and title = item.title
      and digest->>'format' = 'concepts'
      and jsonb_path_exists(digest, '$.plan.stages[*].steps[*] ? (!exists(@.key))');
    if course is null then
      continue;
    end if;

    select jsonb_agg(
      s.v
      || jsonb_build_object('steps', (
        select jsonb_agg(
          t.v || jsonb_build_object(
            'key', (s.v->>'key') || '.' || t.n,
            'minutes', coalesce((item.minutes->(s.v->>'key')->>(t.n - 1)::int)::int, 2)
          )
          order by t.n
        )
        from jsonb_array_elements(s.v->'steps') with ordinality as t (v, n)
      ))
      || case
        when jsonb_typeof(s.v->'warmup') = 'object' then
          jsonb_build_object('warmup', (s.v->'warmup') || jsonb_build_object('skips', (
            select jsonb_agg(
              case
                when k.v like '%.%' then k.v
                else (s.v->>'key') || '.' || k.v
              end
              order by k.n
            )
            from jsonb_array_elements_text(s.v->'warmup'->'skips') with ordinality as k (v, n)
          )))
        else '{}'::jsonb
      end
      order by s.n
    )
    into stages
    from learn.courses c,
      jsonb_array_elements(c.digest->'plan'->'stages') with ordinality as s (v, n)
    where c.id = course and c.user_id = core.dev_owner_id();

    update learn.courses
    set digest = jsonb_set(digest, '{plan,stages}', stages), updated_at = now()
    where id = course and user_id = core.dev_owner_id();
  end loop;
end
$do$;
