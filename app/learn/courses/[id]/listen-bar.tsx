'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play, SkipBack, SkipForward, Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/field';
import { Segmented } from '@/components/ui/segmented';
import { cn } from '@/lib/cn';
import { RECORDED, RECORDED_VOICE } from '@/lib/learn/courses/audio-files';
import {
  audioName,
  bestVoice,
  pieces,
  topicStarts,
  type Segment,
} from '@/lib/learn/courses/speech';

/**
 * Listening to a concept course (docs/LEARN-DIGEST-SPEC.md, "Listening"),
 * for when the person is doing something else. The player runs the segments
 * one after another to the end with no press between them; a section's own
 * Listen button (`ListenSection`) plays that one segment and stops. A segment
 * recorded ahead of time (public/learn-audio, scripts/learn-audio.ts) plays
 * as a sound file, which keeps going with the phone locked and shows on the
 * lock screen like a podcast; any other segment, or every segment when the
 * person picks one of the device's voices, is read by the device itself. A
 * topic's own button elsewhere on the page starts the run at that topic
 * (`startListening`).
 *
 * The voice and speed are kept in this browser. While the device's voice
 * reads, the page asks the device to keep the screen on, because a phone that
 * locks stops a page's speech.
 */

const VOICE_KEY = 'learn.listen.voice';
const RATE_KEY = 'learn.listen.rate';
const RATES = [1, 1.15, 1.3, 1.5, 1.75, 2] as const;
const START_EVENT = 'learn-listen-start';
const ONE_EVENT = 'learn-listen-one';
/** The voice setting that means the recordings, where a segment has one. */
const RECORDED_CHOICE = 'recorded';
const noop = () => () => undefined;
/** About how fast the device's voice reads, for a segment with no recording to time. */
const SECONDS_PER_CHAR = 1 / 15;

/** Start the page's player at a topic, from a button outside it. */
export function startListening(topic: number) {
  window.dispatchEvent(new CustomEvent(START_EVENT, { detail: topic }));
}

type WakeLock = { release: () => Promise<void> };

/** This browser's English voices, kept as one list until the device says they changed. */
let voiceCache: SpeechSynthesisVoice[] = [];
const NO_VOICES: SpeechSynthesisVoice[] = [];
function subscribeVoices(changed: () => void) {
  if (!('speechSynthesis' in window)) return () => undefined;
  const load = () => {
    voiceCache = window.speechSynthesis
      .getVoices()
      .filter((voice) => voice.lang.toLowerCase().startsWith('en'));
    changed();
  };
  load();
  window.speechSynthesis.addEventListener('voiceschanged', load);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
}

/** A choice kept in this browser, read as the page renders and written by `remember`. */
const SAVED_EVENT = 'learn-listen-saved';
function subscribeSaved(changed: () => void) {
  window.addEventListener(SAVED_EVENT, changed);
  return () => window.removeEventListener(SAVED_EVENT, changed);
}
function remember(key: string, value: string) {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event(SAVED_EVENT));
}

function minutesLabel(seconds: number): string {
  return seconds < 90
    ? `${Math.max(1, Math.round(seconds / 60))} min`
    : `${Math.round(seconds / 60)} min`;
}

export function ListenBar({
  segments: gists,
  full,
  title,
  course,
}: {
  segments: Segment[];
  /** The same run read in full, offered beside it (the course's overview page). */
  full?: Segment[];
  title: string;
  /** Shown on the lock screen under each segment's name. */
  course: string;
}) {
  const [depth, setDepth] = useState<'gists' | 'full'>('gists');
  const segments = depth === 'full' && full ? full : gists;
  const names = useMemo(
    () =>
      segments.map((segment) => {
        const name = audioName(segment.text);
        return RECORDED.has(name) ? name : null;
      }),
    [segments],
  );
  // How long each segment runs: its recording's length, or a guess from its words.
  const lengths = useMemo(
    () =>
      segments.map(
        (segment, at) =>
          (names[at] && RECORDED.get(names[at]!)) ||
          Math.max(3, segment.text.length * SECONDS_PER_CHAR),
      ),
    [segments, names],
  );
  const recorded = names.some(Boolean);
  const speaks = useSyncExternalStore(
    noop,
    () => 'speechSynthesis' in window,
    () => false,
  );
  const voices = useSyncExternalStore(
    subscribeVoices,
    () => voiceCache,
    () => NO_VOICES,
  );
  const voiceName = useSyncExternalStore(
    subscribeSaved,
    () => localStorage.getItem(VOICE_KEY),
    () => null,
  );
  const savedRate = useSyncExternalStore(
    subscribeSaved,
    () => Number(localStorage.getItem(RATE_KEY)),
    () => 1,
  );
  const rate = (RATES as readonly number[]).includes(savedRate) ? savedRate : 1;
  const [at, setAt] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  // How far through the segment playing, from 0 to 1, for its stretch of the bar.
  const [through, setThrough] = useState(0);
  // Each start or stop is a new run; an utterance from an older run that ends late is ignored.
  const run = useRef(0);
  const wake = useRef<WakeLock | null>(null);
  const playRef = useRef<(from: number, only?: boolean) => void>(() => undefined);
  const audio = useRef<HTMLAudioElement | null>(null);
  // Whether the segment playing is a recording, for pause and the lock screen.
  const fromFile = useRef(false);
  const atRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
      audio.current?.pause();
    },
    [],
  );

  const keepAwake = useCallback(async (on: boolean) => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (kind: 'screen') => Promise<WakeLock> };
    };
    if (on && !wake.current && nav.wakeLock) {
      wake.current = await nav.wakeLock.request('screen').catch(() => null);
    } else if (!on && wake.current) {
      await wake.current.release().catch(() => undefined);
      wake.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    run.current += 1;
    window.speechSynthesis?.cancel();
    audio.current?.pause();
    atRef.current = null;
    setAt(null);
    setPaused(false);
    setThrough(0);
    void keepAwake(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }, [keepAwake]);

  const play = useCallback(
    (from: number, only = false) => {
      if (from < 0 || from >= segments.length) return stop();
      const mine = ++run.current;
      window.speechSynthesis?.cancel();
      audio.current?.pause();
      atRef.current = from;
      setAt(from);
      setPaused(false);
      setThrough(0);
      const name = localStorage.getItem(VOICE_KEY);
      const saved = Number(localStorage.getItem(RATE_KEY));
      const speed = (RATES as readonly number[]).includes(saved) ? saved : 1;
      // A section played on its own stops at its end; a run goes on to the next.
      const next = () => {
        if (run.current !== mine) return;
        if (only) stop();
        else playRef.current(from + 1);
      };
      if ('mediaSession' in navigator && 'MediaMetadata' in window) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: segments[from].label,
          artist: 'Dash',
          album: course,
        });
      }

      const file = names[from];
      if (file && (name === null || name === RECORDED_CHOICE)) {
        fromFile.current = true;
        void keepAwake(false);
        audio.current ??= new Audio();
        const player = audio.current;
        player.src = `/learn-audio/${file}.mp3`;
        player.defaultPlaybackRate = speed;
        player.playbackRate = speed;
        player.onended = next;
        // A recording that will not load moves on rather than stopping the run.
        player.onerror = next;
        // The lock screen, headphones or another app can pause it too.
        player.onpause = () => {
          if (run.current === mine && !player.ended) setPaused(true);
        };
        player.onplay = () => {
          if (run.current === mine) setPaused(false);
        };
        player.ontimeupdate = () => {
          if (run.current === mine && player.duration > 0)
            setThrough(player.currentTime / player.duration);
        };
        void player.play().catch(() => undefined);
        return;
      }

      fromFile.current = false;
      const synth = window.speechSynthesis;
      if (!synth) return next();
      void keepAwake(true);
      const voice = voiceCache.find((item) => item.name === name) ?? bestVoice(voiceCache);
      const parts = pieces(segments[from].text);
      const count = parts.length;
      parts.forEach((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        }
        utterance.rate = speed;
        utterance.onstart = () => {
          if (run.current === mine) setThrough(index / count);
        };
        if (index === parts.length - 1) utterance.onend = next;
        // A piece the device cannot say moves on rather than stopping the run.
        utterance.onerror = (event) => {
          if (event.error !== 'interrupted' && event.error !== 'canceled') next();
        };
        synth.speak(utterance);
      });
    },
    [segments, names, course, stop, keepAwake],
  );
  useEffect(() => {
    playRef.current = play;
  }, [play]);

  const toggle = useCallback(
    (resume?: boolean) => {
      const going = resume ?? paused;
      if (fromFile.current && audio.current) {
        if (going) void audio.current.play().catch(() => undefined);
        else audio.current.pause();
      } else if (window.speechSynthesis) {
        if (going) window.speechSynthesis.resume();
        else window.speechSynthesis.pause();
        void keepAwake(going);
      }
      setPaused(!going);
    },
    [paused, keepAwake],
  );

  // The lock screen's and headphones' buttons drive the same player.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => toggle(true)],
      ['pause', () => toggle(false)],
      ['nexttrack', () => atRef.current !== null && playRef.current(atRef.current + 1)],
      [
        'previoustrack',
        () => atRef.current !== null && playRef.current(Math.max(0, atRef.current - 1)),
      ],
      ['stop', stop],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // A browser that does not know an action leaves it off.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          // As above.
        }
      }
    };
  }, [toggle, stop]);

  useEffect(() => {
    const start = (event: Event) => {
      const topic = Number((event as CustomEvent<number>).detail) || 0;
      play(topicStarts(segments)[topic] ?? 0);
    };
    const one = (event: Event) => {
      const segment = Number((event as CustomEvent<number>).detail);
      if (Number.isInteger(segment)) play(segment, true);
    };
    window.addEventListener(START_EVENT, start);
    window.addEventListener(ONE_EVENT, one);
    return () => {
      window.removeEventListener(START_EVENT, start);
      window.removeEventListener(ONE_EVENT, one);
    };
  }, [play, segments]);

  // The screen lock is let go when the page is hidden; take it again on return.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === 'visible' && at !== null && !paused && !fromFile.current)
        void keepAwake(true);
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [at, paused, keepAwake]);

  if ((!speaks && !recorded) || segments.length === 0) return null;

  const pickVoice = (choice: string) => {
    remember(VOICE_KEY, choice);
    // The new voice takes over from the start of the segment playing.
    if (at !== null) play(at);
  };

  const pickRate = (next: number) => {
    remember(RATE_KEY, String(next));
    // A recording changes speed where it is; the device's voice starts the segment again.
    if (fromFile.current && audio.current) {
      audio.current.defaultPlaybackRate = next;
      audio.current.playbackRate = next;
    } else if (at !== null) play(at);
  };

  const chosen = voices.find((voice) => voice.name === voiceName) ?? bestVoice(voices);
  const useRecorded = recorded && (voiceName === null || voiceName === RECORDED_CHOICE);
  const choices = (recorded ? 1 : 0) + voices.length;
  const total = lengths.reduce((sum, seconds) => sum + seconds, 0) / rate;
  const voiceLabel = useRecorded ? RECORDED_VOICE : (chosen?.name ?? 'Device voice');
  const playing = at !== null;

  return (
    <Card
      padding="dense"
      // Kept in view while it plays, so a section's or a topic's button far down the page still shows it.
      className={cn('space-y-3', playing && 'sticky bottom-3 z-over-link')}
    >
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          size="lg"
          className="w-9 shrink-0 rounded-full px-0"
          onClick={() => (playing ? toggle() : play(0))}
          aria-label={!playing ? title : paused ? 'Resume' : 'Pause'}
        >
          {playing && !paused ? (
            <Pause aria-hidden strokeWidth={1.75} className="size-4" />
          ) : (
            <Play aria-hidden strokeWidth={1.75} className="size-4 translate-x-px" />
          )}
        </Button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-ui font-medium text-ink">
            {playing ? segments[at].label : title}
          </p>
          <p className="tabular truncate text-small text-ink-muted">
            {playing
              ? `${paused ? 'Paused' : 'Playing'} · ${at + 1} of ${segments.length}`
              : `${segments.length} ${segments.length === 1 ? 'part' : 'parts'} · ${minutesLabel(total)} · ${voiceLabel}`}
          </p>
        </div>
        {playing && (
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="sm"
              className="px-1.5"
              onClick={() => play(Math.max(0, at - 1))}
              aria-label="Previous part"
            >
              <SkipBack aria-hidden strokeWidth={1.75} className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="px-1.5"
              onClick={() => play(at + 1)}
              aria-label="Next part"
            >
              <SkipForward aria-hidden strokeWidth={1.75} className="size-4" />
            </Button>
            <Button variant="ghost" size="sm" className="px-1.5" onClick={stop} aria-label="Stop">
              <Square aria-hidden strokeWidth={1.75} className="size-3.5" />
            </Button>
          </div>
        )}
        <Select
          value={rate}
          onChange={(event) => pickRate(Number(event.target.value))}
          className="tabular field-sizing-content min-h-11 w-auto shrink-0 px-2 sm:min-h-0"
          aria-label="Speed"
        >
          {RATES.map((option) => (
            <option key={option} value={option}>
              {option}×
            </option>
          ))}
        </Select>
      </div>

      {/* The run as one bar, a stretch per part sized by how long it takes; press one to play from there. */}
      <ol className="flex gap-1" aria-label="Parts">
        {segments.map((segment, index) => (
          <li key={index} className="min-w-1" style={{ flexGrow: lengths[index] }}>
            <button
              type="button"
              onClick={() => play(index)}
              aria-label={`Play from ${segment.label}`}
              title={segment.label}
              className="group block w-full cursor-pointer py-1.5"
            >
              <span className="relative block h-1 overflow-hidden rounded-full bg-border-strong group-hover:bg-ink-muted">
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-accent"
                  style={{
                    width: `${!playing ? 0 : index < at ? 100 : index === at ? through * 100 : 0}%`,
                  }}
                />
              </span>
            </button>
          </li>
        ))}
      </ol>

      {!playing && (full || choices > 1) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {full && (
            <Segmented
              label="How much to play"
              value={depth}
              onChange={setDepth}
              options={[
                { value: 'gists', label: 'The gists' },
                { value: 'full', label: 'Every concept in full' },
              ]}
            />
          )}
          {choices > 1 && (
            <label className="flex items-center gap-2 text-small text-ink-muted">
              Voice
              <Select
                value={useRecorded ? RECORDED_CHOICE : (chosen?.name ?? '')}
                onChange={(event) => pickVoice(event.target.value)}
                className="w-auto max-w-56"
              >
                {recorded && <option value={RECORDED_CHOICE}>{RECORDED_VOICE} (recorded)</option>}
                {voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </Select>
            </label>
          )}
        </div>
      )}
    </Card>
  );
}

/** A topic's own button: starts the page's player at that topic. */
export function ListenFrom({ topic, label }: { topic: number; label: string }) {
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => startListening(topic)}
      aria-label={`Listen from ${label}`}
    >
      <Play aria-hidden strokeWidth={1.75} className="size-3" />
      Listen
    </Button>
  );
}

/**
 * A section's own button: plays that one part through the page's player and
 * stops. It may sit inside a fold's summary line, so it keeps the press from
 * opening or closing the fold.
 */
export function ListenSection({ segment, label }: { segment: number; label: string }) {
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        window.dispatchEvent(new CustomEvent(ONE_EVENT, { detail: segment }));
      }}
      aria-label={`Listen to ${label}`}
    >
      <Volume2 aria-hidden strokeWidth={1.75} className="size-3.5" />
      Listen
    </Button>
  );
}
