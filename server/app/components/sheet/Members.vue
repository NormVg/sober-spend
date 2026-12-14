<template>
  <AppSkeleton v-if="!ledger" :rows="2" />
  <SheetBody v-else @submit="save">
    <p v-if="!group" class="meta">This group isn’t in your tab any more.</p>
    <template v-else>
      <p class="meta">
        Everyone you’re connected to, straight into {{ group.name }}. No code to scan.
      </p>
      <AppSearch v-if="candidates.length > 3" v-model="query" placeholder="Search your people" />
      <ul v-if="shown.length" class="people">
        <li v-for="id in shown" :key="id">
          <button
            type="button"
            class="tick-row"
            role="checkbox"
            :aria-checked="picked.includes(id)"
            @click="toggle(id)">
            <span class="tick" :class="{ on: picked.includes(id) }"
              ><AppIcon v-if="picked.includes(id)" name="check" :size="14"
            /></span>
            <AppAvatar :name="nameOf(ledger, id)" :image="ledger.users[id]?.image" :size="28" />
            <span>{{ nameOf(ledger, id) }}</span>
          </button>
        </li>
      </ul>
      <p v-else class="meta">
        Everyone you know is already here. Anyone else can join by scanning the group’s code.
      </p>
    </template>
    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!picked.length || busy || !group">
        {{ busy ? 'Adding…' : picked.length ? `Add ${peopleCount(picked.length)}` : 'Add people' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/**
 * Adds people you're connected to straight into a group: your friends, plus anyone you already
 * share a group with, minus the people already in this one. The server enforces the same rule.
 */
const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const groupId = computed(() => sheet.param('group') ?? '');
const group = computed(() => ledger.value?.groups.find((g) => g.id === groupId.value) ?? null);
const picked = ref<UserId[]>([]);
const query = ref('');
const busy = ref(false);
const problem = ref<string | null>(null);

const candidates = computed(() => {
  const l = ledger.value;
  const g = group.value;
  if (!l || !g) return [];
  const connected = new Set(l.friendIds);
  for (const other of l.groups)
    for (const id of other.memberIds) if (id !== l.me.id) connected.add(id);
  return [...connected]
    .filter((id) => !g.memberIds.includes(id))
    .sort((a, b) => nameOf(l, a).localeCompare(nameOf(l, b)));
});
// People you've already ticked stay in view while you search for the next one.
const shown = computed(() =>
  candidates.value.filter(
    (id) => picked.value.includes(id) || matchesQuery(nameOf(ledger.value!, id), query.value),
  ),
);
const toggle = (id: UserId) =>
  (picked.value = picked.value.includes(id)
    ? picked.value.filter((p) => p !== id)
    : [...picked.value, id]);

async function save() {
  if (!picked.value.length || busy.value || !group.value) return;
  busy.value = true;
  problem.value = null;
  try {
    await store.mutate(
      () => api.addGroupMembers({ groupId: group.value!.id, userIds: picked.value }),
      { wait: true },
    );
    toast.show(`${peopleCount(picked.value.length)} added to ${group.value.name}`);
    sheet.close();
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t add people. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.meta {
  margin: 0;
}
.people {
  list-style: none;
  margin: 0;
  padding: 0;
}
.tick-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 54px;
  border: 0;
  border-bottom: 1.5px solid var(--hairline);
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-weight: 600;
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
</style>
