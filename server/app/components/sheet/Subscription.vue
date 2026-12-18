<template>
  <AppSkeleton v-if="!ledger" :rows="3" />
  <div v-else-if="!adding && !existing" class="gone">
    <AppEmpty
      :art="[
        { icon: 'tab', color: '#5B4B52' },
        { icon: 'trash', color: '#9A8990' },
        { icon: 'tab', color: '#5B4B52' },
      ]"
      title="This subscription is gone"
      body="It was deleted. Expenses it added stay in your tab."
      :primary="{ label: 'Close', run: () => sheet.close() }" />
  </div>
  <SheetBody v-else @submit="save">
    <AppAmount v-model="amount" autofocus />
    <label class="field">
      <span class="small-caps">Name</span>
      <input
        v-model="name"
        class="input"
        maxlength="60"
        placeholder="Netflix, the gym, phone plan" />
    </label>

    <div class="field">
      <span class="small-caps">Renews</span>
      <AppSegmented
        :model-value="every"
        label="How often it renews"
        :options="[
          { value: 'month', label: 'Monthly' },
          { value: 'year', label: 'Yearly' },
        ]"
        @update:model-value="chooseEvery" />
    </div>

    <label class="field">
      <span class="small-caps">Next renewal · {{ shortDay(nextOn, today) }}</span>
      <input
        :value="nextOn"
        class="input"
        type="date"
        :min="nextOn < today ? nextOn : today"
        required
        @input="pickDate(($event.target as HTMLInputElement).value)" />
    </label>

    <div class="field">
      <span class="small-caps">Kind</span>
      <div class="chips">
        <button
          v-for="c in CATEGORIES"
          :key="c"
          type="button"
          class="chip"
          :aria-pressed="category === c"
          @click="category = c">
          <AppIcon
            :name="CATEGORY_META[c].icon"
            :size="16"
            :style="category === c ? undefined : { color: CATEGORY_META[c].color }" />{{
            CATEGORY_META[c].label
          }}
        </button>
      </div>
    </div>

    <div class="field">
      <span class="small-caps">Who pays</span>
      <div class="chips">
        <button type="button" class="chip" :aria-pressed="groupId === null" @click="groupId = null">
          Just me
        </button>
        <button
          v-for="g in ledger.groups"
          :key="g.id"
          type="button"
          class="chip"
          :aria-pressed="groupId === g.id"
          @click="groupId = g.id">
          <AppIcon name="group" :size="16" />{{ g.name }}
        </button>
      </div>
      <p v-if="groupId" class="meta t-faint">
        You pay; it’s split equally with everyone in the group when it renews. Only you see the
        subscription.
      </p>
    </div>

    <div class="field">
      <span class="small-caps">When it renews</span>
      <AppSegmented
        v-model="renews"
        label="When it renews"
        :options="[
          { value: 'auto', label: 'Add it for me' },
          { value: 'ask', label: 'Ask me first' },
        ]" />
      <p class="meta t-faint">
        {{
          renews === 'auto'
            ? 'Added to your tab on the day it renews.'
            : 'On the day it renews, you’re asked to add it or skip it.'
        }}
      </p>
    </div>

    <div v-if="existing" class="manage">
      <button class="b b-quiet" type="button" :disabled="busy" @click="togglePause">
        {{ existing.paused ? 'Resume' : 'Pause' }}
      </button>
      <div v-if="confirming" class="confirm">
        <p class="meta">
          Delete {{ existing.name }}? It stops being added. Expenses it already added stay in your
          tab.
        </p>
        <div class="confirm-acts">
          <button class="b b-quiet" type="button" @click="confirming = false">Keep it</button>
          <button class="b b-danger" type="button" :disabled="busy" @click="remove">
            <AppIcon name="trash" :size="18" />Delete subscription
          </button>
        </div>
      </div>
      <button v-else class="b b-danger-quiet" type="button" @click="confirming = true">
        <AppIcon name="trash" :size="18" /> Delete subscription
      </button>
    </div>

    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!canSave || busy">
        {{ busy ? 'Saving…' : existing ? 'Save changes' : 'Add subscription' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/** Add a subscription (`?sub=new`) or change one of yours, the same fields as the phone app. */
const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const { money } = useCurrency();
const subId = sheet.param('sub') ?? 'new';
const adding = subId === 'new';
const existing = computed(() =>
  adding ? null : (ledger.value?.subscriptions?.find((s) => s.id === subId) ?? null),
);
const today = dayOf(new Date());

const amount = ref('');
const name = ref('');
const every = ref<Every>('month');
const nextOn = ref(firstRenewal(today, 'month'));
const datePicked = ref(false);
const category = ref<Category>('bills');
const groupId = ref<string | null>(null);
const renews = ref<'auto' | 'ask'>('auto');
watch(
  existing,
  (s, before) => {
    if (!s || before) return;
    amount.value = String(s.amountMinor / 100);
    name.value = s.name;
    every.value = s.every;
    nextOn.value = s.nextOn;
    datePicked.value = true;
    category.value = s.category;
    groupId.value =
      s.groupId && ledger.value?.groups.some((g) => g.id === s.groupId) ? s.groupId : null;
    renews.value = s.auto ? 'auto' : 'ask';
  },
  { immediate: true },
);

// A new one's date follows Monthly/Yearly until it's picked by hand.
function chooseEvery(value: Every) {
  every.value = value;
  if (!datePicked.value) nextOn.value = firstRenewal(today, value);
}
function pickDate(value: string) {
  if (!parseDay(value)) return;
  nextOn.value = value;
  datePicked.value = true;
}

const amountMinor = computed(() => evaluateAmount(amount.value));
const canSave = computed(() => !!name.value.trim() && !!amountMinor.value);
const busy = ref(false);
const problem = ref<string | null>(null);
const confirming = ref(false);

async function act(work: () => Promise<unknown>, done: string, close = true) {
  if (busy.value) return;
  busy.value = true;
  problem.value = null;
  try {
    await store.mutate(work);
    if (close) sheet.close();
    toast.show(done);
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Something went wrong. Try again.';
  } finally {
    busy.value = false;
  }
}

function save() {
  const minor = amountMinor.value;
  if (!canSave.value || !minor) return;
  const input = {
    name: name.value.trim(),
    amountMinor: minor,
    category: category.value,
    every: every.value,
    nextOn: nextOn.value,
    anchorDay: parseDay(nextOn.value)?.d,
    auto: renews.value === 'auto',
    groupId: groupId.value,
  };
  const s = existing.value;
  void act(
    () => (s ? api.editSubscription(s.id, input) : api.addSubscription(input)),
    s ? `Saved ${input.name}` : `Added ${input.name} · ${money(minor)}`,
  );
}
function togglePause() {
  const s = existing.value;
  if (!s) return;
  void act(
    () => api.editSubscription(s.id, { paused: !s.paused }),
    s.paused ? `Resumed ${s.name}` : `Paused ${s.name}`,
    false,
  );
}
function remove() {
  const s = existing.value;
  if (!s) return;
  void act(() => api.deleteSubscription(s.id), 'Subscription deleted');
}
</script>

<style scoped>
.meta {
  margin: 4px 0 0;
}
.gone {
  padding: 12px 26px 32px;
}
.manage {
  display: grid;
  gap: 12px;
}
.confirm {
  display: grid;
  gap: 10px;
}
.confirm-acts {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
