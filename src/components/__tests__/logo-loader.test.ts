import { channelEnd, COIN_SUNK, LOOP_MS, loopChannels, PHASES, POSE } from '../logo-loader-loop';

describe('logo loader loop', () => {
  const channels = loopChannels();

  it('names phases that add up to one loop', () =>
    expect(Object.values(PHASES).reduce((a, b) => a + b, 0)).toBe(LOOP_MS));

  it('runs every channel for exactly one loop', () => {
    for (const channel of Object.values(channels)) expect(channelEnd(channel).ms).toBe(LOOP_MS);
  });

  it('starts and ends every channel on the resting pose, so the loop has no seam', () => {
    for (const [name, channel] of Object.entries(channels)) {
      const key = name as keyof typeof POSE;
      expect(channel.from).toBe(POSE[key]);
      expect(channelEnd(channel).value).toBe(POSE[key]);
    }
  });

  it('only jumps while the thing that jumps is out of sight', () => {
    // The coin teleports back above the glass while faded out and hidden under the tea.
    const coinJumpAt = (ch: (typeof channels)['coinY']) => {
      let t = 0;
      for (const s of ch.segments) {
        if (s.ease === 'jump') return t;
        t += s.ms;
      }
      return -1;
    };
    expect(coinJumpAt(channels.coinY)).toBe(coinJumpAt(channels.coinOpacity));
    expect(COIN_SUNK).toBeGreaterThan(36.7 - 17.1); // its top edge is below the surface
    // The ripple's scale resets only after it has faded to nothing.
    const fadeOut = channels.rippleOpacity.segments.slice(0, 3).reduce((a, s) => a + s.ms, 0);
    const reset = channels.rippleScale.segments.slice(0, 2).reduce((a, s) => a + s.ms, 0);
    expect(reset).toBeGreaterThanOrEqual(fadeOut);
  });
});
