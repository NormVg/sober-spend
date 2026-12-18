<template>
  <AppSkeleton v-if="!ledger" :rows="2" />
  <p v-else-if="!friend" class="missing meta">You’re not connected with this person anymore.</p>
  <SheetBody v-else @submit="save">
    <AppAmount v-model="amount" autofocus />
    <div class="chips">
      <button
        type="button"
        class="chip"
        :aria-pressed="direction === 'i_paid'"
        @click="direction = 'i_paid'">
        You paid {{ first }}
      </button>
      <button
        type="button"
        class="chip"
        :aria-pressed="direction === 'they_paid'"
        @click="direction = 'they_paid'">
        {{ first }} paid you
      </button>
    </div>
    <p class="meta">
      Records a payment made by cash, UPI or bank transfer. It doesn’t send money, and it counts
      across every group you share with {{ first }}.
      <template v-if="balance !== 0"
        >Now {{ balance > 0 ? `${first} owes you` : `you owe ${first}` }}
        {{ money(Math.abs(balance)) }}.</template
      >
    </p>
    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!amountMinor || busy">
        {{ busy ? 'Recording…' : 'Record payment' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const { money } = useCurrency();
const friendId = sheet.param('friend') ?? '';
const friend = computed(() => ledger.value?.users[friendId] ?? null);
const first = computed(() => friend.value?.name.split(' ')[0] ?? '');
const balance = computed(() =>
  ledger.value
    ? pairBalance(ledger.value.me.id, friendId, ledger.value.expenses, ledger.value.settlements)
        .totalMinor
    : 0,
);
const direction = ref<'i_paid' | 'they_paid'>('i_paid');
const amount = ref('');
watch(
  ledger,
  (l, before) => {
    if (!l || before) return;
    direction.value = balance.value > 0 ? 'they_paid' : 'i_paid';
    amount.value = balance.value === 0 ? '' : String(Math.abs(balance.value) / 100);
  },
  { immediate: true },
);
const amountMinor = computed(() => parseMinor(amount.value));
const busy = ref(false);
const problem = ref<string | null>(null);
async function save() {
  if (!amountMinor.value || busy.value || !friend.value) return;
  busy.value = true;
  problem.value = null;
  const minor = amountMinor.value;
  try {
    await store.mutate(() =>
      api.settleUp({ withUserId: friendId, amountMinor: minor, direction: direction.value }),
    );
    sheet.close();
    toast.show(`Recorded ${money(minor)} with ${friend.value.name}`);
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t record the payment. Try again.';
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
</style>
