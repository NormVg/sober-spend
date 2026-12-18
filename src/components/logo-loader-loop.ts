/**
 * The logo loader's loop, as plain data (no React, no Reanimated) so it can be tested: one
 * channel per animated value, each a list of timed segments. `logo-loader.tsx` turns these
 * into Reanimated animations. Values are in the brand SVG's inner units (coin) or plain
 * scale/opacity (ripple). Times are ms.
 */

/** One full loop, in ms. Every channel's segments add up to exactly this. */
export const LOOP_MS = 1800;

/** How far the coin lifts above its resting place before it drops (inner SVG units, up). */
export const COIN_LIFT = 5;
/** Where the coin is when it's fully in the tea: its top edge (y 17.1 with the outline) sits
 *  below the surface line (y 36.7), so the clip hides all of it. */
export const COIN_SUNK = 22;
/** Where the next coin appears from, faded out, before it settles into place. */
export const COIN_ABOVE = -14;
/** The ripple ring starts this small (a ring at the coin's width) and grows to the rim. */
export const RIPPLE_FROM = 0.55;
export const RIPPLE_TO = 1.12;
export const RIPPLE_PEAK_OPACITY = 0.85;

/** Phase timings, ms. Rise → fall → under the tea → a new coin settles in → rest. */
export const PHASES = {
  /** The coin lifts a little out of the tea. Ease-out: it slows at the top. */
  rise: 300,
  /** It drops, gathering speed, until it's gone. Ease-in. */
  fall: 360,
  /** Gone under the surface; the ripple spreads. */
  under: 180,
  /** A new coin fades in from above and settles into the tea. Ease-out. */
  settle: 620,
  /** The still logo. */
  rest: 340,
} as const;

/** When, from the loop's start, the coin's middle crosses the surface and the ripple starts. */
export const RIPPLE_AT = 520;
/** The ripple's flash in, then its spread and fade out. */
export const RIPPLE_IN = 90;
export const RIPPLE_SPREAD = 640;
/** The new coin fades in over the first part of its settle. */
export const COIN_FADE_IN = 400;

export type Ease = 'in' | 'out' | 'hold' | 'jump';
/** One step of a channel: go to `to` over `ms` with `ease`. `hold` keeps the value; `jump`
 *  is instant (ms 0), only ever while the thing is invisible. */
export type Segment = { to: number; ms: number; ease: Ease };
export type Channel = { from: number; segments: Segment[] };

/** The resting pose: the logo exactly as drawn. The loop starts and ends here. */
export const POSE = { coinY: 0, coinOpacity: 1, rippleScale: RIPPLE_FROM, rippleOpacity: 0 };

const { rise, fall, under, settle, rest } = PHASES;

/** The whole loop as data, one channel per animated value. Pure, so it can be tested. */
export function loopChannels(): Record<keyof typeof POSE, Channel> {
  return {
    coinY: {
      from: POSE.coinY,
      segments: [
        { to: -COIN_LIFT, ms: rise, ease: 'out' },
        { to: COIN_SUNK, ms: fall, ease: 'in' },
        { to: COIN_SUNK, ms: under, ease: 'hold' },
        { to: COIN_ABOVE, ms: 0, ease: 'jump' },
        { to: POSE.coinY, ms: settle, ease: 'out' },
        { to: POSE.coinY, ms: rest, ease: 'hold' },
      ],
    },
    coinOpacity: {
      from: POSE.coinOpacity,
      segments: [
        { to: 1, ms: rise + fall + under, ease: 'hold' },
        { to: 0, ms: 0, ease: 'jump' },
        { to: 1, ms: COIN_FADE_IN, ease: 'out' },
        { to: POSE.coinOpacity, ms: settle - COIN_FADE_IN + rest, ease: 'hold' },
      ],
    },
    rippleScale: {
      from: POSE.rippleScale,
      segments: [
        { to: RIPPLE_FROM, ms: RIPPLE_AT, ease: 'hold' },
        { to: RIPPLE_TO, ms: RIPPLE_SPREAD, ease: 'out' },
        { to: POSE.rippleScale, ms: 0, ease: 'jump' },
        { to: POSE.rippleScale, ms: LOOP_MS - RIPPLE_AT - RIPPLE_SPREAD, ease: 'hold' },
      ],
    },
    rippleOpacity: {
      from: POSE.rippleOpacity,
      segments: [
        { to: 0, ms: RIPPLE_AT, ease: 'hold' },
        { to: RIPPLE_PEAK_OPACITY, ms: RIPPLE_IN, ease: 'out' },
        { to: 0, ms: RIPPLE_SPREAD - RIPPLE_IN, ease: 'out' },
        { to: POSE.rippleOpacity, ms: LOOP_MS - RIPPLE_AT - RIPPLE_SPREAD, ease: 'hold' },
      ],
    },
  };
}

/** A channel's length (ms) and the value it ends on. */
export function channelEnd(channel: Channel): { ms: number; value: number } {
  return channel.segments.reduce((acc, s) => ({ ms: acc.ms + s.ms, value: s.to }), {
    ms: 0,
    value: channel.from,
  });
}
