<template>
  <div class="table">
    <div class="head" aria-hidden="true">
      <span class="small-caps c-what">What</span>
      <span class="small-caps c-paid">Paid by</span>
      <span class="small-caps c-amount">Amount</span>
      <span class="small-caps c-you">For you</span>
    </div>
    <section v-for="s in sections" :key="s.key">
      <h3 v-if="s.title" class="day">
        <span>{{ s.title }}</span>
        <span v-if="dayAside" class="t-faint">{{ dayAside(s.data) }}</span>
      </h3>
      <ul>
        <li
          v-for="(e, i) in s.data"
          :key="e.id"
          class="rise"
          :style="{ animationDelay: `${Math.min(i, 10) * 30}ms` }">
          <button class="line row" type="button" @click="sheet.open('expense', { expense: e.id })">
            <span class="c-what words">
              <span class="title">{{ e.description }}</span>
              <span class="mark meta">
                <AppIcon
                  :name="CATEGORY_META[e.category].icon"
                  :size="14"
                  :style="{ color: CATEGORY_META[e.category].color }" />
                <span class="where">{{ metaOf(e) }}</span>
              </span>
            </span>
            <span class="c-paid payer">
              <AppAvatar
                :name="nameOf(ledger, e.paidBy)"
                :image="ledger.users[e.paidBy]?.image"
                :size="24" />
              <span>{{ nameOf(ledger, e.paidBy) }}</span>
            </span>
            <span class="c-amount"><AppMoney :minor="e.amountMinor" size="small" /></span>
            <span class="c-you you" :class="`t-${impactWords(e, ledger, money).tone}`">{{
              impactWords(e, ledger, money).text
            }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
/**
 * Expenses as a ledger table: what and where, who paid, the amount, and what it means for
 * you, by day unless `flat`. A row opens the expense. Narrow screens fold it into two lines.
 */
const props = defineProps<{
  expenses: Expense[];
  ledger: Ledger;
  flat?: boolean;
  dayAside?: (day: Expense[]) => string;
}>();
const { money } = useCurrency();
const sheet = useSheet();
/** The line under an expense: where, who added it when it wasn't you, and the day. */
function metaOf(e: Expense) {
  const adder =
    e.createdBy === props.ledger.me.id ? null : `${nameOf(props.ledger, e.createdBy)} added`;
  return [whereOf(e, props.ledger), adder, props.flat ? formatDay(e.createdAt) : null]
    .filter(Boolean)
    .join(' · ');
}
const sections = computed(() =>
  props.flat
    ? [{ key: 'all', title: '', data: props.expenses }]
    : groupByDay(props.expenses, (e) => e.createdAt),
);
</script>

<style scoped>
.table {
  container-type: inline-size;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.head,
.row {
  display: grid;
  grid-template-columns: minmax(0, 2.4fr) minmax(0, 1.1fr) 110px 170px;
  gap: 16px;
  align-items: center;
}
.head {
  padding: 0 14px 10px;
  border-bottom: 1.5px solid var(--hairline);
}
.c-amount {
  text-align: right;
}
.c-you {
  text-align: right;
}
.day {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 0;
  padding: 24px 14px 4px;
  font-weight: 700;
  font-size: 14.5px;
  color: var(--muted);
}
.day .t-faint {
  font-weight: 500;
  font-size: 13.5px;
}
.mark {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.where {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.payer {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--muted);
  font-size: 15px;
}
.payer span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.you {
  font-weight: 600;
  font-size: 14.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@container (max-width: 620px) {
  .head {
    display: none;
  }
  .row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: 'what amount' 'what you';
    row-gap: 2px;
  }
  .c-what {
    grid-area: what;
  }
  .c-paid {
    display: none;
  }
  .c-amount {
    grid-area: amount;
  }
  .c-you {
    grid-area: you;
    font-size: 13px;
  }
}
</style>
