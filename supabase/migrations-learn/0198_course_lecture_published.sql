-- learn 0198: when each course video was posted.
--
-- A course mixes talks from 2011 with ones from last month, and a clip about
-- a market, a tax rule or a tool is only as good as its date. The lesson page
-- shows the month and year beside each clip, read from published_on, which
-- `npm run learn:course -- dates <id>` fills from TranscriptAPI's video
-- metadata (one credit a video). Those calls go in the same ledger as
-- transcripts, under the outcome 'metadata', so the month's credit meter
-- counts them.

alter table learn.course_lectures
  add column if not exists published_on date;

comment on column learn.course_lectures.published_on is
  'The day YouTube says the video was posted, or null until learn:course dates fills it.';

alter table learn.transcript_calls
  drop constraint if exists transcript_calls_outcome_ck;

alter table learn.transcript_calls
  add constraint transcript_calls_outcome_ck check (outcome in (
    'fetched', 'no-transcript', 'out-of-credits', 'rate-limited', 'unauthorized', 'error', 'metadata'
  ));
