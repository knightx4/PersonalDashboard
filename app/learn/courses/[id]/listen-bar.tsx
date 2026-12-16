'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play, SkipForward, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/field';
import { bestVoice, pieces, type Segment } from '@/lib/learn/courses/speech';

/**
 * Listening to a concept course (docs/LEARN-DIGEST-SPEC.md, "Listening"),
 * for when the person is doing something else. The device's own voice reads
 * the segments one after another until the end, with no press between them;
 * nothing is generated or paid for. A topic's own button elsewhere on the
 * page starts the same player from that topic (`startListening`).
 *
 * The voice and speed are kept in this browser. While it plays the page asks
 * the device to keep the screen on, because a phone that locks stops a page's
 * speech.
 */

const VOICE_KEY = 'learn.listen.voice';
const RATE_KEY = 'learn.listen.rate';
const RATES = [1, 1.15, 1.3, 1.5] as const;
const START_EVENT = 'learn-listen-start';
const noop = () => () => undefined;

/** Start the page's player at a segment, from a button outside it. */
export function startListening(segment: number) {
  window.dispatchEvent(new CustomEvent(START_EVENT, { detail: segment }));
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

export function ListenBar({ segments, title }: { segments: Segment[]; title: string }) {
  const supported = useSyncExternalStore(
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

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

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
    window.speechSynthesis.cancel();
    setAt(null);
    setPaused(false);
    void keepAwake(false);
  }, [keepAwake]);

  const play = useCallback(
    (from: number) => {
      if (from >= segments.length) return stop();
      const synth = window.speechSynthesis;
      const mine = ++run.current;
      synth.cancel();
      setAt(from);
      setPaused(false);
      void keepAwake(true);
      const name = localStorage.getItem(VOICE_KEY);
      const saved = Number(localStorage.getItem(RATE_KEY));
      const speed = (RATES as readonly number[]).includes(saved) ? saved : 1;
      const voice = voiceCache.find((item) => item.name === name) ?? bestVoice(voiceCache);
      const parts = pieces(segments[from].text);
      parts.forEach((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        }
        utterance.rate = speed;
        if (index === parts.length - 1)
          utterance.onend = () => {
            if (run.current === mine) playRef.current(from + 1);
          };
        // A piece the device cannot say moves on rather than stopping the run.
        utterance.onerror = (event) => {
          if (run.current === mine && event.error !== 'interrupted' && event.error !== 'canceled')
            playRef.current(from + 1);
        };
        synth.speak(utterance);
      });
    },
    [segments, stop, keepAwake],
  );
  useEffect(() => {
    playRef.current = play;
  }, [play]);

  useEffect(() => {
    const start = (event: Event) => {
      if ('speechSynthesis' in window) play(Number((event as CustomEvent<number>).detail) || 0);
    };
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
  }, [play]);

  // The screen lock is let go when the page is hidden; take it again on return.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === 'visible' && at !== null && !paused) void keepAwake(true);
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [at, paused, keepAwake]);

  if (!supported || segments.length === 0) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    if (paused) {
      synth.resume();
      setPaused(false);
      void keepAwake(true);
    } else {
      synth.pause();
      setPaused(true);
      void keepAwake(false);
    }
  };

  const pickVoice = (name: string) => {
    remember(VOICE_KEY, name);
    // The new voice takes over from the start of the segment playing.
    if (at !== null) play(at);
  };

  const nextRate = () => {
    const next = RATES[(RATES.indexOf(rate as (typeof RATES)[number]) + 1) % RATES.length];
    remember(RATE_KEY, String(next));
    if (at !== null) play(at);
  };

  const chosen = voices.find((voice) => voice.name === voiceName) ?? bestVoice(voices);

  return (
    <div className="space-y-2 border-l-2 border-border-strong pl-4">
      {at === null ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => play(0)}>
            <Play aria-hidden strokeWidth={1.75} className="size-3.5" />
            {title}
          </Button>
          <span className="text-small text-ink-muted">Reads aloud, hands-free</span>
        </div>
      ) : (
        // Kept in view while it plays, so a topic's button far down the page still shows its player.
        <Card padding="dense" className="sticky bottom-3 z-over-link space-y-2">
          <p className="text-small text-ink-muted [overflow-wrap:anywhere]" aria-live="polite">
            {paused ? 'Paused' : 'Reading'} · {at + 1} of {segments.length} · {segments[at].label}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={toggle}>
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
      {voices.length > 1 && (
        <label className="flex flex-wrap items-center gap-2 text-small text-ink-muted">
          Voice
          <Select
            value={chosen?.name ?? ''}
            onChange={(event) => pickVoice(event.target.value)}
            className="w-auto max-w-64"
          >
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
export function ListenFrom({ segment, label }: { segment: number; label: string }) {
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => startListening(segment)}
      aria-label={`Listen from ${label}`}
    >
      <Play aria-hidden strokeWidth={1.75} className="size-3" />
      Listen
    </Button>
  );
}
