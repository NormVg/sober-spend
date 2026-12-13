<template>
  <AppPage title="Groups">
    <template #actions>
      <button class="b b-quiet hide-sm" type="button" @click="sheet.open('scan')">
        <AppIcon name="scan" :size="18" /> Join with a code
      </button>
      <button class="b b-primary" type="button" @click="sheet.open('group')">
        <AppIcon name="plus" :size="18" /> New group
      </button>
    </template>

    <template v-if="ledger">
      <AppEmpty
        v-if="!ledger.groups.length"
        :art="[
          { icon: 'travel', color: CATEGORY_META.travel.color },
          { icon: 'group', color: '#FFD3DE' },
          { icon: 'stay', color: CATEGORY_META.stay.color },
        ]"
        title="No groups yet"
        body="Make one for a trip, a flat or Friday dinners. Everyone in it splits from the same tab."
        :primary="{ label: 'Start a group', icon: 'plus', run: () => sheet.open('group') }"
        :secondary="{ label: 'Join with a code', icon: 'scan', run: () => sheet.open('scan') }" />
      <AppSplit
        v-else
        label="Groups"
        :open-id="route.params.id as string | undefined"
        back="/app/groups">
        <template #list>
          <p class="small-caps list-label">Your groups · {{ ledger.groups.length }}</p>
          <NuxtLink
            v-for="(g, i) in ledger.groups"
            :key="g.id"
            :to="`/app/groups/${g.id}`"
            class="line rise"
            :style="{ animationDelay: `${Math.min(i, 10) * 30}ms` }"
            :aria-current="open?.id === g.id && wide ? 'true' : undefined">
            <span class="words">
              <span class="title">{{ g.name }}</span>
              <span class="item-meta">
                <AppStack :names="g.memberIds.map((m) => nameOf(ledger!, m))" :size="20" />
                <span class="meta">{{ money(groupSummary(ledger, g).spentMinor) }} spent</span>
              </span>
            </span>
            <span class="end">
              <b :class="groupSummary(ledger, g).myNet ? 't-text' : 't-settled'">{{
                money(Math.abs(groupSummary(ledger, g).myNet))
              }}</b>
              <span class="meta" :class="`t-${groupWords(groupSummary(ledger, g).myNet).tone}`">{{
                groupWords(groupSummary(ledger, g).myNet).phrase
              }}</span>
            </span>
          </NuxtLink>
        </template>

        <template #detail>
          <AppEmpty
            v-if="route.params.id && !found"
            :art="[
              { icon: 'group', color: '#5B4B52' },
              { icon: 'group', color: '#9A8990' },
              { icon: 'group', color: '#5B4B52' },
            ]"
            title="Group not found"
            body="You may have left it, or it was removed. Scan its code to join again."
            :primary="{
              label: 'Scan a group code',
              icon: 'scan',
              run: () => sheet.open('scan'),
            }" />
          <article v-else-if="open && summary" :key="open.id" class="group rise">
            <h2>{{ open.name }}</h2>
            <p class="meta">
              {{ open.memberIds.length }} people · {{ money(summary.spentMinor) }} spent together
            </p>
            <div class="balance">
              <div>
                <p class="small-caps">
                  {{
                    summary.myNet === 0
                      ? 'You’re all square'
                      : summary.myNet > 0
                        ? 'You get back'
                        : 'You owe the group'
                  }}
                </p>
                <AppMoney
                  :minor="Math.abs(summary.myNet)"
                  size="large"
                  :tone="summary.myNet ? groupWords(summary.myNet).tone : 'settled'"
                  symbol
                  animate />
              </div>
              <div class="acts">
                <button
                  class="b b-quiet"
                  type="button"
                  @click="sheet.open('code', { group: open.id })">
                  <AppIcon name="invite" :size="18" /> Invite
                </button>
                <button
                  class="b b-primary"
                  type="button"
                  @click="sheet.open('add', { group: open.id })">
                  <AppIcon name="plus" :size="18" /> Add expense
                </button>
              </div>
            </div>
            <div class="rule" />

            <p class="small-caps section">Who’s where</p>
            <div class="members">
              <component
                :is="id === ledger.me.id ? 'div' : NuxtLink"
                v-for="id in members"
                :key="id"
                :to="id === ledger.me.id ? undefined : `/app/people/${id}`"
                class="line member">
                <AppAvatar :name="nameOf(ledger, id)" :size="30" />
                <span class="words">
                  <span class="title">{{ nameOf(ledger, id) }}</span>
                  <span class="meta" :class="`t-${groupWords(net(id)).tone}`">{{
                    net(id) > 0 ? 'gets back' : net(id) < 0 ? 'owes' : 'all square'
                  }}</span>
                </span>
                <b :class="net(id) ? 't-text' : 't-settled'">{{ money(Math.abs(net(id))) }}</b>
              </component>
            </div>

            <p class="small-caps section">Expenses · {{ summary.expenses.length }}</p>
            <AppExpenses
              v-if="summary.expenses.length"
              :expenses="summary.expenses"
              :ledger="ledger"
              flat />
            <AppEmpty
              v-else
              :art="[
                { icon: 'stay', color: CATEGORY_META.stay.color },
                { icon: 'group', color: personColor(open.name) },
                { icon: 'food', color: CATEGORY_META.food.color },
              ]"
              title="No expenses in this group yet"
              body="Add the first one and it’s split between everyone in the group automatically."
              :primary="{
                label: 'Add the first expense',
                icon: 'plus',
                run: () => sheet.open('add', { group: open!.id }),
              }"
              :secondary="{
                label: 'Invite people',
                icon: 'invite',
                run: () => sheet.open('code', { group: open!.id }),
              }" />
          </article>
        </template>
      </AppSplit>
    </template>
  </AppPage>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components';

/** Groups: your place in each, and the open group beside the list. */
definePageMeta({ layout: 'ledger', middleware: 'session' });
const route = useRoute();
const sheet = useSheet();
const { money } = useCurrency();
const store = useLedger();
const ledger = computed(() => store.data.value);
const wide = useWide();

const found = computed(() => ledger.value?.groups.find((g) => g.id === route.params.id) ?? null);
const open = computed(
  () => found.value ?? (route.params.id || !wide.value ? null : (ledger.value?.groups[0] ?? null)),
);
const summary = computed(() =>
  open.value && ledger.value ? groupSummary(ledger.value, open.value) : null,
);
const net = (id: string) => summary.value?.nets.get(id) ?? 0;
const members = computed(() =>
  open.value ? [...open.value.memberIds].sort((a, b) => net(b) - net(a)) : [],
);
useHead({ title: () => found.value?.name ?? 'Groups' });
</script>

<style scoped>
.list-label {
  margin: 0 0 8px;
  padding: 0 14px;
}
.item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
.end b,
.member b {
  font-size: 17px;
  letter-spacing: -0.02em;
}
h2 {
  margin: 0;
  font-weight: 800;
  font-size: 28px;
  letter-spacing: -0.035em;
}
.group > .meta {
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
.balance .small-caps {
  margin: 0 0 6px;
}
.acts {
  display: flex;
  gap: 8px;
}
.section {
  margin: 32px 0 8px;
}
.members {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 8px;
}
.member {
  border: 1.5px solid var(--hairline);
  border-radius: 16px;
  min-height: 60px;
}
</style>
