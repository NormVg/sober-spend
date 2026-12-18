<template>
  <AppSkeleton v-if="!ledger" :rows="2" />
  <p v-else-if="kind === 'settle' && !friend" class="missing meta">
    You’re not connected with this person anymore.
  </p>
  <SheetBody v-else @submit="save">
    <slot name="top" />
    <AppAmount v-model="amount" autofocus />

    <div v-if="kind === 'settle'" class="chips">
      <button
        type="button"
        class="chip"
        :aria-pressed="direction === 'i_paid'"
        @click="chosen = 'i_paid'">
        You gave {{ first }}
      </button>
      <button
        type="button"
        class="chip"
        :aria-pressed="direction === 'they_paid'"
        @click="chosen = 'they_paid'">
        {{ first }} gave you
      </button>
    </div>
    <div v-else class="field">
      <span class="small-caps">Who</span>
      <p v-if="!ledger.friendIds.length" class="meta">
        Connect with someone first: scan their code from People.
      </p>
      <template v-else>
        <AppSearch v-if="ledger.friendIds.length > 3" v-model="query" placeholder="Search people" />
        <ul class="people">
          <li v-for="id in shownPeople" :key="id">
            <button
              type="button"
              class="tick-row"
              role="radio"
              :aria-checked="personId === id"
              @click="personId = id">
              <span class="tick" :class="{ on: personId === id }"
                ><AppIcon v-if="personId === id" name="check" :size="14"
              /></span>
              <AppAvatar :name="nameOf(ledger, id)" :image="ledger.users[id]?.image" :size="28" />
              <span class="who">{{ nameOf(ledger, id) }}</span>
            </button>
          </li>
        </ul>
      </template>
    </div>

    <p class="meta">
      <template v-if="kind === 'gave'"
        >Money you gave to {{ first || 'someone' }}: lent, or paid back. It changes what’s owed
        between you, not your spending.</template
      >
      <template v-else-if="kind === 'got'"
        >Money {{ first || 'someone' }} gave you: paid back, or lent to you. It changes what’s owed
        between you, not your spending.</template
      >
      <template v-else
        >Records money that changed hands by cash, UPI or bank transfer. It doesn’t send money, and
        it counts across every group you share with {{ first }}.</template
      >
      <template v-if="friend && balance !== 0"> Now {{ describe(balance) }}.</template>
      <template v-if="friend && amountMinor"> After: {{ describe(after) }}.</template>
    </p>

    <label class="field">
      <span class="small-caps">Note</span>
      <input v-model="note" class="input" maxlength="80" placeholder="What for? (optional)" />
    </label>

    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!canSave || busy">
        {{
          busy
            ? 'Saving…'
            : !friend
              ? 'Pick a person'
              : amountMinor
                ? `Save ${money(amountMinor)}`
                : 'Enter an amount'
        }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/**
 * Money moving between you and one person, outside any expense: paid back, or lent. It changes
 * what's owed and never your spending, so it only asks which way it went. Settle up (`settle`:
 * the person fixed, the amount what's owed) and Add · Gave / Got (one person you pick) are
 * this one form, as in the phone app.
 */
const props = defineProps<{ kind: 'settle' | 'gave' | 'got'; friendId?: string }>();
const amount = defineModel<string>('amount', { default: '' });

const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const { money } = useCurrency();

const personId = ref<string | null>(props.friendId ?? null);
const friend = computed(() =>
  personId.value ? (ledger.value?.users[personId.value] ?? null) : null,
);
const first = computed(() => friend.value?.name.split(' ')[0] ?? '');
const balance = computed(() =>
  ledger.value && personId.value
    ? pairBalance(
        ledger.value.me.id,
        personId.value,
        ledger.value.expenses,
        ledger.value.settlements,
      ).totalMinor
    : 0,
);
const chosen = ref<'i_paid' | 'they_paid'>('i_paid');
const direction = computed(() =>
  props.kind === 'gave' ? 'i_paid' : props.kind === 'got' ? 'they_paid' : chosen.value,
);
// Settle up starts at what's owed, the right way round.
watch(
  ledger,
  (l, before) => {
    if (!l || before || props.kind !== 'settle') return;
    chosen.value = balance.value > 0 ? 'they_paid' : 'i_paid';
    amount.value = balance.value === 0 ? '' : String(Math.abs(balance.value) / 100);
  },
  { immediate: true },
);
const amountMinor = computed(() => evaluateAmount(amount.value));
const after = computed(() =>
  direction.value === 'i_paid'
    ? balance.value + (amountMinor.value ?? 0)
    : balance.value - (amountMinor.value ?? 0),
);
const describe = (b: number) =>
  b === 0
    ? 'settled up'
    : b > 0
      ? `${first.value} owes you ${money(b)}`
      : `you owe ${first.value} ${money(-b)}`;

const query = ref('');
const shownPeople = computed(() =>
  (ledger.value?.friendIds ?? []).filter(
    (id) => id === personId.value || matchesQuery(nameOf(ledger.value!, id), query.value),
  ),
);

const note = ref('');
const canSave = computed(() => !!amountMinor.value && !!friend.value);
const busy = ref(false);
const problem = ref<string | null>(null);
async function save() {
  const who = friend.value;
  const minor = amountMinor.value;
  if (!canSave.value || busy.value || !who || !minor) return;
  busy.value = true;
  problem.value = null;
  try {
    await store.mutate(() =>
      api.settleUp({
        withUserId: who.id,
        amountMinor: minor,
        direction: direction.value,
        note: note.value.trim() || null,
      }),
    );
    sheet.close();
    const name = who.name.split(' ')[0] ?? who.name;
    toast.show(
      direction.value === 'i_paid'
        ? `You gave ${name} ${money(minor)}`
        : `${name} gave you ${money(minor)}`,
    );
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t record it. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.meta {
  margin: 0;
  line-height: 1.5;
}
.missing {
  padding: 12px 26px 32px;
}
.people {
  list-style: none;
  margin: 0;
  padding: 0;
}
.people li {
  border-bottom: 1.5px solid var(--hairline);
}
.tick-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 54px;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.tick {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 11px;
  box-shadow: inset 0 0 0 1.5px var(--faint);
  color: var(--ink);
}
.tick.on {
  background: var(--blush);
  box-shadow: none;
}
.who {
  font-weight: 600;
}
</style>
