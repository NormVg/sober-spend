<template>
  <AppPage title="People">
    <template #sub>
      <p v-if="people.length" class="sub">
        <span
          ><span class="small-caps">Coming in</span>
          <b :class="sums.owedToMe ? 't-owed' : 't-settled'">{{ money(sums.owedToMe) }}</b></span
        >
        <span
          ><span class="small-caps">Going out</span>
          <b :class="sums.iOwe ? 't-owe' : 't-settled'">{{ money(sums.iOwe) }}</b></span
        >
      </p>
    </template>
    <template #actions>
      <button class="b b-quiet" type="button" @click="sheet.open('scan')">
        <AppIcon name="invite" :size="18" /> Add a friend
      </button>
    </template>

    <template v-if="ledger">
      <AppEmpty
        v-if="!people.length"
        :art="[
          { icon: 'person', color: personColor('Aman') },
          { icon: 'scan', color: '#FFD3DE' },
          { icon: 'person', color: personColor('Zoya') },
        ]"
        title="No one to split with yet"
        body="Scan a friend’s code, or have them scan yours. Your balance with each person shows here."
        :primary="{ label: 'Scan or enter a code', icon: 'scan', run: () => sheet.open('scan') }"
        :secondary="{ label: 'Show my code', icon: 'qr', run: () => sheet.open('code') }" />
      <AppSplit
        v-else
        label="People"
        :open-id="route.params.id as string | undefined"
        back="/app/people">
        <template #list>
          <p class="small-caps list-label">Everyone · {{ shown.length }}</p>
          <AppSearch
            v-if="people.length > 1"
            v-model="query"
            class="list-search"
            placeholder="Search people" />
          <p v-if="!shown.length" class="meta none">
            No one called “{{ query.trim() }}”. Add them with their code.
          </p>
          <NuxtLink
            v-for="(p, i) in shown"
            :key="p.user.id"
            :to="`/app/people/${p.user.id}`"
            class="line rise"
            :style="{ animationDelay: `${Math.min(i, 10) * 30}ms` }"
            :aria-current="open?.user.id === p.user.id && wide ? 'true' : undefined">
            <AppAvatar :name="p.user.name" :image="p.user.image" :size="36" />
            <span class="words">
              <span class="title">{{ p.user.name }}</span>
              <span class="meta">{{ groupsOf(p) }}</span>
            </span>
            <span class="end">
              <b :class="p.balanceMinor ? 't-text' : 't-settled'">{{
                money(Math.abs(p.balanceMinor))
              }}</b>
              <span class="meta" :class="`t-${balanceWords(p.balanceMinor).tone}`">{{
                balanceWords(p.balanceMinor).phrase
              }}</span>
            </span>
          </NuxtLink>
        </template>

        <template #detail>
          <div v-if="route.params.id && !found" class="missing">
            <AppEmpty
              :art="[
                { icon: 'person', color: '#5B4B52' },
                { icon: 'person', color: '#9A8990' },
                { icon: 'person', color: '#5B4B52' },
              ]"
              title="Not connected"
              body="You’re not connected with this person anymore. Scan their code to connect again."
              :primary="{
                label: 'Scan their code',
                icon: 'scan',
                run: () => sheet.open('scan'),
              }" />
          </div>
          <article v-else-if="open" :key="open.user.id" class="person rise">
            <header class="who">
              <AppAvatar :name="open.user.name" :image="open.user.image" :size="56" />
              <div>
                <h2>{{ open.user.name }}</h2>
                <p class="meta">{{ headline }}</p>
              </div>
            </header>
            <div class="balance">
              <AppMoney
                :minor="Math.abs(open.balanceMinor)"
                size="large"
                :tone="open.balanceMinor ? balanceWords(open.balanceMinor).tone : 'settled'"
                symbol
                animate />
              <div class="acts">
                <button
                  v-if="open.balanceMinor"
                  class="b b-primary"
                  type="button"
                  @click="sheet.open('settle', { friend: open.user.id })">
                  <AppIcon name="settle" :size="18" /> Settle up
                </button>
                <button
                  class="b"
                  :class="open.balanceMinor ? 'b-quiet' : 'b-primary'"
                  type="button"
                  @click="sheet.open('add', { friend: open.user.id })">
                  <AppIcon name="plus" :size="18" /> Add expense
                </button>
              </div>
            </div>
            <div class="rule" />

            <template v-if="sources.length">
              <p class="small-caps section">Where it comes from</p>
              <component
                :is="s.group ? NuxtLink : 'div'"
                v-for="s in sources"
                :key="s.key"
                :to="s.group ? `/app/groups/${s.group.id}` : undefined"
                class="line source">
                <span class="words"
                  ><span class="title">{{
                    s.group ? s.group.name : 'Just the two of you'
                  }}</span></span
                >
                <span class="end">
                  <b>{{ money(Math.abs(s.value)) }}</b>
                  <span class="meta" :class="`t-${balanceWords(s.value).tone}`">{{
                    balanceWords(s.value).phrase
                  }}</span>
                </span>
              </component>
            </template>

            <template v-if="payments.length">
              <p class="small-caps section">Money given · {{ payments.length }}</p>
              <div v-for="pay in payments" :key="pay.id" class="line source">
                <span class="words">
                  <span class="title">{{ paymentWords(pay, ledger).title }}</span>
                  <span class="meta">{{
                    [pay.note, formatDay(pay.createdAt)].filter(Boolean).join(' · ')
                  }}</span>
                </span>
                <span class="end">
                  <b>{{ money(pay.amountMinor) }}</b>
                  <span class="meta" :class="`t-${paymentWords(pay, ledger).tone}`">{{
                    paymentWords(pay, ledger).note
                  }}</span>
                </span>
              </div>
            </template>

            <p class="small-caps section">Together · {{ together.length }}</p>
            <AppExpenses v-if="together.length" :expenses="together" :ledger="ledger" flat />
            <AppEmpty
              v-else
              :art="[
                { icon: 'food', color: CATEGORY_META.food.color },
                { icon: 'person', color: personColor(open.user.name) },
                { icon: 'fun', color: CATEGORY_META.fun.color },
              ]"
              :title="`Nothing with ${first} yet`"
              body="Expenses you share with them show up here."
              :primary="{
                label: `Split a bill with ${first}`,
                icon: 'plus',
                run: () => sheet.open('add', { friend: open!.user.id }),
              }" />

            <AppEndConnection
              :key="`end-${open.user.id}`"
              :label="`Remove ${first}`"
              icon="person"
              :title="`Remove ${first}?`"
              :body="removeBody"
              confirm-label="Remove friend"
              :blocked="removeBlocked"
              :run="removeFriend" />
          </article>
        </template>
      </AppSplit>
    </template>
  </AppPage>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components';

/** People: one balance per person across every group, and the open person beside the list. */
definePageMeta({ layout: 'ledger', middleware: 'session' });
const route = useRoute();
const sheet = useSheet();
const { money } = useCurrency();
const store = useLedger();
const ledger = computed(() => store.data.value);
const wide = useWide();

const people = computed(() => (ledger.value ? peopleBalances(ledger.value) : []));
const sums = computed(() => totals(people.value));
const found = computed(() => people.value.find((p) => p.user.id === route.params.id) ?? null);
// a desktop shows the first person when none is chosen; a phone shows the list
const open = computed(
  () => found.value ?? (route.params.id || !wide.value ? null : (people.value[0] ?? null)),
);
const first = computed(() => open.value?.user.name.split(' ')[0] ?? '');
const headline = computed(() => {
  const b = open.value?.balanceMinor ?? 0;
  return b > 0 ? `${first.value} owes you` : b < 0 ? `You owe ${first.value}` : 'Settled up';
});
const sources = computed(() =>
  open.value && ledger.value
    ? [...open.value.byGroup.entries()]
        .filter(([, v]) => v !== 0)
        .map(([gid, value]) => ({
          key: gid ?? 'direct',
          value,
          group: ledger.value!.groups.find((g) => g.id === gid),
        }))
    : [],
);
const together = computed(() =>
  open.value && ledger.value ? sharedExpenses(ledger.value, open.value.user.id) : [],
);
// Money given between you two (paid back, lent), newest first.
const payments = computed(() => {
  const l = ledger.value;
  const them = open.value?.user.id;
  if (!l || !them) return [];
  return l.settlements
    .filter(
      (s) => (s.fromId === them && s.toId === l.me.id) || (s.fromId === l.me.id && s.toId === them),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});
const query = ref('');
const shown = computed(() => people.value.filter((p) => matchesQuery(p.user.name, query.value)));
const toast = useToast();
const isDirect = computed(
  () => !!open.value && (ledger.value?.directFriendIds ?? []).includes(open.value.user.id),
);
const sharedGroups = computed(() =>
  open.value && ledger.value
    ? ledger.value.groups.filter((g) => g.memberIds.includes(open.value!.user.id))
    : [],
);
const removeBody = computed(
  () =>
    `You won’t be able to split with ${first.value} outside groups. Past expenses stay in your history.` +
    (sharedGroups.value.length
      ? ` You’ll still share ${sharedGroups.value.map((g) => g.name).join(', ')}.`
      : ''),
);
// What stands in the way of removing them, if anything: money still open, or no direct
// friendship at all (you're connected through a group, which only leaving can end).
const removeBlocked = computed(() => {
  const p = open.value;
  if (!p) return null;
  if (!isDirect.value) {
    const names = sharedGroups.value.map((g) => g.name).join(', ');
    const only = sharedGroups.value.length === 1 ? sharedGroups.value[0] : null;
    return {
      title: `${first.value} is in your groups`,
      body: `You’re connected through ${names}, not as friends, so there’s nothing to remove. To stop splitting with ${first.value}, leave ${only ? 'that group' : 'those groups'}.`,
      action: only ? `Open ${only.name}` : 'See your groups',
      run: () => navigateTo(only ? `/app/groups/${only.id}` : '/app/groups'),
    };
  }
  if (p.balanceMinor)
    return {
      title: `Settle up with ${first.value} first`,
      body: `You can remove ${first.value} once you’re settled up.`,
      action: 'Settle up',
      run: () => sheet.open('settle', { friend: p.user.id }),
    };
  return null;
});
async function removeFriend() {
  const person = open.value;
  if (!person) return;
  await store.mutate(() => api.removeFriend(person.user.id), { wait: true });
  toast.show(`Removed ${person.user.name}`);
  if (!sharedGroups.value.length) await navigateTo('/app/people', { replace: true });
}
const groupsOf = (p: PersonBalance) => {
  const n = [...p.byGroup.keys()].filter((k) => k !== null).length;
  return n ? `${n} shared ${n === 1 ? 'group' : 'groups'}` : 'No shared groups';
};
useHead({ title: () => found.value?.user.name ?? 'People' });
</script>

<style scoped>
.list-search {
  margin: 0 0 8px;
}
.none {
  padding: 12px 4px;
}
.sub {
  display: flex;
  gap: 28px;
  margin: 8px 0 0;
}
.sub > span {
  white-space: nowrap;
}
.sub b {
  margin-left: 6px;
  letter-spacing: -0.02em;
}
.list-label {
  margin: 0 0 8px;
  padding: 0 14px;
}
.end b {
  font-size: 17px;
  letter-spacing: -0.02em;
}
.who {
  display: flex;
  align-items: center;
  gap: 16px;
}
h2 {
  margin: 0;
  font-weight: 800;
  font-size: 28px;
  letter-spacing: -0.035em;
}
.who .meta {
  margin: 2px 0 0;
}
.balance {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 26px 0 18px;
}
.acts {
  display: flex;
  gap: 8px;
}
.section {
  margin: 32px 0 8px;
}
.source {
  min-height: 56px;
}
</style>
