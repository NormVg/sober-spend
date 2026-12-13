<template>
  <SheetBody @submit="submit">
    <div class="camera" :class="{ live: state === 'live' }">
      <video v-show="state === 'live'" ref="video" muted playsinline aria-label="Camera" />
      <div v-if="state !== 'live'" class="cam-off">
        <AppIcon name="camera" :size="30" />
        <p class="meta">{{ camText }}</p>
        <button
          v-if="state === 'idle' || state === 'denied'"
          class="b b-quiet"
          type="button"
          @click="start">
          <AppIcon name="scan" :size="18" />
          {{ state === 'denied' ? 'Try the camera again' : 'Scan with the camera' }}
        </button>
      </div>
      <span v-if="state === 'live'" class="frame" aria-hidden="true" />
    </div>

    <label class="field">
      <span class="small-caps">Or type a code</span>
      <input
        v-model="typed"
        class="input code"
        placeholder="U-7KQ2MX or G-FLAT4B"
        autocapitalize="characters"
        autocomplete="off"
        spellcheck="false" />
    </label>
    <p class="meta">
      A friend’s code (U-…) adds them. A group’s code (G-…) joins it. Both are on their pass in the
      app.
    </p>

    <template #footer>
      <p v-if="flow.problem.value" class="meta t-danger" role="alert">{{ flow.problem.value }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!typed.trim() || flow.busy.value">
        {{ flow.busy.value ? 'Connecting…' : 'Connect' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/**
 * Add a friend or join a group: point the camera at their pass, or type the code. The camera
 * reads codes with the browser's barcode reader where there is one, and jsQR everywhere else.
 */
const flow = useConnectFlow();
const typed = ref('');
const video = ref<HTMLVideoElement | null>(null);
const state = ref<'idle' | 'starting' | 'live' | 'denied' | 'none'>('idle');
let stream: MediaStream | null = null;
let timer = 0;
let done = false;

const camText = computed(
  () =>
    ({
      idle: 'Point your camera at a Sober Spend pass.',
      starting: 'Opening the camera…',
      denied:
        'The camera is blocked for this site. Allow it in the browser’s address bar, or type the code.',
      none: 'No camera here. Type the code instead.',
      live: '',
    })[state.value],
);

async function start() {
  if (!navigator.mediaDevices?.getUserMedia) {
    state.value = 'none';
    return;
  }
  state.value = 'starting';
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
    const el = video.value!;
    el.srcObject = stream;
    await el.play();
    state.value = 'live';
    void read();
  } catch (e) {
    state.value = (e as DOMException).name === 'NotFoundError' ? 'none' : 'denied';
  }
}

type Detector = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };
async function read() {
  const el = video.value!;
  const Native = (globalThis as unknown as { BarcodeDetector?: new (o: object) => Detector })
    .BarcodeDetector;
  const native = Native ? new Native({ formats: ['qr_code'] }) : null;
  const jsQR = native ? null : (await import('jsqr')).default;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const tick = async () => {
    if (done || !stream) return;
    let raw: string | null = null;
    if (el.videoWidth) {
      if (native) raw = (await native.detect(el).catch(() => []))[0]?.rawValue ?? null;
      else if (jsQR) {
        canvas.width = el.videoWidth;
        canvas.height = el.videoHeight;
        ctx.drawImage(el, 0, 0);
        raw =
          jsQR(
            ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            canvas.width,
            canvas.height,
          )?.data ?? null;
      }
    }
    if (raw && parseConnectCode(raw)) {
      done = true;
      stop();
      // success opens the friend or group in place of this sheet
      if (!(await flow.run(raw))) done = false;
      return;
    }
    timer = window.setTimeout(tick, 220);
  };
  void tick();
}

function stop() {
  clearTimeout(timer);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (state.value === 'live') state.value = 'idle';
}
onBeforeUnmount(() => {
  done = true;
  stop();
});

async function submit() {
  if (!typed.value.trim() || flow.busy.value) return;
  await flow.run(typed.value);
}
</script>

<style scoped>
.camera {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: 20px;
  overflow: hidden;
  background: var(--surface);
}
video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cam-off {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  padding: 24px;
  text-align: center;
  color: var(--muted);
}
.frame {
  position: absolute;
  inset: 18%;
  border: 3px solid var(--blush);
  border-radius: 22px;
  opacity: 0.9;
}
.code::placeholder {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 400;
}
.code {
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 700;
}
.meta {
  margin: 0;
}
</style>
