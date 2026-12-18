<template>
  <AppSkeleton v-if="!ledger" :rows="3" />
  <SheetMoney
    v-else-if="kind !== 'spent'"
    v-model:amount="amount"
    :kind="kind"
    :friend-id="friendParam">
    <template #top>
      <AppSegmented v-model="kind" label="What happened" :options="KINDS" />
    </template>
  </SheetMoney>
  <SheetBody v-else @submit="save">
    <AppSegmented v-model="kind" label="What happened" :options="KINDS" />
    <AppAmount v-model="amount" autofocus />
    <label class="field">
      <span class="small-caps">What for</span>
      <input
        v-model="description"
        class="input"
        maxlength="60"
        :placeholder="`Optional · ${expenseName('', category)} if left empty`" />
    </label>

    <div class="field">
      <span class="small-caps">Split</span>
      <div class="chips">
        <button
          type="button"
          class="chip"
          :aria-pressed="scope.kind === 'personal'"
          @click="choose({ kind: 'personal' })">
          Just me
        </button>
        <button
          v-if="ledger.friendIds.length"
          type="button"
          class="chip"
          :aria-pressed="scope.kind === 'friends'"
          @click="choose({ kind: 'friends' })">
          Friends
        </button>
        <AppSearch
          v-if="ledger.groups.length > 2"
          v-model="groupQuery"
          class="group-search"
          placeholder="Search groups or people" />
        <button
          v-for="g in shownGroups"
          :key="g.id"
          type="button"
          class="chip"
          :aria-pressed="scope.kind === 'group' && scope.id === g.id"
          @click="choose({ kind: 'group', id: g.id })">
          <AppIcon name="group" :size="16" />{{ g.name }}
        </button>
      </div>
    </div>

    <template v-if="scope.kind !== 'personal'">
      <div class="field">
        <div class="between">
          <span class="small-caps">Between</span>
          <AppSegmented
            v-if="participants.length >= 2"
            v-model="mode"
            label="How to split"
            :options="[
              { value: 'equal', label: 'Equally' },
              { value: 'exact', label: 'Exact' },
            ]" />
        </div>
        <AppSearch v-if="candidates.length > 3" v-model="peopleQuery" placeholder="Search people" />
        <ul class="people">
          <li v-for="id in shownCandidates" :key="id" class="person">
            <button
              type="button"
              class="tick-row"
              role="checkbox"
              :aria-checked="participants.includes(id)"
              @click="toggle(id)">
              <span class="tick" :class="{ on: participants.includes(id) }"
                ><AppIcon v-if="participants.includes(id)" name="check" :size="14"
              /></span>
              <AppAvatar :name="nameOf(ledger, id)" :image="ledger.users[id]?.image" :size="28" />
              <span class="who">{{ nameOf(ledger, id) }}</span>
            </button>
            <input
              v-if="exactMode && participants.includes(id)"
              v-model="exact[id]"
              class="input share-input"
              inputmode="decimal"
              :placeholder="
                shareOfId(id) !== undefined ? formatDigits(shareOfId(id)!, code) : 'auto'
              "
              :aria-label="`${nameOf(ledger, id)}’s share`" />
            <span
              v-else-if="participants.includes(id) && shareOfId(id) !== undefined"
              class="share"
              >{{ money(shareOfId(id)!) }}</span
            >
          </li>
        </ul>
        <p class="meta" :class="status.tone && `t-${status.tone}`">{{ status.text }}</p>
      </div>

      <div class="field">
        <span class="small-caps">Paid by</span>
        <div class="chips">
          <button
            v-for="id in scope.kind === 'group' ? candidates : participants"
            :key="id"
            type="button"
            class="chip"
            :aria-pressed="paidBy === id"
            @click="paidBy = id">
            {{ nameOf(ledger, id) }}
          </button>
        </div>
      </div>
    </template>

    <div class="field">
      <span class="small-caps">Kind</span>
      <div class="chips">
        <button
          v-for="c in CATEGORIES"
          :key="c"
          type="button"
          class="chip"
          :aria-pressed="category === c"
          @click="category = c">
          <AppIcon
            :name="CATEGORY_META[c].icon"
            :size="16"
            :style="category === c ? undefined : { color: CATEGORY_META[c].color }" />{{
            CATEGORY_META[c].label
          }}
        </button>
      </div>
    </div>

    <div v-if="scope.kind !== 'friends'" class="field">
      <span class="small-caps">Repeats</span>
      <AppSegmented
        v-model="repeats"
        label="Repeats"
        :options="[
          { value: 'no', label: 'No' },
          { value: 'month', label: 'Monthly' },
          { value: 'year', label: 'Yearly' },
        ]" />
      <p v-if="repeats !== 'no'" class="meta t-faint">
        Added for you each {{ repeats }} from
        {{ shortDay(firstRenewal(dayOf(new Date()), repeats)) }}. Change it in Subscriptions.
      </p>
    </div>

    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!canSave || busy">
        {{ busy ? 'Adding…' : 'Add expense' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
type Scope = { kind: 'personal' } | { kind: 'friends' } | { kind: 'group'; id: string };

/** Spent is an expense; Gave and Got are money between you and one person, never spending. */
const KINDS = [
  { value: 'spent' as const, label: 'Spent' },
  { value: 'gave' as const, label: 'Gave' },
  { value: 'got' as const, label: 'Got' },
];
const kind = ref<'spent' | 'gave' | 'got'>('spent');
const repeats = ref<'no' | Every>('no');

const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const { code, money } = useCurrency();

const groupParam = sheet.param('group');
const friendParam = sheet.param('friend');
const LAST = 'expense:last-group:v1';

const amount = ref('');
const description = ref('');
const category = ref<Category>('food');
const scope = ref<Scope>({ kind: 'personal' });
const participants = ref<UserId[]>([]);
const groupQuery = ref('');
const peopleQuery = ref('');
const shownGroups = computed(() =>
  (ledger.value?.groups ?? []).filter(
    (g) =>
      (scope.value.kind === 'group' && scope.value.id === g.id) ||
      matchesQuery(
        [g.name, ...g.memberIds.map((m) => nameOf(ledger.value!, m))].join(' '),
        groupQuery.value,
      ),
  ),
);
const paidBy = ref<UserId>('');
const mode = ref<'equal' | 'exact'>('equal');
const exact = ref<Record<UserId, string>>({});
const busy = ref(false);
const problem = ref<string | null>(null);

const candidatesFor = (s: Scope, l: Ledger): UserId[] =>
  s.kind === 'group'
    ? (l.groups.find((g) => g.id === s.id)?.memberIds ?? [l.me.id])
    : s.kind === 'friends'
      ? [l.me.id, ...l.friendIds]
      : [l.me.id];

function choose(next: Scope, friendId?: string) {
  const l = ledger.value;
  if (!l) return;
  scope.value = next;
  participants.value =
    next.kind === 'group'
      ? candidatesFor(next, l)
      : next.kind === 'friends' && friendId
        ? [l.me.id, friendId]
        : [l.me.id];
  paidBy.value = l.me.id;
  exact.value = {};
}
// Start from where the sheet was opened: a group, a friend, or just me.
watch(
  ledger,
  (l, before) => {
    if (!l || before) return;
    if (groupParam && l.groups.some((g) => g.id === groupParam))
      choose({ kind: 'group', id: groupParam });
    else if (friendParam && l.friendIds.includes(friendParam))
      choose({ kind: 'friends' }, friendParam);
    else choose({ kind: 'personal' });
  },
  { immediate: true },
);
// You and anyone already ticked stay in view while you search.
const shownCandidates = computed(() =>
  candidates.value.filter(
    (id) =>
      id === ledger.value?.me.id ||
      participants.value.includes(id) ||
      matchesQuery(nameOf(ledger.value!, id), peopleQuery.value),
  ),
);

const candidates = computed(() => (ledger.value ? candidatesFor(scope.value, ledger.value) : []));
function toggle(id: UserId) {
  participants.value = participants.value.includes(id)
    ? participants.value.filter((p) => p !== id)
    : [...participants.value, id];
  if (!participants.value.includes(paidBy.value) && scope.value.kind !== 'group')
    paidBy.value = ledger.value!.me.id;
}

const amountMinor = computed(() => evaluateAmount(amount.value));
const exactMode = computed(
  () => scope.value.kind !== 'personal' && participants.value.length >= 2 && mode.value === 'exact',
);
/** "" means work it out; "0" is a real zero. */
const parseShare = (t: string) =>
  !t?.trim() ? undefined : /^0*\.?0*$/.test(t.trim()) ? 0 : (parseMinor(t) ?? undefined);
const fixed = computed(() => {
  const f: Partial<Record<UserId, number>> = {};
  if (exactMode.value)
    for (const id of participants.value) {
      const v = parseShare(exact.value[id] ?? '');
      if (v !== undefined) f[id] = v;
    }
  return f;
});
const split = computed(() =>
  amountMinor.value ? splitWithFixed(amountMinor.value, participants.value, fixed.value) : null,
);
const shareOfId = (id: UserId) =>
  split.value?.ok ? split.value.splits.find((s) => s.userId === id)?.shareMinor : undefined;

const status = computed((): { text: string; tone?: Tone | 'danger' } => {
  const s = split.value;
  const n = participants.value.length;
  if (n === 0) return { text: 'Pick at least one person.', tone: 'danger' };
  if (!amountMinor.value) return { text: 'Enter the total and the shares fill in.' };
  if (!s) return { text: '' };
  if (!s.ok)
    return {
      text:
        s.reason === 'over'
          ? `${money(s.differenceMinor)} more than the total`
          : `${money(s.differenceMinor)} still to assign`,
      tone: 'danger',
    };
  if (!exactMode.value)
    return {
      text:
        n === 1 ? 'Only you so far. Tick the people who share it.' : `Split equally between ${n}`,
    };
  const auto = participants.value.filter((id) => fixed.value[id] === undefined);
  if (!auto.length) return { text: 'Adds up exactly.', tone: 'owed' };
  return {
    text: `${money(s.remainderMinor)} left, shared by ${auto.map((id) => nameOf(ledger.value!, id)).join(', ')}`,
  };
});

const canSave = computed(
  () => !!amountMinor.value && participants.value.length > 0 && !!split.value?.ok,
);

async function save() {
  if (!canSave.value || busy.value || !amountMinor.value) return;
  busy.value = true;
  problem.value = null;
  const minor = amountMinor.value;
  try {
    await store.mutate(() =>
      api.addExpense({
        description: description.value.trim(),
        amountMinor: minor,
        category: category.value,
        paidBy: paidBy.value,
        participantIds: participants.value,
        groupId: scope.value.kind === 'group' ? scope.value.id : null,
        fixedShares: exactMode.value ? fixed.value : undefined,
      }),
    );
    if (scope.value.kind === 'group') localStorage.setItem(LAST, scope.value.id);
    // Repeats: this expense is today's; the subscription takes it from the next one.
    if (repeats.value !== 'no' && scope.value.kind !== 'friends') {
      const today = dayOf(new Date());
      // The expense is saved either way; a refusal here is said, not a reason to save it twice.
      await store
        .mutate(() =>
          api.addSubscription({
            name: expenseName(description.value, category.value).slice(0, 60),
            amountMinor: minor,
            category: category.value,
            every: repeats.value as Every,
            nextOn: firstRenewal(today, repeats.value as Every),
            anchorDay: parseDay(today)?.d,
            auto: true,
            groupId: scope.value.kind === 'group' ? scope.value.id : null,
          }),
        )
        .catch((e: unknown) =>
          toast.show(e instanceof Error ? e.message : 'Couldn’t add the subscription.'),
        );
    }
    sheet.close();
    toast.show(`Added ${expenseName(description.value, category.value)} · ${money(minor)}`);
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t add the expense. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.group-search {
  flex-basis: 100%;
}
.between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.people {
  list-style: none;
  margin: 0;
  padding: 0;
}
.person {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 54px;
  border-bottom: 1.5px solid var(--hairline);
}
.tick-row {
  flex: 1;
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
  border-radius: 7px;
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
.share {
  font-weight: 700;
  color: var(--muted);
}
.share-input {
  width: 120px;
  height: 42px;
  text-align: right;
}
.meta {
  margin: 4px 0 0;
}
</style>
