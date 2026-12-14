<template>
  <AppPage :title="monthName()">
    <template #sub>
      <p class="meta sub">Day {{ progress.day }} of {{ progress.days }}</p>
    </template>
    <template #actions>
      <button class="b b-quiet hide-sm" type="button" @click="sheet.open('scan')">
        <AppIcon name="scan" :size="18" /> Scan a code
      </button>
      <button class="b b-primary hide-sm" type="button" @click="sheet.open('add')">
        <AppIcon name="plus" :size="18" /> Add expense
      </button>
    </template>

    <template v-if="ledger">
      <AppEmpty
        v-if="!ledger.expenses.length"
        :art="[
          { icon: 'food', color: CATEGORY_META.food.color },
          { icon: 'tab', color: '#FFD3DE' },
          { icon: 'travel', color: CATEGORY_META.travel.color },
        ]"
        title="Your tab is empty"
        body="Add what you spend, alone or split with friends. Your share of the month adds up here."
        :primary="{ label: 'Add your first expense', icon: 'plus', run: () => sheet.open('add') }"
        :secondary="{
          label: 'Scan a friend’s code',
          icon: 'scan',
          run: () => sheet.open('scan'),
        }" />
      <div v-else class="split">
        <aside class="month">
          <section>
            <p class="small-caps">Your share · {{ monthName() }}</p>
            <AppMoney :minor="spent" size="large" tone="blush" symbol animate />
            <p class="meta">about {{ money(Math.round(spent / progress.day)) }} a day</p>
            <div class="rule" />
          </section>

          <section v-if="byKind.length">
            <p class="small-caps label">What it went on</p>
            <ul class="kinds">
              <li v-for="k in byKind" :key="k.c">
                <span class="kind-head">
                  <AppIcon
                    :name="CATEGORY_META[k.c].icon"
                    :size="15"
                    :style="{ color: CATEGORY_META[k.c].color }" />
                  <span class="kind-name">{{ CATEGORY_META[k.c].label }}</span>
                  <span class="t-muted">{{ money(k.minor) }}</span>
                </span>
                <span class="bar"
                  ><span
                    :style="{
                      width: `${Math.max(3, (k.minor / byKind[0]!.minor) * 100)}%`,
                      background: CATEGORY_META[k.c].color,
                    }"
                /></span>
              </li>
            </ul>
          </section>

          <section v-if="people.length">
            <p class="small-caps label">Balances</p>
            <div class="stats">
              <span
                ><span class="small-caps">Coming in</span
                ><b :class="owedToMe ? 't-owed' : 't-settled'">{{ money(owedToMe) }}</b></span
              >
              <span
                ><span class="small-caps">Going out</span
                ><b :class="iOwe ? 't-owe' : 't-settled'">{{ money(iOwe) }}</b></span
              >
            </div>
            <NuxtLink
              v-for="p in people.slice(0, 5)"
              :key="p.user.id"
              :to="`/app/people/${p.user.id}`"
              class="line">
              <AppAvatar :name="p.user.name" :image="p.user.image" :size="30" />
              <span class="words"
                ><span class="title">{{ p.user.name }}</span></span
              >
              <span class="end">
                <b :class="p.balanceMinor ? 't-text' : 't-settled'">{{
                  money(Math.abs(p.balanceMinor))
                }}</b>
                <span class="meta" :class="`t-${balanceWords(p.balanceMinor).tone}`">{{
                  balanceWords(p.balanceMinor).phrase
                }}</span>
              </span>
            </NuxtLink>
            <NuxtLink v-if="people.length > 5" to="/app/people" class="b b-ghost more"
              >All {{ peopleCount(people.length) }}</NuxtLink
            >
          </section>
        </aside>

        <div class="ledger">
          <AppExpenses
            :expenses="ledger.expenses"
            :ledger="ledger"
            :day-aside="
              (day) => `yours ${money(day.reduce((s, e) => s + shareOf(e, ledger!.me.id), 0))}`
            " />
        </div>
      </div>
    </template>
  </AppPage>
</template>

<script setup lang="ts">
/**
 * Home: the month's ledger as a table, and beside it the month in brief: your share (the one
 * loud number), what it went on, and who owes whom. On a phone the brief comes first.
 */
definePageMeta({ layout: 'ledger', middleware: 'session' });
useHead({ title: 'Home' });
const sheet = useSheet();
const { money } = useCurrency();
const store = useLedger();
const ledger = computed(() => store.data.value);
const progress = monthProgress();

const spent = computed(() =>
  ledger.value ? spentBy(ledger.value.me.id, ledger.value.expenses, monthRange()) : 0,
);
const people = computed(() => (ledger.value ? peopleBalances(ledger.value) : []));
const owedToMe = computed(() => totals(people.value).owedToMe);
const iOwe = computed(() => totals(people.value).iOwe);
const byKind = computed(() => {
  const l = ledger.value;
  if (!l) return [];
  const { from, to } = monthRange();
  const inMonth = l.expenses.filter((e) => {
    const t = new Date(e.createdAt);
    return t >= from && t < to;
  });
  return CATEGORIES.map((c) => ({
    c,
    minor: inMonth.filter((e) => e.category === c).reduce((s, e) => s + shareOf(e, l.me.id), 0),
  }))
    .filter((k) => k.minor > 0)
    .sort((a, b) => b.minor - a.minor);
});

// A join link opened before signing in: open it now.
onMounted(() => {
  const pending = sessionStorage.getItem('connect:pending');
  if (pending) {
    sessionStorage.removeItem('connect:pending');
    void navigateTo(`/app/connect/${pending}`);
  }
});
</script>

<style scoped>
.sub {
  margin: 4px 0 0;
}
.split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  grid-template-areas: 'ledger month';
  gap: 56px;
  align-items: start;
}
.ledger {
  grid-area: ledger;
}
.month {
  grid-area: month;
  position: sticky;
  top: 24px;
  display: grid;
  gap: 28px;
}
.month section {
  display: grid;
  gap: 8px;
}
.month .small-caps,
.month .meta {
  margin: 0;
}
.rule {
  margin-top: 8px;
}
.label {
  padding-bottom: 4px;
}
.kinds {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}
.kinds li {
  display: grid;
  gap: 6px;
}
.kind-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 15px;
}
.kind-name {
  flex: 1;
}
.bar {
  height: 4px;
  border-radius: 2px;
  background: var(--hairline);
  overflow: hidden;
}
.bar span {
  display: block;
  height: 100%;
  border-radius: 2px;
}
.stats {
  display: flex;
  gap: 32px;
  padding-bottom: 6px;
}
.stats > span {
  display: grid;
  gap: 2px;
}
.stats b {
  font-size: 20px;
  letter-spacing: -0.03em;
}
.line {
  min-height: 56px;
  padding: 8px 10px;
}
.more {
  justify-self: start;
}
@media (max-width: 1100px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'month' 'ledger';
    gap: 32px;
  }
  .month {
    position: static;
  }
  .month section:not(:first-child) {
    display: none;
  }
}
</style>
