'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play, SkipForward, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/field';
import { audioName, bestVoice, pieces, topicStarts, type Segment } from '@/lib/learn/courses/speech';
import { RECORDED, RECORDED_VOICE } from '@/lib/learn/courses/audio-files';

/**
 * Listening to a concept course (docs/LEARN-DIGEST-SPEC.md, "Listening"),
 * for when the person is doing something else. The segments play one after
 * another until the end, with no press between them. A segment recorded ahead
 * of time (public/learn-audio, scripts/learn-audio.ts) plays as a sound file,
 * which keeps going with the phone locked and shows on the lock screen like a
 * podcast; any other segment, or every segment when the person picks one of
 * the device's voices, is read by the device itself. A topic's own button
 * elsewhere on the page starts the same player at that topic
 * (`startListening`).
 *
 * The voice and speed are kept in this browser. While the device's voice
 * reads, the page asks the device to keep the screen on, because a phone that
 * locks stops a page's speech.
 */

const VOICE_KEY = 'learn.listen.voice';
const RATE_KEY = 'learn.listen.rate';
const RATES = [1, 1.15, 1.3, 1.5] as const;
const START_EVENT = 'learn-listen-start';
/** The voice setting that means the recordings, where a segment has one. */
const RECORDED_CHOICE = 'recorded';
const noop = () => () => undefined;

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
  // Each start or stop is a new run; an utterance from an older run that ends late is ignored.
  const run = useRef(0);
  const wake = useRef<WakeLock | null>(null);
  const playRef = useRef<(from: number) => void>(() => undefined);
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
    void keepAwake(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }, [keepAwake]);

  const play = useCallback(
    (from: number) => {
      if (from >= segments.length) return stop();
      const mine = ++run.current;
      window.speechSynthesis?.cancel();
      audio.current?.pause();
      atRef.current = from;
      setAt(from);
      setPaused(false);
      const name = localStorage.getItem(VOICE_KEY);
      const saved = Number(localStorage.getItem(RATE_KEY));
      const speed = (RATES as readonly number[]).includes(saved) ? saved : 1;
      const next = () => {
        if (run.current === mine) playRef.current(from + 1);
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
        void player.play().catch(() => undefined);
        return;
      }

      fromFile.current = false;
      const synth = window.speechSynthesis;
      if (!synth) return next();
      void keepAwake(true);
      const voice = voiceCache.find((item) => item.name === name) ?? bestVoice(voiceCache);
      const parts = pieces(segments[from].text);
      parts.forEach((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        }
        utterance.rate = speed;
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
      ['previoustrack', () => atRef.current !== null && playRef.current(Math.max(0, atRef.current - 1))],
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
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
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

  const pickVoice = (name: string) => {
    remember(VOICE_KEY, name);
    // The new voice takes over from the start of the segment playing.
    if (at !== null) play(at);
  };

  const nextRate = () => {
    const next = RATES[(RATES.indexOf(rate as (typeof RATES)[number]) + 1) % RATES.length];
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

  return (
    <div className="space-y-2 border-l-2 border-border-strong pl-4">
      {at === null ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => play(0)}>
            <Play aria-hidden strokeWidth={1.75} className="size-3.5" />
            {title}
          </Button>
          {full && (
            <Select
              value={depth}
              onChange={(event) => setDepth(event.target.value as 'gists' | 'full')}
              aria-label="How much to read"
              className="w-auto"
            >
              <option value="gists">The gists</option>
              <option value="full">Every concept in full</option>
            </Select>
          )}
          <span className="text-small text-ink-muted">
            {useRecorded ? 'Keeps playing with the screen locked' : 'Reads aloud, hands-free'}
          </span>
        </div>
      ) : (
        // Kept in view while it plays, so a topic's button far down the page still shows its player.
        <Card padding="dense" className="sticky bottom-3 z-over-link space-y-2">
          <p className="text-small text-ink-muted [overflow-wrap:anywhere]" aria-live="polite">
            {paused ? 'Paused' : 'Playing'} · {at + 1} of {segments.length} · {segments[at].label}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => toggle()}>
              {paused ? (
                <Play aria-hidden strokeWidth={1.75} className="size-3.5" />
              ) : (
                <Pause aria-hidden strokeWidth={1.75} className="size-3.5" />
              )}
              {paused ? 'Resume' : 'Pause'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => play(at + 1)}>
              <SkipForward aria-hidden strokeWidth={1.75} className="size-3.5" />
              Next
            </Button>
            <Button variant="ghost" size="sm" onClick={stop}>
              <Square aria-hidden strokeWidth={1.75} className="size-3.5" />
              Stop
            </Button>
            <Button variant="ghost" size="sm" onClick={nextRate} aria-label="Reading speed">
              {rate}×
            </Button>
          </div>
        </Card>
      )}
      {choices > 1 && (
        <label className="flex flex-wrap items-center gap-2 text-small text-ink-muted">
          Voice
          <Select
            value={useRecorded ? RECORDED_CHOICE : (chosen?.name ?? '')}
            onChange={(event) => pickVoice(event.target.value)}
            className="w-auto max-w-64"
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
