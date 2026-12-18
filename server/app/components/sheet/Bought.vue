<template>
  <AppSkeleton v-if="!wishlist.data.value || !ledger" :rows="2" />
  <div v-else-if="!item" class="gone">
    <AppEmpty
      :art="[
        { icon: 'tab', color: '#5B4B52' },
        { icon: 'shopping', color: '#9A8990' },
        { icon: 'tab', color: '#5B4B52' },
      ]"
      title="That’s no longer on your wishlist"
      body="It was removed or bought."
      :primary="{ label: 'Close', run: () => sheet.close() }" />
  </div>
  <SheetBody v-else @submit="save">
    <div class="head">
      <h3 class="what">{{ item.name }}</h3>
      <p class="meta">Record it as an expense?</p>
    </div>
    <AppAmount v-model="amount" :autofocus="!item.priceMinor" />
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
    <p class="meta">
      Just you: it counts toward this month’s spending, and comes off your wishlist.
    </p>
    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <button class="b b-primary b-wide" type="submit" :disabled="!amountMinor || busy">
        {{ busy ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/**
 * "Bought it": the wish becomes a personal expense (just you, Shopping unless another kind is
 * picked, the price unless something else was paid), and comes off the wishlist.
 */
const store = useLedger();
const ledger = computed(() => store.data.value);
const wishlist = useWishlist();
const sheet = useSheet();
const toast = useToast();
const id = sheet.param('wish') ?? '';
const item = computed(() => wishlist.data.value?.find((i) => i.id === id) ?? null);

const amount = ref('');
watch(
  item,
  (i, before) => {
    if (i && !before) amount.value = i.priceMinor ? String(i.priceMinor / 100) : '';
  },
  { immediate: true },
);
const category = ref<Category>('shopping');
const amountMinor = computed(() => evaluateAmount(amount.value));
const busy = ref(false);
const problem = ref<string | null>(null);

async function save() {
  const wish = item.value;
  const minor = amountMinor.value;
  if (!wish || !minor || !ledger.value || busy.value) return;
  busy.value = true;
  problem.value = null;
  const me = ledger.value.me.id;
  try {
    await store.mutate(() =>
      api.addExpense({
        description: wish.name,
        amountMinor: minor,
        category: category.value,
        paidBy: me,
        participantIds: [me],
        groupId: null,
      }),
    );
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t record it. Try again.';
    busy.value = false;
    return;
  }
  try {
    await wishApi.remove(wish.id);
    sheet.close();
    toast.show(`Bought: ${wish.name}`);
  } catch (e) {
    // The expense is in: say so, so it isn't recorded twice.
    sheet.close();
    toast.show(
      `Recorded, but ${wish.name} is still on your wishlist. ${e instanceof Error ? e.message : ''}`.trim(),
    );
  } finally {
    busy.value = false;
    void wishlist.refresh();
  }
}
</script>

<style scoped>
.head {
  display: grid;
  gap: 4px;
}
.what {
  margin: 0;
  font-weight: 800;
  font-size: 28px;
  line-height: 1.12;
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}
.meta {
  margin: 0;
  line-height: 1.5;
}
.gone {
  padding: 0 26px 26px;
}
</style>
