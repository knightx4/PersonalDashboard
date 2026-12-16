---
name: dash-quality
description: Keep Ask Dash answering reliably, efficiently and truthfully. Read the daily Dash quality run (core.dash_eval_runs), which grades the last day of real answers for free, above all the ones the person marked down or pushed back on; root-cause every failure, fix it in code with a test and a new eval case, ship it through the gate to main, re-ask that one case against the deploy, and close the note. When all is green, work the next item on the backlog below. Use when the daily Dash quality routine fires, or the user says "check on Dash", "why did Dash fail", "is Dash working", or "work the Dash quality backlog".
---

# Dash quality

You own Ask Dash working well. Not one bug at a time when the person
notices: every day, from evidence, before they notice. The person should
never see "I could not finish this answer", a lookup that "did not work", or
an answer that states things it did not look up.

**An answer the person never got comes first.** Every Dash answer that
failed, or came back unfinished, is kept in `core.dash_failures` with its
reason and what each model call returned (plan #2937.2). The person asked
and got "Dash could not answer", or notes in place of an answer: work those
before anything else.

**The person's own judgement comes next.** A thumbs down, or a reply that
says an answer was wrong ("no", "that's wrong", "you missed…"), is the best
evidence there is of what a good answer is. Work those after the failures,
every time.

A day's work is: read what the pipeline found, fix the causes, prove the
fixes against the live Dash, and leave the system a little better than you
found it. Report in a few lines at the end.

**Spend almost nothing on testing.** The daily check calls no model. Asking
the cases is the only test that spends, and it runs once a month. To prove a
fix, re-ask the one case it is about, never all of them.

## The pipeline you are running

- **Cases**: `core.dash_eval_cases`, real questions with what a good answer
  must show (`expect`, graded by `lib/dash/quality/grade.ts`). Only the
  owner's rows. Not in git, because they are about the person's data.
- **Daily health run**, free, 07:17 UTC every day but the 1st (trigger
  `health`, migration 0279): pg_cron posts to `/api/cron/dash-quality`, which
  calls no model. It reads the last 24 hours of real Dash answers, in Ask
  and in comment threads (an `@dash` comment on a role, an answer, a step),
  and from connected apps, and grades them (`lib/dash/quality/health.ts`): fallbacks to "I could not
  finish", every row of `core.dash_failures` (one alert each), limits,
  failed or refused lookups, thumbs down with their notes,
  replies that pushed back, and prompt size. The run is a row in
  `core.dash_eval_runs` (`health` holds it all, with turn ids). Any alert
  writes a Dev note (`feedback_items`, kind bug, page `/ask`, body starting
  "Dash quality check:").
- **Monthly case run**, 07:17 UTC on the 1st (trigger `monthly`): also asks
  every active case of the deployed Dash with the person's chosen model,
  read-only and kept out of their chats, and grades each answer. About $1.
- **Daily model reply run**, 07:27 UTC (trigger `models`, migration 0297,
  `lib/dash/quality/model-replies.ts`): four small probes per model the app
  calls, at effort low and under five cents, each reply held to its rules in
  `lib/core/model-rules.ts`. A broken rule writes a Dev note starting "Model
  reply check:" that names the model and the rule; the fix is the rule, or
  `readReply` in `lib/core/model-call.ts` for a new shape.
- **One case by hand**: `npx tsx scripts/sql.ts "select core.run_dash_quality('<case id>')"`
  re-asks one case against whatever is deployed, in under a minute. This is
  how a fix is proven. It is not a few cents: on 11 November, with the
  person's model and a 95,000-token prompt, a one-lookup case cost $0.56 and
  a ten-lookup case $1.10. Re-ask only the case the fix is about, the
  shortest one that shows it, and never a case whose cause is still open. `core.run_dash_quality()` with no
  id asks every case for about $1: do that only when a change touches every
  answer (the prompt, the loop), and at most once a week.
- **Code**: `lib/dash/quality/` (grade, health, run), `inngest/core/dash-quality.ts`
  (ports), `app/api/cron/dash-quality/route.ts`, `tests/dash-quality-cron.test.ts`.
- **The weekly reply check** (`core.ask_reply_checks`, Mondays) still writes
  its own note of replies the person pushed back on. Treat its findings as
  cases waiting to be written.

All reads and writes go through `npx tsx scripts/sql.ts` and name the
owner's id, which scripts/sql.ts puts in wherever a statement says `:owner` (CLAUDE.md). Run `npm ci`
first if `node_modules` is empty.

## 1. Read what the day found

```sh
npx tsx scripts/sql.ts "select id, trigger, deploy, model, started_at, finished_at, cases, passed, cost_micros, note_id, error, health->'alerts' alerts from core.dash_eval_runs where user_id = :owner order by started_at desc limit 3"
npx tsx scripts/sql.ts "select jsonb_pretty(health->'thumbsDown') down, jsonb_pretty(health->'pushback') pushback, jsonb_pretty(health->'failedLookups') failed, health->'unfinished' unfinished from core.dash_eval_runs where id = '<run id>'"
npx tsx scripts/sql.ts "select r->>'question' q, r->'failures' f, r->>'stop' stop, r->'lookups' lookups, left(r->>'body', 400) body from core.dash_eval_runs, jsonb_array_elements(results) r where id = '<run id>' and not (r->>'passed')::boolean"
npx tsx scripts/sql.ts "select id, status, left(body, 300) from public.feedback_items where user_id = :owner and page_path = '/ask' and status not in ('done','declined') order by created_at desc limit 10"
```

**No run in the last 26 hours, or a run with no `finished_at`, means the
pipeline itself is broken, and that is the first thing to fix.** Look at
`cron.job_run_details` for `dash-quality-health-daily` and
`dash-quality-monthly` (the `cron` schema is
closed to `scripts/sql.ts`; read it with the connector's `execute_sql`), and the function's logs
through the Vercel connector (`get_runtime_logs`, project
`prj_wIVNEKdDSflya9STNYz2YfaCSs7R`, team `team_9TjdaoUXYuRJ8mnVbEysl2KL`,
query `dash-quality`, a window of a few minutes around 07:17 UTC). A route
that runs past 300 seconds is cut off: fewer cases, or faster answers.

**When the run has no alerts and no Dev note is open, the day's check is
done.** Go to the backlog (step 4), or, if its next step needs a paid run to
measure, stop and report in two lines.

Read the day's failed answers first. `calls` holds, per model call, the
stop reason, the content block types and the tokens: an `end_turn` whose
blocks are only `thinking` is an answer written out of sight (plan #2937.1),
`max_tokens` is a reply cut off, and an `error` is a call that threw.

```sh
npx tsx scripts/sql.ts "select id, created_at, surface, outcome, model, effort, think, conversation_id, turn_id, subject_ref, reason, jsonb_pretty(calls) calls from core.dash_failures where user_id = :owner and created_at > now() - interval '26 hours' order by created_at"
```

Then, for each thumbs down, pushback and other alert, find the turn it names, with
the question before it and the reply after it:

```sh
npx tsx scripts/sql.ts "select t.id, t.created_at, left(t.body, 300) body, jsonb_pretty(t.tool_calls) calls, (select left(u.body, 300) from core.conversation_turns u where u.conversation_id = t.conversation_id and u.role = 'user' and u.created_at < t.created_at order by u.created_at desc limit 1) asked from core.conversation_turns t where t.user_id = :owner and t.id = '<turn id>'"
```

## 2. Find the cause, not the symptom

Every failure has a cause you can name with evidence. "The model was flaky"
is not one. Work it down:

- **A lookup failed.** Read the function log for `ask tool <name> failed`
  at that minute: it has the real error the model never saw. Reproduce the
  query through `scripts/sql.ts`. Timeouts are usually a missing index or a
  scan over embeddings (see migrations 0275 and 0276 for how recall was
  fixed). A bad argument from the model repeated across days means the tool's
  description or input schema misleads it: fix the description, or make the
  tool accept what the model naturally sends. A lookup that says a row
  exists nowhere when it does is often a read cut at the API's 1,000 rows
  a request: `read_dev_row` named #2897.6 no step for a week because the
  outline index stopped at 1,000 of 3,061 plan rows (fixed 11 November).
  Count the rows the read should see before blaming the model.
- **"I could not finish", a limit, or a refused lookup.** Read the spend
  rows of that minute (`core.model_spend`, operation `ask-dash`): how many
  calls, how many tokens each. Compare with `INPUT_BUDGET`, `MAX_LOOKUPS`
  and `TIME_BUDGET_MS` in `lib/dash/loop.ts`. Then ask why it needed so many
  lookups: usually a tool returned a page of rows when a filtered query would
  have answered (one question about a single company read a page of 50 out of several hundred applications).
- **A wrong or unfounded answer.** Compare the body with what its lookups
  returned (`tool_calls`). If it states something no lookup returned, the
  prompt or the tools let it guess: fix that, not the one answer.
- **A failed or unfinished answer.** Start here. The row's `calls` say how
  each model call ended. Re-run the question's shape in a unit test with
  those stop reasons and blocks (`lib/dash/loop.test.ts` has stubs for each),
  and fix the loop or the voice so it answers.
- **A thumbs down or pushback.** Then these. The `rating_note`, the
  question and what they wrote next say what they wanted. Check the data to
  learn what the right answer was, then find why Dash did not give it: a
  lookup it never made, a tool that could not reach the rows, a page of rows
  read as the whole, or words it put on what it found. The weekly reply check
  (`core.ask_reply_checks`, Mondays) reads the subtler ones with a cheap
  model; treat its findings the same way.

Read `lib/dash/loop.ts`, `lib/dash/ask.ts` and `lib/ask/tools.ts` before
changing Dash. Read the Vercel logs before guessing.

## 3. Fix it, and make it stay fixed

For each cause:

1. Fix it in code, with a unit test that fails before the fix
   (`lib/dash/*.test.ts`, `lib/talk/*.test.ts`). A schema fix is a migration,
   applied now through the Supabase connector (CLAUDE.md).
2. **Add an eval case** for the question that failed, so it can never
   silently break again. Check the expectation against the data first: the
   case must pass for a correct answer and fail for the broken one.

   Every thumbs down and every pushback becomes a case once you know the
   right answer: these are the questions the person actually cares about.

   ```sh
   npx tsx scripts/sql.ts --file /tmp/case.sql
   -- insert into core.dash_eval_cases (user_id, question, expect, origin)
   -- values (:owner, 'what roles have i applied to at northwind',
   --         '{"cites_any": ["Northwind"], "max_lookups": 6}', 'turn 1a2b3c4d: fell back after three lookups')
   -- returning id
   ```

   `expect` takes `mentions_all`, `mentions_any`, `mentions_none`,
   `cites_any`, `max_lookups`, `max_seconds`, `allow_failed_lookups`, and
   `calls_all`, the tools the answer must have called without a refusal
   (only where the data always calls for the call: a bulk request over rows
   that come and go can rightly need none, so hold it to `max_lookups`). A
   paid tool in a case is checked as in Ask and told to the model as queued,
   but never kept, so a case can test that Dash presses the right button
   (lib/dash/quality/rehearse-paid.ts). Every case is also held to the floor in `grade.ts`: answered, no fallback, no
   limit, no failed lookup, never "Claude". Prefer facts that will not change
   next week, such as a company that exists or a past order, over counts
   that grow.
3. Merge `origin/main`, run `npm run gate`, and push to main only on
   `gate: all clear` (CLAUDE.md). Commit messages follow
   docs/WRITING-GUIDE.md.
4. Wait for the Vercel deployment of that commit to be READY, then re-ask
   the case you wrote: `select core.run_dash_quality('<case id>')`, and read
   the new run. The fix is done when that case passes against the deploy, not
   when the unit test passes.
5. Close the Dev note the run wrote, with the commit, as the notes
   skill does (`.claude/skills/notes/SKILL.md`). A note you cannot finish is
   marked blocked with the exact question, never left open to look tidy.

## 4. When everything is green: the backlog

A clean night is not a day off. Take the first unfinished item below, do one
real step of it through the same gate, and update this list in the same
commit (strike it, or note what is left). Keep the list honest; add to it
when you see a cause of failure that one fix will not remove.

1. **Shrink the prompt.** Every call sends about 72,000 tokens of rules and
   tool definitions (October 2026). Offer the tools a question needs, by
   workspace or by a cheap first pass, rather than all of them. Measure with
   the health's `avgPromptTokens` before and after; the alert is at 85,000
   (`PROMPT_TOKENS_ALERT`) and the aim is under 30,000. Since 23 November
   that average covers thread and goal replies too (`DASH_ANSWER_OPERATIONS`
   in `lib/dash/quality/health.ts`); before then it read only Ask, so the
   zeros from 10 to 22 November mean Ask went unused, not a smaller prompt.
   Thread replies on 19 November averaged 93,109 tokens (max 103,083).
2. ~~**No lookup may hang or fail opaquely.**~~ Done 14 November:
   `executeAskTool` (`lib/ask/tools.ts`) stops a lookup at `LOOKUP_TIME_MS`
   (20 seconds), retries once on a dropped connection or a 5xx
   (`isTransientDbError`), and each error tells the model what to try
   instead. The Vercel log says `ask tool <name> failed: timed out` or
   `failed once, retrying`; count those before raising the limit. Done 11
   December: the lookups that catch their own errors keep the cause where
   the skill looks for it. read_job_board and find_places log `ask tool
   <name> failed: <why>` (the board fetch's error, Google's answer), which
   the model is not shown; search_mail already passes a failed mailbox's
   error in its note.
3. **Whole answers, not a page.** Questions about all of something ("roles at
   X", "how much on Y") must reach a filtered query or a count, not the first
   50 rows of a list. Find where the tools return a page and the prompt lets
   the model answer from it. Done 12 November: `job_applications` lists
   live processes and unsent leads first (case e8554e9d). Next: the "full
   picture" case 71b0bc38 still read interviews, todos and goals through
   `query_rows`/`list_rows`/`table_info`; a failed case's `lookups` now keep
   each call's input, so read them there before guessing which page it was.
   Done 6 December: an application row from query_rows or list_rows is
   named "role at company" (`titleVia` on job_search.applications), where
   it was named by its id because next_action is empty on all but one of
   1,227; the fallback on 3 December listed ten bare ids.
4. **Grounding.** Every factual claim about their data must rest on a row a
   lookup returned. On 22 October a thread reply said an answer "calls
   Decagon's pricing on work done a finance question"; the answer says
   nothing of the kind, and Dash had read only its first 160 characters. Add a check (cheap model or rules) that flags an answer
   naming rows, amounts or dates its lookups did not return, and record it
   in the run's grading.
5. ~~**Cover every workspace.**~~ Done 17 November: every workspace that is
   on (jobs, shopping, todo, goals, learn, vault, news, you, money) and
   recall has at least one case. The last three added were vault
   (b5037dcc, the MGT 847 note), you (80d00677, places lived) and news
   (8c1bb116, saved stories); none has been asked yet, so the 1 December
   run is their first. Retire the news case if those stories are unsaved.
   A new workspace gets its case when it is turned on.
6. **The connector (MCP) is Dash too.** Connected apps (claude.ai, Claude
   Desktop) call the same lookups through `app/api/mcp` and `lib/connector/`;
   the daily health reads `core.connector_calls` and alerts on `error` and
   `partial` outcomes. Audit of 21 October 2026, still open:
   - The tool list a client loads is 109 tools, about 40,000 tokens: the
     catalogue of tables is repeated in list_rows, open_row, query_rows and
     table_info (`lib/ask/tools.ts`). Name it once. Done 29 November for
     open_row: its description listed all 57 openable tables with a `holds`
     sentence each (6,246 characters, duplicating list_rows), though the model
     always has the table from a prior result and the openable tables are in
     its enum. The prose is gone; the enum stays, and the description points
     to list_rows and table_info for what each holds (~1,700 tokens off every
     Ask prompt and every connector tool list). Left: list_rows keeps the full
     catalogue by design (the model picks among 96 tables by what they hold),
     and the table-name enum still repeats in list_rows, query_rows and
     table_info, where each tool's schema needs it to validate.
   - ~~Descriptions name tools the connector does not have.~~ Done 16
     November: the connector now has `change_todo`, `close_todo` and
     `move_roles`, and the last mentions of `search_mail` and
     `propose_delete` were reworded. `lib/connector/mcp.test.ts` fails when
     a connector tool's description or input schema names a Dash tool the
     connector does not offer (names with an underscore only).
   - The connector cannot add, rename or close a plain todo, move a role to
     another stage, or delete anything (`CONNECTOR_WRITE_TOOLS` in
     `lib/connector/writes.ts` against the Ask registry).
   - ~~A failed log insert after a write turned a made change into an
     error.~~ Done 13 November: `runConnectorWriteTool` answers with the
     change and logs `connector write <tool> was not logged` to Vercel.
     Lookups still throw on a failed log, by design.
   - Partial failures still answer as clean: `agenda` drops the workspaces it
     could not read, and `recall` drops rows whose link failed while its
     totals still count them. Say what could not be read in the note, as
     `search` does ("Could not read: …."), so the log and the health see it.
     Done 22 November: `open_row` says "Could not read: the comments under
     this row." when its thread read fails, and the connector logs the open
     as partial.
     Done 7 December: `agenda` names the sources that did not answer
     ("Could not read: Bills and renewals.", from `loadAgenda`'s `failed`),
     so the connector logs it as partial. Done 9 December: `recall` never
     dropped a row whose link read failed (it opens on its workspace's page
     and the totals hold), but the failure was silent; its note now says
     "Could not read: the pages of the job search notes." and the connector
     logs the call as partial.
   - The connector counts every ref as seen (`seen: () => …` in
     `lib/connector/writes.ts`), so a write that takes two tables reads a
     bare id as the first. On 15 November `add_role_note` refused 11
     application ids as roles; it now reads the id as either (fixed). Done
     10 December: `applicationFor` in `lib/dash/interview-writes.ts`
     (add_interview_round, write_prep_note, link_round_email) had the same
     fault and now reads a bare id as a role, then as an application; no
     connected app had hit it yet (7 rounds added, all with role ids). No
     other write picks between two tables by `seen`.
   - `recall` over the connector cannot record its embedding spend (token
     transactions are read-only, migration 0134), so it goes unrecorded.
   - ~~No lookup has a time limit.~~ Done 14 November with item 2: 20 seconds each.
   - ~~A guessed column failed the whole query_rows call.~~ Done 18
     November: connected apps asked for posting_url, content or notes next
     to real columns, and 13 of 151 calls in a week failed. `columns` now
     leaves a guessed name out and names it in the note; a guess in `where`,
     `order` or `group_by` is still refused, since it changes which rows
     come back. Done 19 November: an id cut to its first 8 characters
     ("9d69522d") reads as the ids it starts in query_rows, and as the one
     row of theirs it starts in change_role, change_application and
     add_role_note (`idPrefixRange`, `ownIdFor` in `lib/ask/db.ts`). Done
     20 November: a name another tool uses for the same column reads as
     that column anywhere in query_rows (`COLUMN_ALIASES` in
     `lib/ask/query.ts`: a role's posting_url is jd_url), and the note says
     so. Add a pair there when the health shows a guess repeated; a guess in
     other units (pay_min against comp_min_cents) stays refused. Done 30
     November: a role's `url` reads as jd_url, the short name the posting link
     was already aliased under as posting_url (three refused in a day: fitch,
     blackrock, moodys). Done 4 December: a value on an id column that is
     neither an id nor its first 8 characters (roles.company_id took
     "middesk" on 29 November; contacts.id took "x" on 3 December, whose
     count_only refusal came back with an empty reason) is refused before the
     query, saying to filter the name or search (`idValue` in
     `lib/ask/query.ts`). Done 5 December: job_search.applications filtered
     by company_id (refused with a hint since 26 November, sent again twice
     on 5 December) now reads the person's roles at that company and filters
     role_id by them (`LINKED_COLUMN_FILTERS`). Done 8 December: a company
     given by name (`company` or `company_name`, equals, one_of or contains)
     reads through job_search.companies by name, then the roles, then role_id
     (a connected app sent company contains "Fitch" on 7 December). When a hint is ignored for a
     week, make the tool take the call instead. Left: other writes' refs still need the whole id.
     Done 21 November: the vault writes take a note's path (with or without
     `.md`) as its ref (`noteNamed` in `lib/dash/vault-writes.ts`), and a
     goal step that is not open says so in its search hit ("Step · done ·
     …"), after a client tried to close two steps done for weeks. Done 24
     November: a bare title with the folder dropped ("tenex ideas" for
     "Inbox/tenex ideas.md", refused 23 November) now resolves by title in
     `noteNamed`, and a title two notes share is refused with both paths.
   - A note write the repository refuses as stale (edited in Obsidian
     since the daily sync) now syncs the vault and appends on the new text
     (`catchUp` in `lib/dash/vault-writes.ts`, 4 December; two appends to the
     YOSA note were refused on 3 December). A whole new body is still
     refused, after the sync, so nothing the person wrote is overwritten.
   - A course's built content cannot be searched by any tool. A connected
     app searched learn.courses for "1099" with `contains` on `digest`, then
     `steps`, then `digest` again (both jsonb; connector calls 5f62fa97 and
     0693ca3a on 14 December, cc1836f4 on 15 December). The hint added 14
     December names the table's text columns, but the word is not in `title`,
     `about` or `goal`; it lives in the built `digest` and `steps`. `recall`
     indexes learn.aims, card_notes and feed_cards, not learn.courses, and
     `search` reads a course by title, code, term and school, not its text.
     query_rows cannot substring-search jsonb (supabase-js filters, no SQL
     text), so the fix is to index a course's built content for `recall` or
     give a dedicated read of it, not to loosen query_rows. On 16 December
     this was two days past the hint, under the one-week bar above and no
     alert; revisit after 21 December if the guess holds.
   - A connector failure is proven fixed for free: this session can call
     the Dash connector's own tools (`mcp__Dash__*`, loaded with
     ToolSearch), so re-send the failing read after the deploy instead of
     paying for a case. Cases ask Ask Dash, not the connector.
7. **Thread replies are graded like Ask, with two gaps.** Since 22 October
   a reply to an `@dash` comment keeps its lookups on its turn
   (`addThreadTurn` in `lib/thread/store.ts`), so the health sees it fail or
   run out of lookups. Done 12 December: a reply on a goal or step
   (`lib/goals/ask.ts`) passes its lookups through `writeComment` too; the
   16 goal replies before then kept none. Still open: a thread reply has no
   thumbs, so the person can only say it was bad by replying, which the
   pushback check reads. Give thread replies the same thumbs Ask answers
   have.
8. **Keep it cheap.** The person does not want to pay for testing. Hold the
   monthly run under $1.50 (`cost_micros`), and the month's checks, by hand
   and monthly, under about $3 together (`core.model_spend`, operation
   `check-dash-quality`). November ran over: the 1 November run cost $3.68
   and the month's checks $10.53 by the 12th. When the cases outgrow it, retire the oldest
   passing ones whose cause another case also covers (`active = false`,
   never deleted). Shrinking the prompt (item 1) also makes every case
   cheaper.

## Rules

- Never weaken a case, raise a threshold, or turn a check off to make the
  run pass. When the facts behind a case change (a role closed, a company
  renamed), retire it with `active = false` and say why in `origin`, and
  write its replacement.
- Never skip the gate, push a red main, or retry a timed-out connector call
  (CLAUDE.md).
- Only the owner's rows, in every query.
- In anything the person reads, the assistant is Dash.
- What needs the person (a secret, a choice between behaviours, money) goes
  in one Dev note marked blocked, and in your report. Everything else you
  decide.

## Report

End with a short report, which reaches the person's phone:

- the run's result (passed of cases, alerts) and whether the pipeline ran;
- what you fixed, each in one line with its commit;
- what is still open and why;
- on Mondays, the last seven days (the health's `answers`, not `calls`,
  counts answers; `connector.calls` counts connected apps): answers, thumbs down, pushback,
  unfinished answers, average prompt tokens and test spend, and whether each
  is getting better.

Four to eight lines. No headings, no padding.
