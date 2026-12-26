# Writing a concept course

A concept course is written from a map of topics and concepts, with no
lecture series behind it (`docs/LEARN-DIGEST-SPEC.md`, "Concept courses").
Write one when the person wants to learn a subject and has not named a
series of videos to digest. The spec has the shape, the layers and the
limits. This file is how to write it so that someone new to the subject can
follow it.

On 25 December 2026 the person pressed Start on a course about partnerships.
The first lesson was a table of what each change of tax classification is
treated as. They wrote: "it just started and I have no idea what it was
talking about. Like it's talking about changing classification and I don't
know why". Every rule in the lesson was right. Nothing had said what a
partnership was.

## Topic one starts from zero

Write it for someone clever who has never met the subject, whatever the
goal says about their background. Knowing accounting is no reason to know
what an LLC is. The first topic has these lessons, in about this order:

1. The plainest question the subject answers, and why anyone has to ask it.
2. What the things in it are, and the names people confuse.
3. One ordinary case from start to finish, in round numbers.
4. The two or three ideas every later topic leans on, one lesson each. Prove
   each with a small sum, such as a sale that would otherwise be taxed twice.
5. The course as a list of questions: each later topic, and the question it
   answers in the running case. The words that keep coming back go here too.

It carries no warm-up: a question about things nobody has explained yet is a
bad first screen. Exceptions, form numbers and exam points belong in `fine`.

## Every topic opens by setting the scene

The person asked for this on 26 December 2026, as the default for every
course: "more context within each lesson and maybe like a whole little intro
lesson introducing a whole segment/section too". The economics course had
started its Keynes topic on why slumps last, without the 1930s.

- **An intro lesson for each topic**, first in it and marked `intro: true`.
  Its `context` says what was going on (in the world, or in the business) and
  what people believed or did until then. Its `how` gives the big idea in
  plain words, explains the few terms the topic keeps using, and lists the
  lessons to come by the question each answers. Its example puts the running
  case in that situation. It teaches no rule or theory of its own.
- **A `context` layer in every other lesson**, 60 to 120 words. Say who this
  person was or where the rule came from, what had just happened, and why
  the question was live. Tie it to the lesson before. It adds what the rest
  of the lesson does not say, so it never repeats the gist.
- A lesson that is only a test needs neither.
  `lib/learn/courses/migrated-digests.test.ts` checks both.

## Every topic and lesson says why before what

- A topic's `about` opens on the question it answers for someone real.
- A gist opens on a situation or a problem ("Dev's servers come with a loan
  that Harbor agrees to pay off"), then what happens and what it is called.
  It never opens on the rule. A reader who stops after the gist should be
  able to say why the lesson exists.
- Explain a term in the sentence where it is first used, and put the name
  after the idea. Bold it there. If a term cannot be avoided before its own
  lesson, give it a plain half-sentence and name the topic that covers it.
- Where the rules are dense, `how` opens with a block titled "The idea
  first": the plain version, with a comparison or a small sum, and why the
  rule has to exist. A block titled "The rules" follows with the detail.
- Titles name the idea in plain words. A code section goes in brackets, if
  it is there at all.
- Point at another topic or lesson by its name, never a letter or number.
- An item that only makes sense later goes later, even where a textbook
  lists it first.

## Optional videos

Look for a good YouTube video for the lessons where one would help, and add
it as a `watch` block in `extra`. The person asked for these on the economics
course (26 December 2026), after turning down older courses built from clips
cut out of the middle of talks. So:

- Use a whole video that makes sense to someone who has read only this
  lesson. Prefer short ones, from a known channel, a university, or the
  thinker in person. Most lessons can go without.
- Open each video's page and check the title, the channel and what it covers.
  Never write an id from memory.
- Read the whole transcript of each one (the Transcript API connector) before
  it goes in. On the economics course four of the first 32 picks turned out to
  get their subject wrong, all from well-known channels. Drop those, and
  where a good video slips on a fact, say so in `why`.
- `why` says in a sentence what it adds. Where the maker has a side, say so,
  and over a course let the sides balance.

## The cold read

Before a course is saved, read the first topic and then every gist in order,
as someone who knows nothing but what the page has said so far. List each
term used before it is explained, and each lesson whose first two sentences
do not say why it is there. Fix them all and read again. Where you may send
a subagent, give this job to one that has only the course's text, since the
writer already knows what everything means.

Then check the numbers: the worked examples agree with each other and with
the running case, and every sum adds up.

## Changing a course that is already there

- Update the row with a migration, against `core.dev_owner_id()`, holding
  the digest `checkDigest` returns, so every step has its key and minutes.
- When lessons move, their keys change. Carry the finished lessons in
  `progress` to the new keys (learn 0214 does this).
- Text that changes loses its recording. Record it again with
  `scripts/learn-audio.ts` and `scripts/learn-audio.py`.
