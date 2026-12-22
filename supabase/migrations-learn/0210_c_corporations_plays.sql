-- learn 0210: things to try in C Corporations: Concept by Concept
-- (docs/LEARN-DIGEST-SPEC.md, "Things to try").
--
-- Puts a play after the worked example of thirteen concepts, one or two in
-- each topic, and the sandbox that runs Ledgerline from formation to sale in
-- the capstone. The plays themselves are code (lib/learn/courses/plays); this
-- only names them in the owner's course, found by each concept's title. It
-- also corrects two sentences found wrong while building them: bunching gifts
-- gives nearly twice the deduction over two years, not four times, and a
-- founder selling in 2029 has not yet held her stock the five years section
-- 1202 needs. Data, not schema: one course, against core.dev_owner_id() as
-- CLAUDE.md requires. A concept that already has a play is left alone, so
-- applying it twice changes nothing.

do $do$
declare
  course uuid;
  plan jsonb;
  item record;
  spot text[];
  blocks jsonb;
  place int;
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
      ('Stock for services, and founders who bring both', 'control-test'),
      ('Basis on both sides, and loss property (sections 358 and 362)', 'basis-both-sides'),
      ('The dividends received deduction', 'dividends-received'),
      ('Charitable gifts: the new 1% floor and the 10% cap', 'gifts'),
      ('Ownership changes: 5% shareholders and the 50-point test', 'ownership-change'),
      ('The annual limit, and what moves it', 'limit-382'),
      ('Which distributions are dividends: current before accumulated', 'distribution'),
      ('The debt-or-equity factors, and what a recast costs', 'owner-loan'),
      ('The four routes to sale treatment (section 302)', 'buyback'),
      ('How much is excluded, and what keeps the stock clean', 'qsbs'),
      ('Assets or stock: two layers of tax against one', 'asset-or-stock'),
      ('The reverse triangular merger: how most startups are bought', 'merger'),
      ('Current and deferred: the two halves', 'provision'),
      ('Ledgerline''s life as a C corporation, start to finish', 'sandbox')
    ) as wanted (concept, play)
  loop
    select array['plan', 'stages', (s.n - 1)::text, 'steps', (t.n - 1)::text, 'blocks'], t.v->'blocks'
    into spot, blocks
    from jsonb_array_elements(plan->'plan'->'stages') with ordinality as s (v, n),
      jsonb_array_elements(s.v->'steps') with ordinality as t (v, n)
    where t.v->>'title' = item.concept;
    if spot is null then
      raise exception 'No concept titled %', item.concept;
    end if;

    continue when exists (
      select 1 from jsonb_array_elements(blocks) as b (v) where b.v->>'type' = 'play'
    );

    -- After the last block of the worked example.
    select max(b.n) into place
    from jsonb_array_elements(blocks) with ordinality as b (v, n)
    where b.v->>'layer' = 'example';
    if place is null then
      raise exception 'No worked example in %', item.concept;
    end if;

    plan := jsonb_insert(
      plan,
      spot || (place - 1)::text,
      jsonb_build_object('type', 'play', 'layer', 'example', 'play', item.play),
      true
    );
  end loop;

  plan := replace(
    replace(
      plan::text,
      'Same $8,000 a year to the school, nearly four times the deduction.',
      'Same $16,000 to the school over the two years, and nearly twice the deduction: $10,870 against $5,740.'
    ),
    'long-term capital gain (and possibly excludable under section 1202, topic G).',
    'long-term capital gain. In 2029 it is too early for the section 1202 exclusion (topic G), which needs more than five years from January 2025.'
  )::jsonb;

  update learn.courses
  set digest = plan, updated_at = now()
  where id = course and user_id = core.dev_owner_id();
end
$do$;
