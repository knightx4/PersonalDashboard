-- learn 0211: a narrated video at the top of five C Corporations concepts
-- (docs/LEARN-DIGEST-SPEC.md, "A video at the top").
--
-- The videos are files in public/learn-video, listed in
-- lib/learn/courses/video.ts; this only names one on each concept's step,
-- found by the concept's title. Data, not schema: one course, against
-- core.dev_owner_id() as CLAUDE.md requires. Setting the key again writes the
-- same value, so applying it twice changes nothing.

do $do$
declare
  course uuid;
  plan jsonb;
  item record;
  spot text[];
begin
  select id, digest into course, plan
  from learn.courses
  where user_id = core.dev_owner_id()
    and title = 'C Corporations: Concept by Concept'
    and digest->>'format' = 'concepts';
  -- A database without the course, such as the test one, has nothing to change.
  if course is null then
    return;
  end if;

  for item in
    select *
    from (values
      ('Basis on both sides, and loss property (sections 358 and 362)',
        'ccorp-basis-both-sides', 'Basis on both sides', 5),
      ('Ownership changes: 5% shareholders and the 50-point test',
        'ccorp-382-limit', 'Why new owners shrink old losses', 4),
      ('Which distributions are dividends: current before accumulated',
        'ccorp-earnings-and-profits', 'Which payouts are dividends', 3),
      ('Assets or stock: two layers of tax against one',
        'ccorp-asset-or-stock', 'Asset sale or stock sale', 3),
      ('The reverse triangular merger: how most startups are bought',
        'ccorp-reverse-triangular-merger', 'The reverse triangular merger', 3)
    ) as wanted (concept, file, title, minutes)
  loop
    spot := null;
    select array['plan', 'stages', (s.n - 1)::text, 'steps', (t.n - 1)::text, 'video']
    into spot
    from jsonb_array_elements(plan->'plan'->'stages') with ordinality as s (v, n),
      jsonb_array_elements(s.v->'steps') with ordinality as t (v, n)
    where t.v->>'title' = item.concept;
    if spot is null then
      raise exception 'No concept titled %', item.concept;
    end if;

    plan := jsonb_set(
      plan,
      spot,
      jsonb_build_object('file', item.file, 'title', item.title, 'minutes', item.minutes),
      true
    );
  end loop;

  update learn.courses
  set digest = plan, updated_at = now()
  where id = course and user_id = core.dev_owner_id();
end
$do$;
