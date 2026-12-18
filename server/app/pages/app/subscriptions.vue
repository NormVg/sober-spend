<template>
  <AppPage title="Subscriptions">
    <template #sub>
      <p v-if="subs.length" class="sub">
        <span
          ><span class="small-caps">A month</span> <b class="t-text">{{ money(monthly) }}</b></span
        >
        <span
          ><span class="small-caps">A year</span> <b class="t-text">{{ money(yearly) }}</b></span
        >
      </p>
    </template>
    <template #actions>
      <button class="b b-quiet" type="button" @click="sheet.open('subscription', { sub: 'new' })">
        <AppIcon name="plus" :size="18" /> Add a subscription
      </button>
    </template>

    <template v-if="ledger">
      <AppEmpty
        v-if="!subs.length"
        :art="[
          { icon: 'fun', color: CATEGORY_META.fun.color },
          { icon: 'reset', color: '#FFD3DE' },
          { icon: 'bills', color: CATEGORY_META.bills.color },
        ]"
        title="No subscriptions yet"
        body="Netflix, the gym, your phone plan: what renews, and when."
        :primary="{
          label: 'Add a subscription',
          icon: 'plus',
          run: () => sheet.open('subscription', { sub: 'new' }),
        }"
        :secondary="{ label: 'Back to You', run: () => navigateTo('/app/you') }" />
      <div v-else class="lists">
        <template v-if="due.length">
          <p class="small-caps section">Due · {{ due.length }}</p>
          <div v-for="s in due" :key="`due-${s.id}`" class="due rise">
            <span class="words">
              <span class="title"
                >{{ s.name }} {{ renewalWords(s.nextOn, today) }} · {{ money(s.amountMinor) }}</span
              >
              <span class="meta">{{ groupName(s) ? `Split in ${groupName(s)}` : 'Just you' }}</span>
            </span>
            <span class="acts">
              <button class="b b-ghost" type="button" :disabled="busy" @click="skip(s)">
                Skip
              </button>
              <button class="b b-quiet" type="button" :disabled="busy" @click="record(s)">
                <AppIcon name="plus" :size="16" /> Add it
              </button>
            </span>
          </div>
        </template>

        <p class="small-caps section">All · {{ subs.length }}</p>
        <button
          v-for="(s, i) in subs"
          :key="s.id"
          type="button"
          class="line rise"
          :style="{ animationDelay: `${Math.min(i, 10) * 30}ms` }"
          @click="sheet.open('subscription', { sub: s.id })">
          <span class="words">
            <span class="title">{{ s.name }}</span>
            <span class="meta mark">
              <AppIcon
                :name="CATEGORY_META[s.category].icon"
                :size="14"
                :style="{ color: CATEGORY_META[s.category].color }" />
              {{
                [everyWord(s.every), s.paused ? null : renewalWords(s.nextOn, today), groupName(s)]
                  .filter(Boolean)
                  .join(' · ')
              }}
            </span>
          </span>
          <span class="end">
            <b>{{ money(s.amountMinor) }}</b>
            <span v-if="s.paused" class="meta t-faint">Paused</span>
            <span v-else-if="!s.auto" class="meta t-faint">asks first</span>
          </span>
        </button>
      </div>
    </template>
  </AppPage>
</template>

<script setup lang="ts">
/**
 * What renews, and when: the cost a month and a year, the "Ask me first" renewals waiting on
 * you (Add it or Skip), then every subscription. Only you see these.
 */
definePageMeta({ layout: 'ledger', middleware: 'session' });
const sheet = useSheet();
const toast = useToast();
const { money } = useCurrency();
const store = useLedger();
const ledger = computed(() => store.data.value);
const today = dayOf(new Date());

const subs = computed(() =>
  [...(ledger.value?.subscriptions ?? [])].sort(
    (a, b) =>
      Number(a.paused) - Number(b.paused) ||
      a.nextOn.localeCompare(b.nextOn) ||
      a.name.localeCompare(b.name),
  ),
);
const due = computed(() => dueToConfirm(subs.value, today));
const monthly = computed(() => monthlyCost(subs.value));
const yearly = computed(() => yearlyCost(subs.value));
const groupName = (s: Subscription) =>
  s.groupId ? (ledger.value?.groups.find((g) => g.id === s.groupId)?.name ?? null) : null;

const busy = ref(false);
async function run(work: () => Promise<unknown>, done: string) {
  if (busy.value) return;
  busy.value = true;
  try {
    await store.mutate(work);
    toast.show(done);
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Something went wrong. Try again.');
  } finally {
    busy.value = false;
  }
}
const record = (s: Subscription) =>
  run(() => api.recordSubscription(s.id), `Added ${s.name} · ${money(s.amountMinor)}`);
const skip = (s: Subscription) => run(() => api.skipSubscription(s.id), `Skipped ${s.name}`);
useHead({ title: 'Subscriptions' });
</script>

<style scoped>
.sub {
  display: flex;
  gap: 22px;
  margin: 10px 0 0;
}
.sub > span {
  display: grid;
  gap: 2px;
}
.lists {
  max-width: 720px;
}
.section {
  margin: 28px 0 8px;
}
.due {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 8px;
  border-radius: 16px;
  background: var(--surface);
}
.due .words {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 2px;
}
.due .title {
  font-weight: 600;
}
.acts {
  display: flex;
  gap: 8px;
  flex: none;
}
.mark {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
