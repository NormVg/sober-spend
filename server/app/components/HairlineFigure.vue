<template>
  <figure class="hl">
    <div ref="stage" class="hl-stage" role="img" :aria-label="label" />
    <figcaption><slot :code="code" /></figcaption>
  </figure>
</template>

<script setup lang="ts">
/**
 * Host for a Hairline figure (public/hairline/<name>.js on the unchanged kernel). It mounts
 * the figure once it scrolls near, plays its tour until a hand arrives, and hands the figure's
 * read-out to the slot as `code` ("rest" when nothing is under the pointer).
 */
const props = withDefaults(defineProps<{ name: string; label: string; tour?: boolean }>(), {
  tour: true,
});

type Handle = { set: (v: number) => void; destroy: () => void };
type Read = { textContent: string | null };
type Figure = {
  name: string;
  range: [number, number, number];
  tour: ([number, number] | null)[] | null;
  mount: (host: { stage: HTMLElement; svg: SVGSVGElement; read: Read }, value: number) => Handle;
};
type Kernel = {
  inject: (root: Document) => void;
  mk: (tag: string, attrs: Record<string, string>, parent: Element) => SVGSVGElement;
  tour: (stage: HTMLElement, stops: ([number, number] | null)[]) => { stop: () => void };
  LAP: ([number, number] | null)[];
};
type HostWindow = Window & {
  HL?: Kernel;
  hairline?: (f: Figure) => void;
  __hairline?: Record<string, Figure>;
  __hairlineLoads?: Record<string, Promise<void>>;
};

const stage = ref<HTMLElement | null>(null);
const code = ref('rest');

/** Loads a script once. Figures load as modules, as on the Hairline bench: each declares its
 *  own top-level names (`const { Cam } = HL`), which would collide in the shared global scope. */
function script(w: HostWindow, src: string, module = false) {
  const loads = (w.__hairlineLoads ??= {});
  return (loads[src] ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    if (module) s.type = 'module';
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Couldn’t load ${src}`));
    document.head.appendChild(s);
  }));
}

let cleanup: (() => void) | null = null;
let observer: IntersectionObserver | null = null;

async function start() {
  const w = window as HostWindow;
  const figures = (w.__hairline ??= {});
  w.hairline = (f) => (figures[f.name] = f);
  try {
    await script(w, '/hairline/kernel.js');
    await script(w, `/hairline/${props.name}.js`, true);
  } catch (error) {
    console.error('[hairline]', error);
    return;
  }
  const HL = w.HL,
    figure = figures[props.name],
    el = stage.value;
  if (!HL || !figure || !el || cleanup) return;

  HL.inject(document);
  el.setAttribute('data-hairline', props.name);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, el);
  let text: string | null = null;
  const read: Read = {
    get textContent() {
      return text;
    },
    set textContent(v) {
      text = v == null ? '' : String(v);
      code.value = text;
    },
  };
  const handle = figure.mount({ stage: el, svg, read }, figure.range[1]);
  const lap = props.tour ? HL.tour(el, figure.tour ?? HL.LAP) : null;
  cleanup = () => {
    lap?.stop();
    handle.destroy();
  };
}

/** Points at a viewBox point for the page (scroll-driven figures), or lets go with null. */
function point(at: [number, number] | null) {
  const el = stage.value;
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (!at) return el.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
  el.dispatchEvent(
    new PointerEvent('pointermove', {
      pointerType: 'mouse',
      clientX: r.left + (at[0] / 400) * r.width,
      clientY: r.top + (at[1] / 320) * r.height,
    }),
  );
}
defineExpose({ point });

onMounted(() => {
  if (!stage.value) return;
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer?.disconnect();
        void start();
      }
    },
    { rootMargin: '200px 0px' },
  );
  observer.observe(stage.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  cleanup?.();
});
</script>

<style scoped>
.hl {
  margin: 0;
  width: 100%;
}
/* The Hairline palette, in the app's tokens: blush is the one highlight. */
.hl-stage {
  --hairline-plate: #0b0909;
  --hairline-hi: #ffd3de;
  --hairline-edge: #b8a3ab;
  --hairline-mid: #6a5660;
  --hairline-lo: #43353b;
  --hairline-stroke: 1.25;
  cursor: crosshair;
  aspect-ratio: 5 / 4;
}
</style>
