# Where to look

<!-- Written by `npm run sources:write` from lib/sources/catalogue.ts. Do not edit by hand. -->

Every table in the app that can tell you something about a goal, grouped by how much it
says about what the person wants. Each is scoped to the person by `user_id` unless it says
otherwise. The goals skill, "Pulling in from the other modules", says how to use it.

The columns listed under Search find rows by their words. To find rows that say the same
thing in other words, give a row you have already found to `core.search_memory_from`; the
goals skill, "Search by meaning from a row you found", shows the call.

## What they said they want (read first, quote rather than paraphrase)

### `job_search.thoughts` (Job search)

What the person is looking for in the next job and where they are now, in their own words, one dated entry at a time.

- Search: `body`
- Name a row by `body`; link it by `id`
- Opens at `/jobs/settings#career-goals`
- A newer entry supersedes an older one where they disagree; read them newest first.

### `job_search.profiles` (Job search)

The titles they are targeting and how they like their writing to sound.

- Search: `target_titles`, `writing_style_notes`
- Name a row by `display_name`; link it by `id`
- Scoped to the person by `id`, not user_id
- Opens at `/jobs/settings`

### `obsidian.notes` (Vault)

Every note in their Obsidian vault: what they think, plan and want, in their own words.

- Search: `title`, `body`, `path`
- Name a row by `title`; link it by `path`
- Opens at `/vault/n/<path>`
- Search with full text: `search_tsv @@ websearch_to_tsquery('english', …)`. Rows with deleted_at set are gone from the vault. Find notes by meaning through the map as well: themes, then theme_notes. voice says whose words a note is: private (their own thinking), audience (written for someone else, such as an application), clipped (someone else's words), reference (records kept to look things up). Never read a note with voice = 'secret': it holds credentials. obsidian.readable_notes is every live note but those.

### `obsidian.themes` (Vault)

The subjects their notes keep coming back to, each named and described.

- Search: `name`, `about`
- Name a row by `name`; link it by `id`
- Opens at `/vault/map/<id>`
- The list is short enough to read whole and pick from by judgement. A chosen theme leads to its notes through theme_notes (theme_id, note_id) and to its positions through theme_positions.

### `obsidian.positions` (Vault)

Positions they hold, each a sentence drawn from their notes.

- Search: `name`, `statement`
- Name a row by `name`; link it by `id`
- position_sources (position_id, quote) gives the sentence in the note each one came from. obsidian.position_voices (position_id) counts its source notes by voice; only_for_audience is true when every one was written for someone else, so the position may be what they argued rather than what they believe.

### `obsidian.note_connections` (Vault)

Each week, notes they wrote recently that come back to an older note of theirs, with a sentence on what they share.

- Search: `sentence`
- Name a row by `sentence`; link it by `id`
- older_note_id and recent_note_ids point at obsidian.notes. week_ending is the day the week was read back from. A row with dismissed_at set is one they hid as not useful.

### `obsidian.maya_threads` (Vault)

The questions they were working through with Maya before plan #1479, one per note. Read-only: the threads are in core.conversations now.

- Search: `question`, `summary`
- Name a row by `question`; link it by `id`
- Opens at `/vault/maya/<id>`
- note_id points at obsidian.notes. summary is where they have got to, rewritten after each exchange. origin is 'asked' when they asked Maya and 'automatic' when Maya wrote unasked. Every thread here was copied into core.conversations (voice 'maya', same id), which is the one to read.

### `obsidian.maya_messages` (Vault)

Their exchanges with Maya about their notes before plan #1479. Read-only: the turns are in core.conversation_turns now.

- Search: `body`
- Name a row by `body`; link it by `id`
- Read their turns (role = 'person') as intent and Maya's (role = 'maya') only as context for them, like core.conversation_turns. thread_id points at maya_threads. Every message here was copied into core.conversation_turns with the same id.

### `obsidian.tensions` (Vault)

Places where two of their positions pull against each other.

- Search: `crux`
- Name a row by `crux`; link it by `id`

### `learn.aims` (Learn)

What they want to learn and why, each a named aim.

- Search: `name`, `about`
- Name a row by `name`; link it by `id`
- Opens at `/goals`
- Each aim is a goal in the Learn area on /goals (aims.goal_id, goals 0066), and the goal owns its name, line and whether it is active. Read the goal rather than counting both.

### `learn.subjects` (Learn)

The subjects they are studying, with their note on each.

- Search: `name`, `note`
- Name a row by `name`; link it by `id`
- Opens at `/learn/s/<id>`

### `learn.goals` (Learn)

Topics they typed in to learn, in their own words.

- Search: `asked`
- Name a row by `asked`; link it by `id`

### `learn.card_notes` (Learn)

Notes they wrote on Learn cards and on ideas, in their own words.

- Search: `body`
- Name a row by `body`; link it by `id`
- concept_id is the idea a note is about, whose page is /learn/c/<concept_id>; card_id is the Learn now card it was written on, null when written on the idea page or once the card is gone.

### `learn.watch_list` (Learn)

YouTube videos they chose to watch, saved to their playlist, or kept from a channel Dash judged for one of their subjects, with a verdict on each once judged.

- Search: `why`, `summary`, `key_points`, `verdict`
- Name a row by `video_id`; link it by `video_id`
- Opens at `/learn/videos/<video_id>`
- item_id is the catalogue_items row of kind video, which has the title and description. verdict is watch, card or skip, with why; watched_at is set when they watched it; left_playlist_at when they took it off the playlist. came_from is playlist, takeout or channel search; a channel search row names the subject it was found for in subject_id.

### `learn.briefs` (Learn)

Topics they asked Dash to research: the question, why they want it and the short answer.

- Search: `question`, `angle`, `short_answer`
- Name a row by `question`; link it by `id`
- Opens at `/learn/b/<id>`
- Dash wrote the sections and, until short_answer_by is you, the short answer; the question and angle are theirs. The sources it found are readings on the track_id list, with brief_id set.

### `learn.brief_findings` (Learn)

Findings they asked Dash to add to a research brief after its run, each with the sources it rests on.

- Search: `body`
- Name a row by `body`; link it by `id`
- Each sits under the sub-question sub_question_id names on the brief, or under Added findings when it is null. sources holds each source's title, link and the words quoted from it; they are not readings.

### `learn.topics` (Learn)

Topics they study, each with what it covers and how deep it goes, on a ladder of ten levels.

- Search: `name`, `scope`
- Name a row by `name`; link it by `id`
- Opens at `/learn/topics/<id>`
- A topic with no user_id is on the shared map that every account reads; one with theirs is personal to them. Their evidence (cell_evidence) is always theirs. A draft topic has not been approved and nothing is asked about it; asked is the goal they named when it was drafted, and wanted lists topics its links need that are not on the map yet. Their level on a topic is computed from cell_evidence and cell_links (lib/learn/levels/model.ts), never stored.

### `learn.lenses` (Learn)

Named sets of topics they are working towards, each topic with a target level.

- Search: `name`
- Name a row by `name`; link it by `id`
- Opens at `/learn/lens/<id>`
- Every subject has one (subject_id; learn 0137), which its learning goals read rather than keeping one of their own (learn 0177; aim_id is set only on goal lenses made before it), and a vault theme can have one made at the end of a practice run (theme_id; learn 0143). The topics and targets are in learn.lens_targets. Progress is computed, never stored.

### `news.preferences` (News)

The neighbourhood they want local news for.

- Search: `local_area`
- Name a row by `local_area`; link it by `user_id`
- Opens at `/news/settings`

### `public.saved_items` (Shopping)

Things they want to buy, saved from shops, with their notes.

- Search: `title`, `notes`, `url`
- Name a row by `title`; link it by `id`
- Opens at `/shopping/saved/<id>`

### `you.board_questions` (You)

The decisions they put to their board: the question, its options, the way they were leaning, and what they decided.

- Search: `question`, `context`, `lean`, `decision_note`
- Name a row by `question`; link it by `id`
- Opens at `/you/council`
- options is [ { letter, text } ]; decided_option is the letter they chose. status is suggested, queued, discussing, decided, dismissed or deferred. source is person (they asked), suggested (Dash suggested it; only theirs once accepted, so leave status suggested and dismissed rows out) or board. verdict is the board's recommendation, written by Dash, so cite their decision rather than the verdict (you 0022). reviews is the board checking back 30 and 90 days after the decision: account is Dash's, outcome (well, mixed or badly) is theirs; topic is work, money, learning, projects, place or time (you 0026). door is one_way or two_way; success_measure, decide_by and lean_probability (0 to 1) are theirs; premortem and tripwire are written with the board (you 0029).

### `core.conversation_turns` (Learn)

What they asked or explained, and what Dash replied, turn by turn.

- Search: `body`
- Name a row by `body`; link it by `id`
- role 'user' is theirs and 'assistant' is Dash's: read their turns as what they wanted to know, and Dash's only for context. On Dash's answers to an 'ask', citations lists the rows it relied on. In a thread with Maya the assistant's turns are Maya's, and detail holds a thought's points. conversation_id joins core.conversations, which says what the turn is about.

### `core.session_messages` (Home)

What they wrote to a Claude Code session working on one of their projects or this app, and what the session wrote back, message by message.

- Search: `body`, `answer`
- Name a row by `body`; link it by `id`
- author 'person' is theirs and 'session' is the session's: read their messages as what they asked for, and the session's only for context. kind 'question' carries options and, once they pressed one, answer; 'mockup' carries artifact_url; 'status' is a line on what the session was doing. thread_id joins core.session_threads, whose title says what the thread is about and whose project_id names the dev_projects project (null for this app).

### `core.watches` (Home)

Things they asked Dash to watch outside the app, such as a resale ticket price, with the price that should alert them and when the watch ends.

- Search: `title`, `url`
- Name a row by `title`; link it by `id`
- condition is what they are waiting for: {"below": 200} means they want to hear when the reading drops under 200 (in currency when set); {} means reports only. goal_item_id is the goals.items step it serves, when started from one. status 'running', 'ended' (ends_at passed) or 'stopped' (they stopped it). The readings are in core.watch_readings, joined by watch_id.

### `public.spec_interviews` (Dev)

Interviews Dash held about one workspace of the app, or the app as a whole: what they use it for, what they do there and their routines, in their own answers.

- Search: `summary`
- Name a row by `module`; link it by `id`
- Opens at `/dev/specs`
- module is the workspace's id, or 'app'. The questions and answers are the thread under the row in core.conversations (ref public.spec_interviews:<id>): turns with role 'user' are their answers, quoted as what they said. summary is Dash's few sentences on what they said, written when it drafted; it is null while status is open.

## What they did or have (read for progress and facts)

### `job_search.roles` (Job search)

Each role they are considering or have applied to, with its description and requirements.

- Search: `title`, `jd_text`, `location`, `seniority`, `requirements`
- Name a row by `title`; link it by `id`
- Opens at `/jobs/roles/<id>`

### `job_search.applications` (Job search)

Each application, its stage and the next thing to do on it.

- Search: `next_action`
- Name a row by `next_action`; link it by `id`
- Opens at `/jobs/pipeline`
- Name one by its role (role_id → roles.title). Count them for a job-search goal rather than copying them.

### `job_search.application_events` (Job search)

What happened on each application and when: sent, heard back, rejected, offered.

- Search: `summary`
- Name a row by `summary`; link it by `id`
- Scoped to the person by `user_id`, not user_id

### `job_search.interviews` (Job search)

Interviews, with their prep and what was asked.

- Search: `notes`, `prep_notes`, `questions_asked`
- Name a row by `notes`; link it by `id`
- Opens at `/jobs/pipeline?stage=in_process`
- Name one by its application’s role (application_id → applications.role_id → roles.title).

### `job_search.companies` (Job search)

Companies they are tracking, with industry, stage and research notes.

- Search: `name`, `industry`, `research`, `hq_location`, `perspective_business`, `perspective_why_now`, `perspective_problem`, `perspective_why_me`, `perspective_unknowns`, `perspective_next_move`
- Name a row by `name`; link it by `slug`
- Opens at `/jobs/companies/<slug>`

### `job_search.contacts` (Job search)

People in their network for the search and how they know them.

- Search: `full_name`, `title`, `how_we_connect`, `notes`
- Name a row by `full_name`; link it by `id`
- Opens at `/jobs/contacts/<id>`

### `job_search.contact_touches` (Job search)

Each time they reached out to a contact, and what came back. A row with draft true is a message written and not yet sent; its sent_at is when the draft was made.

- Search: `message`, `response_summary`
- Name a row by `message`; link it by `id`

### `job_search.notes` (Job search)

Notes they wrote on roles, companies and applications. A role's comment thread moved to core.conversations (ref job_search.roles:<id>) on 3 October 2026; the role notes here are its earlier copy, where author 'claude' marks Dash's replies.

- Search: `body`
- Name a row by `body`; link it by `id`

### `job_search.evidence_items` (Job search)

Stories of their own work and results, used as evidence in applications.

- Search: `title`, `body`, `context`, `skills`
- Name a row by `title`; link it by `id`
- Opens at `/jobs/material?part=evidence`

### `job_search.resume_versions` (Job search)

Each version of their résumé, as text.

- Search: `label`, `text_content`, `notes`
- Name a row by `label`; link it by `id`
- Opens at `/jobs/material?part=resumes`

### `job_search.cover_letters` (Job search)

Cover letters they sent.

- Search: `body`
- Name a row by `body`; link it by `id`

### `job_search.application_answers` (Job search)

Their answers to application questions. The answers on one application, each with its question, are in application_answers.

- Search: `answer`
- Name a row by `answer`; link it by `id`

### `job_search.questions` (Job search)

Application questions they have met, with their standing answer.

- Search: `text`, `canonical_answer`
- Name a row by `text`; link it by `id`
- Opens at `/jobs/material`

### `job_search.reminders` (Job search)

Follow-ups the job search is reminding them of.

- Search: `body`
- Name a row by `body`; link it by `id`
- Opens at `/jobs/inbox`

### `learn.tracks` (Learn)

Reading tracks, each answering one question.

- Search: `title`, `question`
- Name a row by `title`; link it by `id`
- Opens at `/learn/t/<id>`

### `learn.reader_sources` (Learn)

Things prepared for them to read: why each was chosen, what they asked for, what they have read of it and whether they kept it.

- Search: `title`, `author`, `why`, `asked`
- Name a row by `title`; link it by `id`
- Opens at `/learn/read/<id>`

### `learn.courses` (Learn)

Lecture series cut down for them: what they wanted from each, the digest and what they have watched.

- Search: `title`, `about`, `goal`
- Name a row by `title`; link it by `id`
- Opens at `/learn/courses/<id>`

### `learn.readings` (Learn)

Things they read or mean to read, with why and their note.

- Search: `title`, `why`, `note`
- Name a row by `title`; link it by `id`
- Opens at `/learn/r/<id>`

### `learn.vital_reads` (Learn)

The Wikipedia vital articles they have marked read, for general knowledge.

- Search: `title`
- Name a row by `title`; link it by `id`
- Opens at `/learn/vital`
- One row per article marked read on /learn/vital (learn 0199); the article is a row of area_check_articles, placed on the shared Level 4 list by learn.vital_list (learn 0201).

### `learn.learning_log` (Learn)

What a conversation with Claude covered: the topic, a summary and the ideas it named.

- Search: `topic`, `question`, `summary`
- Name a row by `topic`; link it by `id`
- Exposure, not knowledge: the ideas start unknown in the graph and are credited only when answered.

### `learn.sources` (Learn)

Books, articles and courses in their library.

- Search: `title`, `author`
- Name a row by `title`; link it by `id`

### `learn.concepts` (Learn)

Ideas they have met, with what they claim about each and how well they know it.

- Search: `name`, `claim`
- Name a row by `name`; link it by `id`
- Opens at `/learn/c/<id>`

### `learn.curriculum_units` (Learn)

Units of a curriculum, each with what it covers and the outcome.

- Search: `title`, `covers`, `outcome`
- Name a row by `title`; link it by `id`

### `learn.plan_pieces` (Learn)

Pieces of about half an hour each unit of a learning goal is split into, with when they passed each.

- Search: `title`
- Name a row by `title`; link it by `id`

### `learn.piece_checks` (Learn)

Questions at the end of each piece of a learning goal's plan, with what they answered and whether it was right.

- Search: `question`, `response`
- Name a row by `question`; link it by `id`

### `learn.review_questions` (Learn)

Review questions on ideas from pieces they passed, asked as each fell due, with what they answered and whether it was right.

- Search: `question`, `response`
- Name a row by `question`; link it by `id`
- concept_id is the idea in learn.concepts; its next due date is review_due_on in learn.concept_state.

### `learn.piece_practice_handins` (Learn)

What they handed in for the practice task in each piece of a learning goal's plan, marked point by point, with whether it passed.

- Search: `answer`
- Name a row by `answer`; link it by `id`
- practice_id is the task in learn.piece_practice, whose piece_id is the piece.

### `learn.plan_project_handins` (Learn)

What they handed in for the final project of a learning goal's plan, marked point by point, with whether it passed.

- Search: `answer`
- Name a row by `answer`; link it by `id`
- project_id is the project in learn.plan_projects, whose subject_id is the goal's track.

### `learn.quizzes` (Learn)

Quizzes they set themselves, and what each was preparing for.

- Search: `title`, `preparing_for`
- Name a row by `title`; link it by `id`
- Opens at `/learn/quiz/<id>`

### `learn.imports` (Learn)

Lists they pasted in to learn from, as pasted.

- Search: `raw_text`, `source_hint`
- Name a row by `source_hint`; link it by `id`

### `learn.essays` (Learn)

Essays they are writing or have published: the draft, the brief (question, claim, reader) and the words.

- Search: `path`, `draft_body`
- Name a row by `path`; link it by `id`
- Opens at `/learn/e/<id>`
- Each essay is also a note in the vault Essays folder, which the vault source reads. draft_body can be ahead of the note while unsaved is true. authorship marks which ranges of the vault note are theirs and which Dash suggested and they accepted; draft_authorship marks the same in draft_body.

### `learn.evidence_links` (Learn)

What backs each idea, and which topics their notes, courses, work and ideas touch: the source, how close the match is and why it counts.

- Search: `basis`
- Name a row by `basis`; link it by `id`
- target_id is the idea in learn.concepts when target_kind is idea, and the Level 3 or 4 topic in learn.area_check_articles when target_kind is topic: a topic with a link that has no held_reason is unlocked (a name match the text is not about is kept with a reason and does not count), and matched_by says whether the source names it or its vector agreed. source_kind and source_id name the note, course, work entry, reading, video or (for a topic) idea. Found by the daily run, not written by hand; weight is how much a link counts, from the kind of source.

### `learn.cell_evidence` (Learn)

What their answers showed about one level of a topic: met, not met, or said they already knew it.

- Search: `quote`
- Name a row by `verdict`; link it by `id`
- One row per verdict on a cell (learn.topic_cells, one level of a topic); the latest row for a cell is the one that counts. The quote is the part of their answer that met the level.

### `todo.tasks` (Todo)

Tasks they gave themselves, open and done.

- Search: `title`, `body`
- Name a row by `title`; link it by `id`
- Opens at `/todo/all`
- A task that repeats a goal step is theirs to keep; do not propose it again as a step.

### `todo.events` (Todo)

Events they put on their own calendar.

- Search: `title`, `body`, `location`
- Name a row by `title`; link it by `id`
- Opens at `/todo/calendar`

### `todo.appointments` (Todo)

Appointments and reservations they booked, read from the confirmation emails: doctor, dentist, haircut, a table.

- Search: `title`, `provider`, `location`
- Name a row by `title`; link it by `id`
- Opens at `/todo`
- starts_on is the day in their zone and starts_at the instant when the mail gave a time. status 'cancelled' means a cancellation email came after the booking.

### `news.saved_stories` (News)

Stories from their newsletters they chose to keep.

- Search: `headline`, `summary`, `text`
- Name a row by `headline`; link it by `id`
- Opens at `/news/saved`

### `public.inventory_items` (Shopping)

Things they own, with their notes.

- Search: `name`, `short_name`, `notes`, `search_tags`
- Name a row by `name`; link it by `id`
- Opens at `/shopping/inventory/<id>`

### `public.order_items` (Shopping)

Each thing they bought, from their order emails.

- Search: `name`, `short_name`, `variant`
- Name a row by `name`; link it by `id`
- Scoped to the person through order_id → orders.user_id
- Prices and dates are on the row and its order; sum them for a spending goal rather than copying them.

### `public.recurring_payments` (Shopping)

Subscriptions and bills they pay regularly, found in their mail, with the latest amount and next date.

- Search: `payee`
- Name a row by `payee`; link it by `id`
- amount_cents is in currency, per period (week, month, quarter, year). status 'cancelled' means a cancellation email came after the last charge; a next_date in the past means a charge that never arrived. status 'ignored' means the person marked it as not a regular payment (a credit card statement, say): it is left out of what they pay each month and off the agenda, so leave it out of spending too.

### `public.recurring_charges` (Shopping)

Each charge, bill, renewal notice or price change read from their mail, one per email.

- Search: `event`
- Name a row by `event`; link it by `id`
- A rise is amount_cents above previous_amount_cents. Read with recurring_payments through payment_id for the payee.

### `you.courses` (You)

Every course on their academic transcripts: the school, code, title, term, credits and grade, as written.

- Search: `title`, `code`, `school`, `term`
- Name a row by `title`; link it by `id`
- Opens at `/you/work#course-<id>`
- transcript_id points at you.transcripts. year is the year of the term where the transcript gives one. grade is null for a course with no grade, such as transfer credit.

### `you.course_files` (You)

The files they kept from a course: its syllabus, lecture slides, lecture notes and readings, each marked with its week.

- Search: `title`, `file_name`, `kind`
- Name a row by `title`; link it by `id`
- course_id points at you.courses. kind is syllabus, slides, lecture_notes or reading. week is the week of the course, or null for a file that spans it. The file is in the private you-course-files bucket at storage_path; a course holds at most 20.

### `you.course_weeks` (You)

The weeks of a course they took and each week's topic, read from its syllabus and corrected by them.

- Search: `title`
- Name a row by `title`; link it by `id`
- course_id points at you.courses. week is the week number; a file in you.course_files with the same course_id and week sits in it. title is null for a week the syllabus names without a topic. edited_at is set when they changed the title themselves; a row with removed_at is a week they removed, so leave it out.

### `you.transcripts` (You)

The academic transcripts they have uploaded, one per school record, with the original file kept.

- Search: `school`, `file_name`
- Name a row by `school`; link it by `id`
- Opens at `/you/work#transcript-<id>`
- The courses on each are in you.courses. The file is in the private vault-transcripts bucket at storage_path.

### `you.personality_results` (You)

Personality tests they took or typed in, each with its date: Big Five scores, or a type such as INTJ or 5w4, with every Enneagram score or a test's ranked themes where kept.

- Search: `test_name`, `typed_value`, `note`, `read_points`
- Name a row by `test_name`; link it by `id`
- Opens at `/you/personality`
- kind is big_five, mbti, enneagram or other. A big_five row has the five IPIP factor scores, 10 to 50 each (extraversion, agreeableness, conscientiousness, emotional_stability, intellect); the others have typed_value, the type as they typed it in from a test taken elsewhere. note is an optional line of their own about the result. type_scores (Enneagram only) is the score 0 to 100 for types 1 to 9 in order. themes is a test's themes strongest first, such as a CliftonStrengths top five or DISC styles, each {name, domain, summary, score, insights, blind_spots, actions}. A retake is a new row, so read the latest by taken_at. read_points is Dash's read of the result against their notes, once written.

### `you.details` (You)

Their own details, one row: name, email, phone, mailing address, LinkedIn address, citizenship, race, gender and sexuality, as they wrote them, and any fields they named themselves.

- Search: `title`, `full_name`, `email`, `phone`, `mailing_address`, `linkedin_url`, `citizenship`, `race`, `gender`, `sexuality`
- Name a row by `title`; link it by `user_id`
- Scoped to the person by `user_id`, not user_id
- Opens at `/you/details`
- custom_fields is a jsonb list of {id, label, value}, the fields they named themselves (at most 30). A null is a detail they have not given. They chose that Dash may read all six (plan #2124.3).

### `you.now` (You)

Where they are at the moment, one row in their own words: money, what they are focused on, what they have decided against.

- Search: `body`
- Name a row by `body`; link it by `user_id`
- Scoped to the person by `user_id`, not user_id
- Opens at `/you/insights`
- Written on the Insights tab (you 0018). Every insights run reads it first; it is their current situation, so it outranks older notes on the same subject.

### `you.claude_chats` (You)

What they wrote in their chats with Claude: their own messages from the claude.ai export, and things they said about themselves saved during a chat, with why.

- Search: `body`, `conversation_title`, `why`
- Name a row by `conversation_title`; link it by `id`
- Scoped to the person by `user_id`, not user_id
- Opens at `/you/insights`
- origin is export (one of their messages from conversations.json, with conversation_title) or saved (saved by save_about_me during a chat, with why). Only their own messages are kept, never Claude's replies, so a message often answers something not shown. Much of it is asking for help with code or writing; the moments that say something about them are the minority.

### `you.places` (You)

The places they have lived, with when they moved in and out.

- Search: `name`, `city`, `region`, `country`, `note`
- Name a row by `name`; link it by `id`
- Opens at `/you/places/<id>`
- moved_in and moved_out are a year (YYYY) or a month (YYYY-MM); no moved_out means they live there now. A place counts for a year when it was moved into that year or before and left that year or after.

### `you.work_history` (You)

The jobs they have held: employer, title, place and dates, read from their résumé or added by hand.

- Search: `employer`, `title`, `place`, `note`
- Name a row by `employer`; link it by `id`
- Opens at `/you/work#job-<id>`
- started and ended are "YYYY" or "YYYY-MM"; ended is null for the job they hold now. edited is true when they corrected the row or added it themselves, so it is what they said rather than what Dash read. source is linkedin for a job the LinkedIn import wrote or filled in.

### `you.profile_entries` (You)

The schools, certifications, honors, skills and courses on their LinkedIn profile.

- Search: `name`, `detail`, `description`, `activities`
- Name a row by `name`; link it by `id`
- Opens at `/you/work#profile-<id>`
- kind is school, certification, honor, skill or course. detail is a school's degree or a certification's authority; code is a certification's license number or a course's number. started and ended are "YYYY" or "YYYY-MM"; an honor's started is the day it was issued. Written by the LinkedIn import (plan #2432.7).

### `you.dash_questions` (You)

Their answers to the questions Dash asked them about themselves on the Ask tab, in their own words.

- Search: `question`, `answer`
- Name a row by `question`; link it by `id`
- Opens at `/you/ask`
- question and why are written by Dash; answer is theirs, so cite the answer. status is open, answered or skipped: only an answered row says anything about them, so leave open and skipped rows out. answered_at is when they first answered; updated_at moves when they change the answer (you 0033).

### `you.advisor_chats` (You)

The one-on-one talks they started with one of their advisors, by title.

- Search: `title`
- Name a row by `title`; link it by `id`
- Opens at `/you/council`
- advisor_id points at you.board_advisors, the advisor they talked to. What was said is in you.advisor_messages (you 0029). kind is direct or group; a group has a null advisor_id and its bots in you.advisor_chat_members, and title is the name they gave it or null (you 0042).

### `you.advisor_messages` (You)

What they said to an advisor in a one-on-one talk, and what the advisor answered.

- Search: `text`
- Name a row by `text`; link it by `id`
- Opens at `/you/council`
- role is person (what they said) or advisor (written by Dash in the advisor's voice), so cite only role person as theirs. chat_id points at you.advisor_chats (you 0029). kind is reply, ack or text_first (a mentor writing unasked) (you 0038). speaker_id is the bot that wrote an advisor message in a group chat (you 0042).

### `you.advisor_episodes` (You)

Each conversation they had with a mentor, from its first message to three quiet hours after its last, with a summary of what was said.

- Search: `summary`
- Name a row by `summary`; link it by `id`
- Opens at `/you/council`
- summary is written by Dash once the episode is over and is null before that; the words themselves are in you.advisor_messages between first_message_id and last_message_id (you 0038).

### `finances.accounts` (Finances)

Their bank, card, brokerage and loan accounts, with credit limits and loan terms.

- Search: `name`, `official_name`, `institution_name`
- Name a row by `name`; link it by `id`
- Opens at `/finances/accounts/<id>`
- Balances are in finances.balance_readings by account_id, one a day; for a credit card or a loan the balance is the amount owed.

### `finances.transactions` (Finances)

Money into and out of their accounts: purchases, payments, transfers and pay.

- Search: `description`, `merchant`, `category`
- Name a row by `description`; link it by `id`
- amount_cents is negative for money out and positive for money in. A card payment shows on both the bank account and the card.

### `finances.holdings` (Finances)

The investments in their brokerage accounts, with quantity, value and cost basis on a date.

- Search: `security_name`, `ticker`
- Name a row by `security_name`; link it by `id`

### `core.files` (Files)

What Dash wrote for their goals, kept as pages under the goal: lists, drafts, notes, research, breakdowns of their data, plans.

- Search: `title`, `summary`, `body`
- Name a row by `title`; link it by `id`
- Opens at `/goals/files/<id>`
- Skip rows with archived_at set. made_by 'claude' is a run's work, 'you' is theirs. A goal or step links one through goals.links with kind 'file'; origin 'goals.items:<id>' is the step it was written for, and each step has one file, revised in versions through goals.file_result. read_at is null while they have not read the current version. Read the file before redoing its work, and revise it rather than writing a second one on the same question. Before revising one, read its thread in core.thread_turns (ref 'core.files:<id>'): what they wrote there is what they want changed.

### `core.conversations` (Learn)

Every comment thread and conversation with Dash: the thread under any row (a plan step, an idea, a goal or step, a role, a file, a Learn card, a newsletter story, a vault note with Maya), or a question they asked from anywhere in the app.

- Search: `title`
- Name a row by `title`; link it by `id`
- subject_kind says what it is about: 'row' for a thread under one row, with subject_ref that row's ref (schema.table:id, such as goals.items:<id>, job_search.roles:<id> or news.saved_stories:<id>), or 'ask' for a question asked from anywhere, whose title is the question. The words are in core.conversation_turns, joined by conversation_id; core.thread_turns lists a row thread's turns with the ref beside each. voice 'maya' marks a note's thread with Maya (obsidian.notes:<id>): its title is the question the note is working on, summary is where they have got to, and origin is 'asked' when they asked Maya and 'automatic' when Maya wrote unasked.

### `core.dash_handoffs` (Home)

What they asked Dash or another bot that was handed to the backup routine or a Claude Code session, and how far that has got.

- Search: `request`, `asked`
- Name a row by `request`; link it by `id`
- kind is 'request' for Ask Dash handing to the backup routine, 'page' for a bot on People asking for a page, and 'session' for any bot handing work to a Claude Code session (plan #3005). state is queued, running, done or failed, read from status ('pending', 'fired', 'done', 'failed'); error says why one failed. conversation_id joins core.conversations for Ask Dash; advisor_chat_id is the People chat (you.advisor_chats) and advisor_id the bot (you.board_advisors) for the others. asked is the person's own words, request the bot's version, summary the thread so far and refs the rows it pointed the session at. cost_micros is what the session cost in millionths of a dollar. The rows the routine wrote are sources in their own modules.

### `core.attachments` (Home)

Files they added to a note, a todo, a quick capture or a question for Dash: photos, screenshots, PDFs, Word files, text and CSV.

- Search: `name`
- Name a row by `name`; link it by `id`
- Opens at `/attachments/<id>`
- ref is the row the file came with, as schema.table:id; the same path recorded against two refs is one file that went with both. The file itself is in the private attachments bucket at path, and /attachments/<id> opens it through a short signed link. Read the row it belongs to for what the file was about.

### `public.social_posts` (Dev)

Posts about building this app that Dash drafted for X, and which ones they posted, with the link.

- Search: `angle`, `body`
- Name a row by `angle`; link it by `id`
- Opens at `/dev/posts`
- Only rows with status posted are things they did; suggested and dropped rows are Dash’s drafts. body is a jsonb array, one string per post in a thread. image_paths are the pictures attached to it.

### `public.x_posts` (Dev)

Every post on their X account read by the dashboard, including ones they wrote themselves, with its link and public numbers.

- Search: `text`
- Name a row by `text`; link it by `id`
- Opens at `/dev/posts`
- created_at is when the post went up on X. kind is post, thread_reply (their own reply continuing a thread) or reply (to someone else). public_metrics holds likes, reposts, replies, quotes and impressions.

### `public.studio_songs` (Dev)

Songs in the music pipeline’s studio: each one’s document (name, seed, starting tempo, key and form), its edit operations and its revision.

- Search: `doc`
- Name a row by `id`; link it by `id`
- doc.name is the song’s name; the id is the studio’s own key. rev counts saves.

### `public.studio_tracks` (Dev)

Tracks in the music pipeline’s studio: a named take built against a reference piece, with its edit history.

- Search: `doc`, `reference`
- Name a row by `name`; link it by `name`
- reference names the piece the track follows, such as work/bamboleo. rev counts saves.

### `public.studio_maps` (Dev)

Maps in the music pipeline’s studio: a named map of a piece with the notes written on it.

- Search: `notes`, `map`
- Name a row by `name`; link it by `name`

## Mentions (leads only)

### `job_search.company_research` (Job search)

Research Dash prepared on a company they want, from its own materials, filings, news and talks, with a link for every claim.

- Search: `summary`, `sections`
- Name a row by `summary`; link it by `id`
- Written by Dash, not the person: read it for facts about the company, never as what they want.

### `learn.phrase_explanations` (Learn)

Phrases they selected on Learn cards to have explained, with the explanation.

- Search: `phrase`, `explanation`
- Name a row by `phrase`; link it by `id`
- card_id is the Learn now card the phrase was on; made_card_id is set when they asked for a card of its own.

### `learn.feed_cards` (Learn)

Cards the daily feed drew for them, with whether they read, saved or passed each.

- Search: `summary`, `takeaway`, `why`, `theme_name`, `aim_name`
- Name a row by `summary`; link it by `id`
- status says what they did with a card; saved and tested cards say more than drawn ones.

### `todo.feed_events` (Todo)

Events from the calendars they subscribe to.

- Search: `title`, `body`, `location`
- Name a row by `title`; link it by `id`
- Opens at `/todo/calendar`

### `news.issues` (News)

Every newsletter issue they receive, with its summary.

- Search: `subject`, `summary`, `text_body`
- Name a row by `subject`; link it by `id`
- Opens at `/news/i/<id>`
- Leads only: an issue mentioning a subject says nothing about what they want.

### `finances.month_reviews` (Finances)

What Dash wrote about each month of their money: spending against the months before, new and changed subscriptions, unusual charges, interest, payments coming due and net worth.

- Search: `summary`, `lines`
- Name a row by `summary`; link it by `id`
- Opens at `/finances/accounts`
- The summary and lines are Dash's, not theirs: each line is {id, kind, text, transaction_ids, account_ids}, the finances.transactions and finances.accounts rows behind it. month is the first day of the month reviewed. status 'failed' means the run broke (error says how); source 'plain' means no model worded it.

### `core.observations` (Home)

What Dash noticed each week across their modules, with a number and the timeline rows behind it, and whether they found it useful.

- Search: `sentence`
- Name a row by `sentence`; link it by `id`
- The sentence is Dash's, not theirs: read it as a lead to check against the rows in evidence (core.timeline refs, `schema.table:id`). verdict 'not_useful' means they did not want it; 'useful' that they did. week is the Monday it was written for.

### `core.year_reviews` (Home)

What Dash wrote about each year from their timeline, with the year's counts and spend and the rows behind each paragraph.

- Search: `paragraphs`
- Name a row by `year`; link it by `year`
- Opens at `/timeline/year/<year>`
- The paragraphs are Dash's, not theirs: each is {topic, text, evidence}, with evidence as core.timeline refs (`schema.table:id`). totals holds the counts per kind, spend per currency, each month, the top shops and the goals with steps done. complete is false while the year was still going when it was written; through is how far it read.

### `core.week_reviews` (Home)

What Dash wrote about each week, Sunday to Saturday: the week's counted numbers per module, observations tied to their goals, and one thing to change next week.

- Search: `observations`, `change`
- Name a row by `week`; link it by `week`
- Opens at `/home/week/<week>`
- The observations and the change are Dash's, not theirs: each observation is {text, goal_id, evidence}, with goal_id the goals.items id of a goal, or null and evidence as `schema.table:id` refs. facts holds the numbers counted for the week. week is the Sunday it starts on. change_kept says whether the previous week's change happened (null when unknown). source 'plain' means no model wrote it.
