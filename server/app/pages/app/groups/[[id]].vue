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
        body="A group keeps the shared bills for a trip, a flat or Friday dinners in one place."
        :primary="{ label: 'Start a group', icon: 'plus', run: () => sheet.open('group') }"
        :secondary="{ label: 'Join with a code', icon: 'scan', run: () => sheet.open('scan') }" />
      <AppSplit
        v-else
        label="Groups"
        :open-id="route.params.id as string | undefined"
        back="/app/groups">
        <template #list>
          <p class="small-caps list-label">Your groups · {{ shown.length }}</p>
          <AppSearch
            v-if="ledger.groups.length > 1"
            v-model="query"
            class="list-search"
            placeholder="Search groups or people" />
          <p v-if="!shown.length" class="meta none">No group matches “{{ query.trim() }}”.</p>
          <NuxtLink
            v-for="(g, i) in shown"
            :key="g.id"
            :to="`/app/groups/${g.id}`"
            class="line rise"
            :style="{ animationDelay: `${Math.min(i, 10) * 30}ms` }"
            :aria-current="open?.id === g.id && wide ? 'true' : undefined">
            <span class="words">
              <span class="title">{{ g.name }}</span>
              <span class="item-meta">
                <AppStack
                  :names="g.memberIds.map((m) => nameOf(ledger!, m))"
                  :images="g.memberIds.map((m) => ledger!.users[m]?.image)"
                  :size="20" />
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
              {{ peopleCount(open.memberIds.length) }} · {{ money(summary.spentMinor) }} spent
              together
            </p>
            <div class="balance">
              <div>
                <p class="small-caps">
                  {{
                    summary.myNet === 0
                      ? 'You’re settled up'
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

            <template v-if="requests.length">
              <p class="small-caps section">Waiting to join · {{ requests.length }}</p>
              <div class="requests">
                <div v-for="r in requests" :key="r.user.id" class="line request">
                  <AppAvatar :name="r.user.name" :image="r.user.image" :size="30" />
                  <span class="words">
                    <span class="title">{{ r.user.name }}</span>
                    <span class="meta">wants to join</span>
                  </span>
                  <template v-if="declining === r.user.id">
                    <span class="meta ask">Decline? They won’t be told.</span>
                    <button class="b b-quiet b-small" type="button" @click="declining = null">
                      Cancel
                    </button>
                    <button
                      class="b b-danger b-small"
                      type="button"
                      :disabled="deciding === r.user.id"
                      @click="decline(r.user.id)">
                      Decline
                    </button>
                  </template>
                  <template v-else>
                    <button
                      class="b b-ghost b-small"
                      type="button"
                      :disabled="deciding === r.user.id"
                      @click="declining = r.user.id">
                      Decline
                    </button>
                    <button
                      class="b b-primary b-small"
                      type="button"
                      :disabled="deciding === r.user.id"
                      @click="letIn(r.user.id, r.user.name)">
                      {{ deciding === r.user.id ? 'Letting in…' : 'Let in' }}
                    </button>
                  </template>
                </div>
              </div>
              <p v-if="requestProblem" class="meta t-danger" role="alert">{{ requestProblem }}</p>
            </template>

            <p class="small-caps section">Who’s where</p>
            <div class="members">
              <component
                :is="id === ledger.me.id ? 'div' : NuxtLink"
                v-for="id in members"
                :key="id"
                :to="id === ledger.me.id ? undefined : `/app/people/${id}`"
                class="line member">
                <AppAvatar :name="nameOf(ledger, id)" :image="ledger.users[id]?.image" :size="30" />
                <span class="words">
                  <span class="title">{{ nameOf(ledger, id) }}</span>
                  <span class="meta" :class="`t-${groupWords(net(id)).tone}`">{{
                    net(id) > 0 ? 'gets back' : net(id) < 0 ? 'owes' : 'settled up'
                  }}</span>
                </span>
                <b :class="net(id) ? 't-text' : 't-settled'">{{ money(Math.abs(net(id))) }}</b>
              </component>
            </div>
            <button
              v-if="canAdd"
              class="b b-quiet add-people"
              type="button"
              @click="sheet.open('members', { group: open.id })">
              <AppIcon name="plus" :size="18" /> Add people you know
            </button>

            <div v-if="canChangeAsk" class="setting">
              <span class="words">
                <span class="title">Ask before people join</span>
                <span class="meta">New people send a request and someone here lets them in.</span>
              </span>
              <AppSegmented
                :model-value="open.askBeforeJoin ? 'on' : 'off'"
                label="Ask before people join"
                :options="[
                  { value: 'off', label: 'Off' },
                  { value: 'on', label: 'On' },
                ]"
                @update:model-value="(v: string) => changeAsk(v === 'on')" />
            </div>
            <div v-else-if="open.askBeforeJoin" class="setting">
              <span class="words">
                <span class="title">New people ask before they join</span>
                <span class="meta">They send a request and someone here lets them in.</span>
              </span>
            </div>
            <p v-if="askProblem" class="meta t-danger" role="alert">{{ askProblem }}</p>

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
              body="Add a bill and it splits between everyone in the group."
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

            <AppEndConnection
              :key="`end-${open.id}`"
              :label="lastOne ? 'Delete group' : 'Leave group'"
              :icon="lastOne ? 'trash' : 'signOut'"
              :title="lastOne ? `Delete ${open.name}?` : `Leave ${open.name}?`"
              :body="
                lastOne
                  ? 'You’re the last member, so leaving deletes the group and all its expenses. This can’t be undone.'
                  : 'You’ll stop seeing its expenses and won’t be added to new ones. Expenses you’re already in stay visible to the others.'
              "
              :confirm-label="lastOne ? 'Delete group' : 'Leave group'"
              :blocked="
                openWith.length
                  ? {
                      title: 'Settle up before you leave',
                      body: `Settle up with ${openWith.map((m) => nameOf(ledger!, m)).join(', ')}, then you can leave ${open.name}.`,
                      action: 'Settle up',
                      run: () => sheet.open('settle', { friend: openWith[0]! }),
                    }
                  : null
              "
              :run="leave" />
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
const query = ref('');
const shown = computed(() =>
  (ledger.value?.groups ?? []).filter((g) =>
    matchesQuery(
      [g.name, ...g.memberIds.map((m) => nameOf(ledger.value!, m))].join(' '),
      query.value,
    ),
  ),
);
const lastOne = computed(() => (open.value?.memberIds.length ?? 0) <= 1);
// People you're connected to who aren't in the group yet: add them without a code.
const canAdd = computed(() => {
  const l = ledger.value;
  const g = open.value;
  if (!l || !g) return false;
  const connected = new Set(l.friendIds);
  for (const other of l.groups)
    for (const id of other.memberIds) if (id !== l.me.id) connected.add(id);
  return [...connected].some((id) => !g.memberIds.includes(id));
});
// Balances are person-wise: you can leave once you're square with everyone in the group.
const openWith = computed(() =>
  open.value && ledger.value
    ? open.value.memberIds.filter(
        (m) =>
          m !== ledger.value!.me.id &&
          pairBalance(ledger.value!.me.id, m, ledger.value!.expenses, ledger.value!.settlements)
            .totalMinor !== 0,
      )
    : [],
);
const toast = useToast();

// People waiting to join the open group: any member lets them in or declines.
const requests = computed(() =>
  open.value && ledger.value
    ? ledger.value.joinRequests.filter((r) => r.groupId === open.value!.id)
    : [],
);
const deciding = ref<string | null>(null);
const declining = ref<string | null>(null);
const requestProblem = ref<string | null>(null);
async function letIn(userId: string, name: string) {
  const g = open.value;
  if (!g) return;
  deciding.value = userId;
  requestProblem.value = null;
  try {
    await store.mutate(() => api.acceptJoinRequest({ groupId: g.id, userId }), { wait: true });
    toast.show(`${name.split(' ')[0] || name} is in`);
  } catch (e) {
    requestProblem.value = e instanceof Error ? e.message : 'Something went wrong. Try again.';
  } finally {
    deciding.value = null;
  }
}
async function decline(userId: string) {
  const g = open.value;
  if (!g) return;
  deciding.value = userId;
  requestProblem.value = null;
  try {
    await store.mutate(() => api.declineJoinRequest({ groupId: g.id, userId }), { wait: true });
    toast.show('Request declined');
    declining.value = null;
  } catch (e) {
    requestProblem.value = e instanceof Error ? e.message : 'Something went wrong. Try again.';
  } finally {
    deciding.value = null;
  }
}

// The ask-first switch: the group's maker changes it, or anyone once they've gone.
const canChangeAsk = computed(() =>
  open.value && ledger.value ? canChangeJoinSetting(open.value, ledger.value.me.id) : false,
);
const askProblem = ref<string | null>(null);
async function changeAsk(on: boolean) {
  const g = open.value;
  if (!g || on === g.askBeforeJoin) return;
  askProblem.value = null;
  try {
    await store.mutate(() => api.setAskBeforeJoin({ groupId: g.id, askBeforeJoin: on }), {
      wait: true,
    });
    toast.show(on ? 'New people ask first' : 'Anyone with the code joins straight away');
  } catch (e) {
    askProblem.value = e instanceof Error ? e.message : 'Something went wrong. Try again.';
  }
}

async function leave() {
  const g = open.value;
  if (!g) return;
  const r = await store.mutate(() => api.leaveGroup(g.id), { wait: true });
  toast.show(r.deleted ? `Deleted ${r.name}` : `Left ${r.name}`);
  await navigateTo('/app/groups', { replace: true });
}
useHead({ title: () => found.value?.name ?? 'Groups' });
</script>

<style scoped>
.list-search {
  margin: 0 0 8px;
}
.none {
  padding: 12px 4px;
}
.add-people {
  margin-top: 12px;
}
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
.requests {
  display: grid;
  gap: 8px;
}
.request {
  flex-wrap: wrap;
  border: 1.5px solid var(--hairline);
  border-radius: 16px;
  min-height: 60px;
}
.request .ask {
  margin-left: auto;
}
.b-small {
  height: 44px;
  padding: 0 16px;
}
.setting {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  padding: 14px;
  border: 1.5px solid var(--hairline);
  border-radius: 16px;
}
.setting .words {
  flex: 1;
  display: grid;
  gap: 2px;
}
.setting .title {
  font-weight: 700;
}
.member {
  border: 1.5px solid var(--hairline);
  border-radius: 16px;
  min-height: 60px;
}
</style>
