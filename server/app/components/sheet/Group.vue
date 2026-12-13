<template>
  <AppSkeleton v-if="!ledger" :rows="2" />
  <SheetBody v-else @submit="save">
    <label class="field">
      <span class="small-caps">Name</span>
      <input
        v-model="name"
        class="input"
        maxlength="40"
        placeholder="Goa trip, the flat, Friday dinners…"
        autofocus />
    </label>
    <div class="field">
      <span class="small-caps">Who’s in</span>
      <p v-if="!ledger.friendIds.length" class="meta">
        No friends yet. Make the group now and share its code: anyone who scans it joins.
      </p>
      <AppSearch
        v-if="ledger.friendIds.length > 1"
        v-model="query"
        placeholder="Search your people" />
      <ul v-if="ledger.friendIds.length" class="people">
        <li v-for="id in shownPeople" :key="id">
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
      <p class="meta">You’re in it. Others can join later with the group’s code.</p>
    </div>
    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!name.trim() || busy">
        {{ busy ? 'Creating…' : 'Create group' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
const store = useLedger();
const ledger = computed(() => store.data.value);
const toast = useToast();
const name = ref('');
const picked = ref<UserId[]>([]);
const query = ref('');
// People you've already ticked stay in view while you search for the next one.
const shownPeople = computed(() =>
  (ledger.value?.friendIds ?? []).filter(
    (id) => picked.value.includes(id) || matchesQuery(nameOf(ledger.value!, id), query.value),
  ),
);
const toggle = (id: UserId) =>
  (picked.value = picked.value.includes(id)
    ? picked.value.filter((p) => p !== id)
    : [...picked.value, id]);
const busy = ref(false);
const problem = ref<string | null>(null);
async function save() {
  if (!name.value.trim() || busy.value) return;
  busy.value = true;
  problem.value = null;
  try {
    const group = await store.mutate(
      () => api.createGroup({ name: name.value.trim(), memberIds: picked.value }),
      { wait: true },
    );
    localStorage.setItem('expense:last-group:v1', group.id);
    toast.show(`Created ${group.name}`);
    // the new group takes the sheet's place in history
    await navigateTo(`/app/groups/${group.id}`, { replace: true });
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t create the group. Try again.';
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
