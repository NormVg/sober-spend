<template>
  <HairlineFigure
    class="spike"
    name="spike"
    label="Seven receipts on a bill spike. Point at one to read it.">
    <template #default="{ code }">
      <div class="slip" aria-live="polite">
        <template v-if="SLIPS[code]">
          <div class="slip-top">
            <span class="kind" :style="{ color: SLIPS[code].color }">{{ SLIPS[code].kind }}</span>
            <span class="where">{{ SLIPS[code].where }}</span>
          </div>
          <div class="slip-main">
            <span class="what">{{ SLIPS[code].what }}</span>
            <span class="num amount"><span class="sym">₹</span>{{ SLIPS[code].amount }}</span>
          </div>
          <div class="outcome" :style="{ color: SLIPS[code].tone }">
            <span class="pip" :style="{ background: SLIPS[code].tone }" />{{ SLIPS[code].outcome }}
          </div>
        </template>
        <template v-else>
          <div class="slip-top"><span class="kind">This month</span></div>
          <div class="slip-main">
            <span class="what">Seven slips, one per friend.</span>
          </div>
          <div class="outcome muted">Point at a receipt to read it.</div>
        </template>
      </div>
    </template>
  </HairlineFigure>
</template>

<script setup lang="ts">
/** The hero: the bill spike, and the receipt each slip stands for. */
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
</script>

<style scoped>
.spike {
  max-width: 580px;
  justify-self: center;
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
  /* One line, always: the caption keeps its height as the slips change. */
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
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
