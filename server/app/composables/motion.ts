import type { Ref } from 'vue';

/** True once the element has scrolled into view (and stays true). */
export function useInView(el: Ref<HTMLElement | null>, threshold = 0.25) {
  const seen = ref(false);
  let io: IntersectionObserver | null = null;
  onMounted(() => {
    if (!el.value) return;
    if (!('IntersectionObserver' in window)) {
      seen.value = true;
      return;
    }
    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seen.value = true;
          io?.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el.value);
  });
  onBeforeUnmount(() => io?.disconnect());
  return seen;
}

const quint = (t: number) => 1 - Math.pow(1 - t, 5);

/**
 * A number that glides to its target (ease-out quint), from 0 the first time `go` is true and
 * from where it is on every later change. Lands at once with reduced motion.
 */
export function useGlide(target: () => number, go: Ref<boolean>, duration = 900) {
  const shown = ref(0);
  let frame = 0;
  const run = () => {
    if (!go.value) return;
    cancelAnimationFrame(frame);
    const from = shown.value,
      to = target();
    if (from === to) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.value = to;
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      shown.value = Math.round(from + (to - from) * quint(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  watch([target, go], run);
  onBeforeUnmount(() => cancelAnimationFrame(frame));
  return shown;
}

/** Rupees, Indian grouping, no decimals: 18240 → "18,240". */
export const inr = (n: number) => Math.abs(n).toLocaleString('en-IN');
