import type { AudioPlayer } from 'expo-audio';

import { useFeedbackStore } from '@/stores/feedback';

/**
 * The app's sounds, by meaning (made by `scripts/make-sounds.py`; the palette is the logo's
 * coin and glass of chai). Quiet, short, and only for results, never for taps, typing or
 * scrolling, so they stay special:
 *
 *   saved      expense added or edited, copied
 *   coin       paid, settled up (lands with the logo's coin)
 *   connect    friend added, joined a group
 *   notQuite   input that can't be used yet
 *   remove     deleted, removed, left
 *   celebrate  the rare confetti moments
 *
 * They follow the phone's silent switch, mix with music instead of pausing it, and can be
 * turned off in Settings. A build without the audio module (an old development build) plays
 * nothing rather than failing.
 */
const FILES = {
  saved: require('../../assets/sounds/saved.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  connect: require('../../assets/sounds/connect.wav'),
  notQuite: require('../../assets/sounds/notquite.wav'),
  remove: require('../../assets/sounds/remove.wav'),
  celebrate: require('../../assets/sounds/celebrate.wav'),
} as const;

export type SoundName = keyof typeof FILES;

/** Loudness of each, 0–1: quieter for the frequent ones. */
const VOLUME: Record<SoundName, number> = {
  saved: 0.45,
  coin: 0.6,
  connect: 0.55,
  notQuite: 0.4,
  remove: 0.4,
  celebrate: 0.6,
};

type AudioModule = typeof import('expo-audio');
let audio: AudioModule | null | undefined;
const players = new Map<SoundName, AudioPlayer>();

function load(): AudioModule | null {
  if (audio !== undefined) return audio;
  // A build made before sounds existed has no native audio module: check before loading, so
  // nothing throws (and development doesn't show an error screen for it).
  const native = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo?.modules;
  if (!native?.ExpoAudio) {
    audio = null;
    return audio;
  }
  try {
    // Loaded on first use, so a build without the native module still starts.
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily on purpose (see above)
    audio = require('expo-audio') as AudioModule;
    audio
      .setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' })
      .catch((error: unknown) => console.warn('[sound] Could not set the audio mode.', error));
  } catch (error) {
    console.warn('[sound] Audio is not available in this build.', error);
    audio = null;
  }
  return audio;
}

function player(name: SoundName): AudioPlayer | null {
  const existing = players.get(name);
  if (existing) return existing;
  const module = load();
  if (!module) return null;
  const created = module.createAudioPlayer(FILES[name]);
  created.volume = VOLUME[name];
  players.set(name, created);
  return created;
}

/** Plays one of the app's sounds, unless sounds are off. Never throws. */
export function play(name: SoundName) {
  if (!useFeedbackStore.getState().sounds) return;
  try {
    const p = player(name);
    if (!p) return;
    p.seekTo(0).catch(() => {
      // Seeking a sound that hasn't loaded yet: it plays from the start anyway.
    });
    p.play();
  } catch (error) {
    console.warn(`[sound] Could not play "${name}".`, error);
  }
}

/** Loads the sounds ahead of time, so the first one plays on time. Call once at start. */
export function preloadSounds() {
  if (!useFeedbackStore.getState().sounds) return;
  for (const name of Object.keys(FILES) as SoundName[]) player(name);
}
