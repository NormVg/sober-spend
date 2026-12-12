<template>
  <figure class="spike">
    <div
      ref="stage"
      class="stage"
      role="img"
      aria-label="Seven receipts on a bill spike. Point at one to read it." />
    <figcaption class="slip" aria-live="polite">
      <template v-if="slip">
        <div class="slip-top">
          <span class="kind" :style="{ color: slip.color }">{{ slip.kind }}</span>
          <span class="where">{{ slip.where }}</span>
        </div>
        <div class="slip-main">
          <span class="what">{{ slip.what }}</span>
          <span class="num amount"><span class="sym">₹</span>{{ slip.amount }}</span>
        </div>
        <div class="outcome" :style="{ color: slip.tone }">
          <span class="pip" :style="{ background: slip.tone }" />{{ slip.outcome }}
        </div>
      </template>
      <template v-else>
        <div class="slip-top"><span class="kind">This month</span></div>
        <div class="slip-main">
          <span class="what">Seven slips, one number per friend.</span>
        </div>
        <div class="outcome muted">Point at a receipt to read it.</div>
      </template>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
/**
 * The hero's Hairline figure (public/hairline/spike.js on the unchanged kernel). This is its
 * host: it mounts the figure, plays its tour until a hand arrives, and turns the slip number
 * the figure reads out into the receipt it stands for.
 */
type Handle = { set: (v: number) => void; destroy: () => void };
type Read = { textContent: string | null };
type Figure = {
  range: [number, number, number];
  tour: ([number, number] | null)[] | null;
  mount: (host: { stage: HTMLElement; svg: SVGSVGElement; read: Read }, value: number) => Handle;
};
type Kernel = {
  inject: (root: Document) => void;
  mk: (tag: string, attrs: Record<string, string>, parent: Element) => SVGSVGElement;
  tour: (
    stage: HTMLElement,
    stops: ([number, number] | null)[],
    onStop?: (i: number) => void,
  ) => { stop: () => void };
  LAP: ([number, number] | null)[];
};
type HostWindow = Window & { HL?: Kernel; hairline?: (f: Figure) => void; __spike?: Figure };

const SLIPS: Record<
  string,
  {
    kind: string;
    color: string;
    where: string;
    what: string;
    amount: string;
    outcome: string;
    tone: string;
  }
> = {
  '01': {
    kind: 'Food',
    color: 'var(--food)',
    where: 'Goa trip · 3 ways',
    what: 'Dinner at the shack',
    amount: '3,600',
    outcome: 'Aman and Riya owe you ₹2,400',
    tone: 'var(--owed)',
  },
  '02': {
    kind: 'Travel',
    color: 'var(--travel)',
    where: 'Goa trip · you paid',
    what: 'Cab to the airport',
    amount: '840',
    outcome: 'Aman and Riya owe you ₹560',
    tone: 'var(--owed)',
  },
  '03': {
    kind: 'Groceries',
    color: '#8be3b4',
    where: 'Flat · Kabir paid',
    what: 'Big weekly shop',
    amount: '2,180',
    outcome: 'You owe Kabir ₹727',
    tone: 'var(--owe)',
  },
  '04': {
    kind: 'Fun',
    color: '#b9a0ff',
    where: 'With Meera',
    what: 'Movie tickets',
    amount: '900',
    outcome: 'Settled up',
    tone: 'var(--muted)',
  },
  '05': {
    kind: 'Bills',
    color: '#f2d46b',
    where: 'Flat · 3 ways',
    what: 'Electricity',
    amount: '3,420',
    outcome: 'You owe Kabir ₹1,140',
    tone: 'var(--owe)',
  },
  '06': {
    kind: 'Food',
    color: 'var(--food)',
    where: 'Just you',
    what: 'Coffee',
    amount: '180',
    outcome: 'On your own tab',
    tone: 'var(--muted)',
  },
  '07': {
    kind: 'Travel',
    color: 'var(--travel)',
    where: 'Goa trip · Riya paid',
    what: 'Petrol',
    amount: '2,000',
    outcome: 'You owe Riya ₹500',
    tone: 'var(--owe)',
  },
};

const stage = ref<HTMLElement | null>(null);
const code = ref('rest');
const slip = computed(() => SLIPS[code.value] ?? null);

function load(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Couldn’t load ${src}`));
    document.head.appendChild(s);
  });
}

let cleanup: (() => void) | null = null;

onMounted(async () => {
  const w = window as HostWindow;
  try {
    if (!w.__spike) {
      w.hairline = (f) => (w.__spike = f);
      if (!w.HL) await load('/hairline/kernel.js');
      await load('/hairline/spike.js');
    }
  } catch (error) {
    console.error('[spike]', error);
    return;
  }
  const HL = w.HL,
    figure = w.__spike,
    el = stage.value;
  if (!HL || !figure || !el) return;

  HL.inject(document);
  el.setAttribute('data-hairline', 'spike');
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
  const lap = HL.tour(el, figure.tour ?? HL.LAP);
  cleanup = () => {
    lap.stop();
    handle.destroy();
  };
});

onBeforeUnmount(() => cleanup?.());
</script>

<style scoped>
.spike {
  margin: 0;
  width: 100%;
  max-width: 580px;
  justify-self: center;
}
/* The Hairline palette, in the app's tokens: blush is the one highlight. */
.stage {
  --hairline-plate: #0b0909;
  --hairline-hi: #ffd3de;
  --hairline-edge: #b8a3ab;
  --hairline-mid: #6a5660;
  --hairline-lo: #43353b;
  --hairline-stroke: 1.25;
  cursor: crosshair;
}
.slip {
  min-height: 118px;
  margin: 6px auto 0;
  max-width: 400px;
  padding: 18px 22px 16px;
  border-radius: 20px;
  background: var(--surface);
}
.slip-top {
  display: flex;
  gap: 10px;
  font-weight: 600;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}
.slip-main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-top: 4px;
}
.what {
  font-weight: 800;
  font-size: 21px;
  letter-spacing: -0.03em;
}
.amount {
  font-size: 28px;
  color: var(--blush);
  letter-spacing: -0.04em;
}
.sym {
  font-size: 0.5em;
  color: var(--muted);
  margin-right: 2px;
  vertical-align: 0.2em;
}
.outcome {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  font-weight: 700;
  font-size: 15px;
}
.outcome.muted {
  color: var(--muted);
  font-weight: 600;
}
.pip {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
