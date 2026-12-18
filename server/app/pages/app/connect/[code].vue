<template>
  <AppPage :title="heading">
    <div class="connect">
      <AppSkeleton v-if="state === 'loading'" :rows="1" />

      <template v-else-if="state === 'error'">
        <p class="meta t-owe" role="alert">{{ problem }}</p>
        <div class="acts">
          <NuxtLink to="/app" class="b b-quiet">Go to your tab</NuxtLink>
          <button v-if="retryable" class="b b-primary" type="button" @click="load">
            <AppIcon name="reset" :size="18" /> Try again
          </button>
          <button v-else class="b b-primary" type="button" @click="sheet.open('scan')">
            <AppIcon name="scan" :size="18" /> Try another code
          </button>
        </div>
      </template>

      <section v-else-if="outcome" class="card rise" aria-live="polite">
        <div class="mark">
          <AppStack
            v-if="outcome.faces.length > 1"
            :names="outcome.faces.map((f) => f.name)"
            :images="outcome.faces.map((f) => f.image)"
            :size="52" />
          <AppAvatar
            v-else-if="outcome.faces[0]"
            :name="outcome.faces[0].name"
            :image="outcome.faces[0].image"
            :size="72" />
        </div>
        <div class="rule" />
        <h2>{{ outcome.title }}</h2>
        <p v-if="outcome.line" class="line">{{ outcome.line }}</p>
        <div class="acts">
          <button
            v-if="outcome.secondary"
            class="b b-quiet"
            type="button"
            @click="outcome.secondary.run">
            {{ outcome.secondary.label }}
          </button>
          <button class="b b-primary" type="button" autofocus @click="outcome.primary.run">
            {{ outcome.primary.label }}
          </button>
        </div>
      </section>

      <section v-else-if="preview && words" class="card rise">
        <div class="mark">
          <AppAvatar
            v-if="preview.kind === 'friend'"
            :name="preview.user.name"
            :image="preview.user.image"
            :size="88" />
          <AppStack
            v-else
            :names="preview.group.people.map((p) => p.name)"
            :images="preview.group.people.map((p) => p.image)"
            :size="52" />
        </div>
        <h2>{{ words.title }}</h2>
        <p class="line">{{ words.line }}</p>
        <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
        <div class="acts">
          <NuxtLink v-if="words.action !== 'done'" to="/app" class="b b-quiet">Not now</NuxtLink>
          <button class="b b-primary" type="button" :disabled="busy" autofocus @click="act">
            {{ busy ? (words.action === 'ask' ? 'Sending…' : 'Connecting…') : words.label }}
          </button>
        </div>
      </section>
    </div>
  </AppPage>
</template>

<script setup lang="ts">
/**
 * A join link (a scanned pass opens here) or a code from the scan sheet. It shows who or what
 * the code leads to and connects only when asked: add the friend, join the group, or ask to
 * join a group that asks first. The words come from the phone app's (#domain/joining).
 */
definePageMeta({ layout: 'ledger', middleware: 'session' });
const route = useRoute();
const sheet = useSheet();
const store = useLedger();

const code = computed(() => parseConnectCode(String(route.params.code ?? '')));
const preview = ref<ConnectPreview | null>(null);
const state = ref<'loading' | 'ready' | 'error'>('loading');
const problem = ref<string | null>(null);
const retryable = ref(false);
const busy = ref(false);

type Face = { name: string; image?: string | null };
type Outcome = {
  faces: Face[];
  title: string;
  line?: string;
  primary: { label: string; run: () => void };
  secondary?: { label: string; run: () => void };
};
const outcome = ref<Outcome | null>(null);

const words = computed(() => (preview.value ? previewWords(preview.value) : null));
const heading = computed(() =>
  outcome.value
    ? 'Connected'
    : code.value?.startsWith('U-')
      ? 'Add a friend'
      : code.value
        ? 'Join a group'
        : 'Connect',
);
useHead({ title: heading });

async function load() {
  problem.value = null;
  if (!code.value) {
    state.value = 'error';
    retryable.value = false;
    problem.value = 'That isn’t a Sober Spend code. Codes look like U-7KQ2MX or G-FLAT4B.';
    return;
  }
  state.value = 'loading';
  try {
    preview.value = await api.previewCode(code.value);
    state.value = 'ready';
  } catch (e) {
    state.value = 'error';
    problem.value = e instanceof Error ? e.message : 'Couldn’t open this code. Try again.';
    // A code that leads nowhere won't on a second try; a lost connection might.
    retryable.value =
      !(e instanceof ApiError) || ['network', 'server', 'rate_limited'].includes(e.code);
  }
}
onMounted(() => void load());

const home = () => navigateTo('/app');

async function act() {
  const p = preview.value;
  const w = words.value;
  const c = code.value;
  if (!p || !w || !c) return;
  if (w.action === 'done') return void home();
  if (w.action === 'open') {
    if (p.kind === 'friend') return void navigateTo(`/app/people/${p.user.id}`);
    const mine = store.data.value?.groups.find((g) => g.inviteCode === c);
    return void navigateTo(mine ? `/app/groups/${mine.id}` : '/app/groups');
  }
  busy.value = true;
  problem.value = null;
  try {
    const result = await store.mutate(() => api.connect({ code: c, request: w.action === 'ask' }), {
      wait: true,
    });
    const me = store.data.value?.me;
    const meFace = me ? [{ name: me.name, image: me.image }] : [];
    const faces = p.kind === 'group' ? p.group.people : [];
    if (result.kind === 'friend') {
      const s = successWords.friendAdded(result.user.name);
      const id = result.user.id;
      outcome.value = {
        faces: [...meFace, { name: result.user.name, image: result.user.image }],
        title: s.title,
        line: s.line,
        primary: {
          label: s.primary,
          run: () =>
            void navigateTo({ path: `/app/people/${id}`, query: { sheet: 'add', friend: id } }),
        },
        secondary: { label: s.secondary, run: () => void navigateTo(`/app/people/${id}`) },
      };
    } else if (result.kind === 'group') {
      const s = successWords.joined(result.group.name);
      const id = result.group.id;
      outcome.value = {
        faces: [...faces, ...meFace],
        title: s.title,
        primary: {
          label: s.primary,
          run: () =>
            void navigateTo({ path: `/app/groups/${id}`, query: { sheet: 'add', group: id } }),
        },
        secondary: { label: s.secondary, run: () => void navigateTo(`/app/groups/${id}`) },
      };
    } else {
      const s = successWords.requestSent(result.group.name);
      outcome.value = {
        faces,
        title: s.title,
        line: s.line,
        primary: { label: s.primary, run: () => void home() },
      };
    }
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t connect. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.connect {
  display: grid;
  gap: 18px;
  max-width: 560px;
}
.meta {
  margin: 0;
  font-size: 17px;
}
.card {
  display: grid;
  justify-items: center;
  gap: 14px;
  padding: 40px 24px 28px;
  text-align: center;
}
.mark {
  min-height: 88px;
  display: grid;
  place-items: center;
}
.rule {
  width: 72px;
  height: 3px;
  border-radius: 2px;
  background: var(--rule);
}
h2 {
  margin: 0;
  font-weight: 800;
  font-size: 30px;
  letter-spacing: -0.035em;
  line-height: 1.15;
  max-width: 420px;
}
.line {
  margin: 0;
  color: var(--muted);
  font-size: 17px;
  max-width: 380px;
}
.acts {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
</style>
