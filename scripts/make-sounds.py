"""
Makes the app's sounds (assets/sounds/*.wav) from scratch: no samples, no licences.
Run: python3 scripts/make-sounds.py

The palette is the logo's story, a coin and a glass of chai: soft glass and metal partials,
warm sine notes, one liquid "plop". Every sound is short, quiet and decays naturally
(exponential envelopes, never a hard stop), so it reads as a confirmation, never an alert.

  saved      a small glass tick                       expense added, edited, copied
  coin       a glint, then the coin into the chai     paid, settled up (lands with the logo)
  connect    two warm notes, rising a fifth           friend added, joined a group
  notquite   a low, muted "thup"                      input that can't be used yet
  remove     a short paper slide                      deleted, removed, left
  celebrate  three bright notes and a sparkle         the rare confetti moments
"""

from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "sounds"
rng = np.random.default_rng(7)


def t(seconds: float) -> np.ndarray:
    return np.arange(int(RATE * seconds)) / RATE


def env(x: np.ndarray, decay: float, attack: float = 0.004) -> np.ndarray:
    """Quick attack (no click), exponential decay to silence."""
    a = np.minimum(1.0, x / attack)
    return a * np.exp(-x / decay)


def tone(freq, seconds, decay, partials=((1, 1.0),), sweep_to=None):
    x = t(seconds)
    f = np.full_like(x, freq) if sweep_to is None else np.geomspace(freq, sweep_to, len(x))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    wave = sum(amp * np.sin(phase * mult) for mult, amp in partials)
    return wave * env(x, decay)


def noise(seconds, low, high, decay, attack=0.002):
    x = t(seconds)
    sos = butter(4, [low, high], btype="bandpass", fs=RATE, output="sos")
    return sosfilt(sos, rng.standard_normal(len(x))) * env(x, decay, attack)


def place(track: np.ndarray, sound: np.ndarray, at: float, gain=1.0):
    i = int(at * RATE)
    end = min(len(track), i + len(sound))
    track[i:end] += sound[: end - i] * gain


def finish(name: str, track: np.ndarray, peak=0.5):
    fade = int(0.01 * RATE)
    track[-fade:] *= np.linspace(1, 0, fade)
    track = track / (np.max(np.abs(track)) or 1) * peak
    OUT.mkdir(parents=True, exist_ok=True)
    wavfile.write(OUT / f"{name}.wav", RATE, (track * 32767).astype(np.int16))
    print(f"{name}.wav  {len(track) / RATE:.2f}s")


# Glass: a little inharmonic, like a tapped cutting-chai glass.
GLASS = ((1, 1.0), (2.76, 0.35), (5.4, 0.12))

saved = np.zeros(int(RATE * 0.22))
place(saved, noise(0.03, 2500, 6000, 0.004), 0, 0.25)
place(saved, tone(1760, 0.2, 0.045, GLASS), 0.004, 0.8)
finish("saved", saved, 0.42)

coin = np.zeros(int(RATE * 1.0))
# The coin's shine as it lifts (quiet), then it meets the tea at 0.52s (RIPPLE_AT).
place(coin, tone(3135, 0.3, 0.06, ((1, 1.0), (1.48, 0.4))), 0.0, 0.18)
plop = tone(420, 0.16, 0.05, sweep_to=1100)  # a bubble rises in pitch
place(coin, plop, 0.52, 1.0)
place(coin, noise(0.12, 300, 1600, 0.03), 0.515, 0.35)
place(coin, tone(1320, 0.45, 0.12, GLASS), 0.53, 0.22)  # the glass rings softly
finish("coin", coin, 0.5)

connect = np.zeros(int(RATE * 0.75))
WARM = ((1, 1.0), (2, 0.18), (3, 0.05))
place(connect, tone(659.3, 0.6, 0.16, WARM), 0.0, 0.8)
place(connect, tone(987.8, 0.6, 0.2, WARM), 0.11, 0.8)
finish("connect", connect, 0.45)

notquite = np.zeros(int(RATE * 0.18))
place(notquite, tone(210, 0.16, 0.035, ((1, 1.0), (2, 0.2)), sweep_to=165), 0, 1.0)
place(notquite, noise(0.05, 150, 900, 0.012), 0, 0.3)
finish("notquite", notquite, 0.4)

remove = np.zeros(int(RATE * 0.24))
x = t(0.22)
slide = noise(0.22, 900, 3200, 0.07, attack=0.03) * np.linspace(1, 0.4, len(x))
place(remove, slide, 0, 1.0)
finish("remove", remove, 0.3)

celebrate = np.zeros(int(RATE * 1.0))
for i, f in enumerate((1046.5, 1318.5, 1568.0)):
    place(celebrate, tone(f, 0.6, 0.18, GLASS), i * 0.085, 0.7)
for k in range(9):
    place(celebrate, tone(rng.uniform(3200, 5200), 0.12, 0.025), 0.28 + k * 0.045, 0.12)
finish("celebrate", celebrate, 0.45)
