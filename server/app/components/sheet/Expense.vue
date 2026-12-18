<template>
  <AppSkeleton v-if="!ledger" :rows="3" />
  <div v-else-if="!expense" class="gone">
    <AppEmpty
      :art="[
        { icon: 'tab', color: '#5B4B52' },
        { icon: 'trash', color: '#9A8990' },
        { icon: 'tab', color: '#5B4B52' },
      ]"
      title="This expense was deleted"
      body="It no longer counts toward anyone’s balance."
      :primary="{ label: 'Close', run: () => sheet.close() }" />
  </div>
  <SheetBody v-else @submit="remove">
    <div class="paper slip rise" style="--paper: var(--surface-high)">
      <p class="kind small-caps">
        <AppIcon :name="meta.icon" :size="15" :style="{ color: meta.color }" />
        <span :style="{ color: meta.color }">{{ meta.label }}</span>
        <span class="t-faint">·</span>
        <span>{{ group ? group.name : when }}</span>
      </p>
      <h3 class="what">{{ expense.description }}</h3>
      <p v-if="group" class="meta">{{ when }}</p>
      <template v-if="!personal">
        <div class="perf" />
        <ul class="lines">
          <li v-for="s in splits" :key="s.userId">
            <div class="leader">
              <span class="who"
                ><AppAvatar
                  :name="nameOf(ledger, s.userId)"
                  :image="ledger.users[s.userId]?.image"
                  :size="26" />{{ nameOf(ledger, s.userId) }}</span
              >
              <span class="dots" />
              <AppMoney :minor="s.shareMinor" size="small" />
            </div>
            <p class="meta status" :class="`t-${statusTone(s.userId)}`">{{ statusOf(s.userId) }}</p>
          </li>
        </ul>
      </template>
      <div class="perf" />
      <div class="total">
        <div>
          <p class="small-caps">Total</p>
          <p class="meta">
            {{
              personal
                ? 'just you'
                : `paid by ${payer === 'You' ? 'you' : payer} · split ${expense.splits.length} ways`
            }}
          </p>
        </div>
        <AppMoney :minor="expense.amountMinor" size="large" tone="blush" symbol />
      </div>
    </div>
    <p class="outcome rise" style="animation-delay: 120ms">
      <span class="dot" :class="`bg-${impact.tone}`" />{{ outcome }}
    </p>

    <template v-if="expense.createdBy === ledger.me.id" #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <div v-if="moving" class="confirm">
        <p class="meta">It moves out of your spending and stays in what’s owed between you.</p>
        <div class="confirm-acts">
          <button class="b b-quiet" type="button" @click="moving = false">Keep it</button>
          <button class="b b-primary" type="button" :disabled="busy" @click="toPayment">
            {{ busy ? 'Moving…' : shapeLabel }}
          </button>
        </div>
      </div>
      <button
        v-else-if="shape && !confirming"
        class="b b-quiet"
        type="button"
        @click="moving = true">
        <AppIcon name="settle" :size="18" /> {{ shapeLabel }}
      </button>
      <div v-if="confirming" class="confirm">
        <p class="meta">
          Delete this expense? It’s removed for everyone in it, and balances update. This can’t be
          undone.
        </p>
        <div class="confirm-acts">
          <button class="b b-quiet" type="button" @click="confirming = false">Keep it</button>
          <button class="b b-danger" type="submit" :disabled="busy" autofocus>
            <AppIcon name="trash" :size="18" />{{ busy ? 'Deleting…' : 'Delete expense' }}
          </button>
        </div>
      </div>
      <button v-else-if="!moving" class="b b-danger-quiet" type="button" @click="confirming = true">
        <AppIcon name="trash" :size="18" /> Delete expense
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
const id = sheet.param('expense');

const expense = computed(() => ledger.value?.expenses.find((e) => e.id === id) ?? null);
const meta = computed(() => CATEGORY_META[expense.value!.category]);
const group = computed(() => ledger.value!.groups.find((g) => g.id === expense.value!.groupId));
const when = computed(() =>
  new Date(expense.value!.createdAt).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }),
);
const me = computed(() => ledger.value!.me.id);
const payer = computed(() => firstName(ledger.value!.users[expense.value!.paidBy], me.value));
const personal = computed(
  () =>
    expense.value!.splits.length === 1 &&
    expense.value!.splits[0]!.userId === expense.value!.paidBy,
);
// the payer first, then everyone else
const splits = computed(() =>
  [...expense.value!.splits].sort(
    (a, b) =>
      Number(b.userId === expense.value!.paidBy) - Number(a.userId === expense.value!.paidBy),
  ),
);
const statusOf = (uid: string) =>
  uid === expense.value!.paidBy
    ? `paid ${money(expense.value!.amountMinor)}`
    : `owes ${expense.value!.paidBy === me.value ? 'you' : payer.value}`;
const statusTone = (uid: string): Tone =>
  uid === expense.value!.paidBy
    ? 'muted'
    : expense.value!.paidBy === me.value
      ? 'owed'
      : uid === me.value
        ? 'owe'
        : 'muted';

const impact = computed(() => impactWords(expense.value!, ledger.value!, money));
/** One plain sentence on what this expense did to your balance. */
const outcome = computed(() => {
  const e = expense.value!;
  const l = ledger.value!;
  const i = impactOf(e, me.value);
  const names = e.splits
    .filter((s) => s.userId !== e.paidBy)
    .map((s) => firstName(l.users[s.userId], me.value));
  const list =
    names.length <= 2
      ? names.join(' and ')
      : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  if (i.kind === 'lent')
    return `You paid, so ${list} ${names.length === 1 ? 'owes' : 'owe'} you ${money(i.amountMinor)}.`;
  if (i.kind === 'borrowed') return `${payer.value} paid, so you owe ${money(i.amountMinor)}.`;
  if (i.kind === 'not_involved') return 'You’re not in this expense.';
  return 'Only yours. It counts toward your own spending.';
});

// A loan or a repayment written down as an expense: offer to make it what it was.
const shape = computed(() =>
  expense.value && ledger.value ? moneyGivenShape(expense.value, ledger.value.me.id) : null,
);
const shapeLabel = computed(() =>
  shape.value === 'gave' ? 'Make it money you gave' : 'Make it money you got',
);
const moving = ref(false);
async function toPayment() {
  if (!expense.value || busy.value) return;
  busy.value = true;
  problem.value = null;
  const gave = shape.value === 'gave';
  try {
    await store.mutate(() => api.expenseToPayment(expense.value!.id));
    sheet.close();
    toast.show(gave ? 'Moved to money you gave' : 'Moved to money you got');
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t change it. Try again.';
  } finally {
    busy.value = false;
  }
}

const confirming = ref(false);
const busy = ref(false);
const problem = ref<string | null>(null);
async function remove() {
  if (!confirming.value || !expense.value || busy.value) return;
  busy.value = true;
  problem.value = null;
  try {
    await store.mutate(() => api.deleteExpense(expense.value!.id));
    sheet.close();
    toast.show('Expense deleted');
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t delete the expense. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.slip {
  margin-bottom: 14px;
  border-radius: 22px 22px 0 0;
}
.kind {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
}
.what {
  margin: 0 0 2px;
  font-weight: 800;
  font-size: 32px;
  line-height: 1.12;
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}
.meta {
  margin: 0;
}
.lines {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}
.who {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.status {
  margin-left: 34px;
  font-size: 13px;
}
.total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}
.total .small-caps {
  margin: 0;
}
.outcome {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0;
  font-weight: 600;
  color: var(--muted);
}
.dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--settled);
  transform: translateY(-1px);
}
.bg-owed {
  background: var(--owed);
}
.bg-owe {
  background: var(--owe);
}
.confirm {
  display: grid;
  gap: 10px;
}
.confirm-acts {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.gone {
  padding: 0 26px;
}
</style>
