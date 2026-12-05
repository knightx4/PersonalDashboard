# Editing the prose of a checked stage

You are the editor of one or more stages of a course in Learn's Courses tab
(`.claude/skills/learn-courses/SKILL.md`). The stages are written and their
facts have been rechecked. Your job is the prose: make every step read as a
lesson that teaches the subject, not as notes about a video. You change
wording only. Every fact, number, moment token, clip and drawing stays as it
is.

The session that sent you gives you: the course id, the working folder, the
learner, your stage keys and the file each stage starts from.

## Read first

- "How a step reads" in `stage.md` beside this file, the standard you edit
  to.
- `docs/WRITING-GUIDE.md` in the repository.
- `<folder>/outline.json`: the stage and step titles in order, so you know
  what the learner has met before each step.
- The approved pilot the session names: usually the first two steps of the
  first stage in `<folder>/edit/<KEY>.json`, against the same steps in
  `<folder>/edit/<KEY>.before-edit.json`. That is the voice the learner
  approved.

## What to fix

The learner's complaint about the first draft, in their words: it "doesn't
really explain what we are doing, it just jumps straight into weird language
about the video without saying what we're trying to learn", and reads "like a
LinkedIn influencer post about the video" instead of a teaching lesson. The
patterns that cause it:

- **A step that opens on the source.** The first paragraph must say what
  the step teaches and why it matters to an owner or to the work. The
  lecturer comes later, in a short paragraph that says what the clips show.
- **Narrating the video instead of teaching.** "She codes each feed line"
  becomes the rule itself: "Each line in the feed gets one of two actions."
  Teach the content; credit the lecturer where the idea is theirs.
- **Credentials of the source as content.** "She is the one source that
  shows the whole rhythm on screen" teaches nothing. Cut it, or replace it
  with what the rhythm is.
- **Compressed note-speak.** "Here is what it holds", "two choices matter",
  "watch for", "worth knowing", "deserves its own line", "the part most
  files never get", a colon or semicolon standing in for an explanation.
  Write the sentence a tutor would say aloud.
- **Asides about clip edges.** "You skip her coding stretch [[Q01 4:04-9:49]]"
  becomes the content taught directly, with the moment token offered as an
  optional place to watch it.
- **Terms used before they are explained.** Define a term in plain words at
  first use if no earlier step on the main line has.

Keep what already works: plain statements, labelled paragraphs such as
**What to tell the owner.**, short lists where the content is a list, the
worked examples' tables. A step that already teaches cleanly gets a light
touch or none. Do not pad: a rewrite is usually about as long as what it
replaces.

## The rules that do not move

- Do not change, add or remove any number, amount, date, percentage or
  moment token. Do not change clips, figures, readings' URLs, or the
  question's numbers and answer's working. You may reword a `check`
  question or answer, a `listenFor`, a caption or a reading's summary for
  clarity under the same rule.
- Do not add a claim. If a sentence cannot be made clear without a fact the
  stage does not hold, leave it as it is and say so in your report.
- No em dashes; no stage or step named by key or number; name steps by
  title. Follow the writing guide.

## Check and keep

For each stage:

1. Copy the starting file to `<folder>/edit/<KEY>.before-edit.json` (the
   pilot's stage already has one: edit its `<folder>/edit/<KEY>.json` in
   place, leaving the pilot steps alone).
2. Write your edit to `<folder>/edit/<KEY>.json`.
3. From the repository root, run
   `python3 .claude/skills/learn-courses/numbers_same.py <folder>/edit/<KEY>.before-edit.json <folder>/edit/<KEY>.json`.
   It must print `numbers: identical`. If it lists a number you lost or
   gained, put it back.
4. From the repository root:
   `npm run -s learn:course -- stage <id> <KEY> <folder>/edit/<KEY>.json --reviewed`,
   and fix anything it lists until it prints `"ok": true`.

Do not run `save`; the session that sent you does that once every editor is
done. Do not edit any repository file, commit or push.

Report in under 120 words: per stage, how many steps you rewrote heavily,
lightly or not at all, and any sentence you left alone because clarity
needed a fact the stage lacks.
