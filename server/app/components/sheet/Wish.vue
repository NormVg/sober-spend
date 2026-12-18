<template>
  <AppSkeleton v-if="!adding && !wishlist.data.value" :rows="2" />
  <div v-else-if="!adding && !item" class="gone">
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
  <SheetBody v-else @submit="submit">
    <label class="field">
      <span class="small-caps">What you want</span>
      <input
        v-model="name"
        class="input"
        :maxlength="MAX_WISH_NAME"
        placeholder="AirPods, a desk lamp…"
        :autofocus="adding" />
    </label>
    <label class="field">
      <span class="small-caps">Price ({{ CURRENCIES[code].symbol }})</span>
      <input
        v-model="priceText"
        class="input"
        maxlength="14"
        inputmode="decimal"
        autocomplete="off"
        placeholder="Optional" />
      <span class="meta" :class="{ 't-owe': priceInvalid }">{{
        priceInvalid
          ? 'Enter a price above zero, or leave it empty.'
          : 'With a price, your wishlist says whether it fits this month’s budget.'
      }}</span>
    </label>
    <label class="field">
      <span class="small-caps">Link</span>
      <input
        v-model="linkText"
        class="input"
        type="url"
        inputmode="url"
        :maxlength="MAX_WISH_LINK"
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        placeholder="Optional · where to buy it" />
    </label>

    <template #footer>
      <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
      <div v-if="confirming" class="confirm">
        <p class="meta">Remove {{ item?.name }} from your wishlist?</p>
        <div class="confirm-acts">
          <button class="b b-quiet" type="button" @click="confirming = false">Keep it</button>
          <button class="b b-danger" type="button" :disabled="busy" autofocus @click="remove">
            <AppIcon name="trash" :size="18" />{{ busy ? 'Removing…' : 'Remove from wishlist' }}
          </button>
        </div>
      </div>
      <template v-else>
        <button class="b b-primary b-wide" type="submit" :disabled="!canSave || busy">
          {{ busy ? 'Saving…' : 'Save' }}
        </button>
        <button v-if="item" class="b b-danger-quiet" type="button" @click="confirming = true">
          <AppIcon name="trash" :size="18" /> Remove from wishlist
        </button>
      </template>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/** Add something to the wishlist (`?wish=new`), or change or remove one already on it. */
const MAX_PRICE_MINOR = 1_000_000_000;
const wishlist = useWishlist();
const sheet = useSheet();
const toast = useToast();
const { code } = useCurrency();
const id = sheet.param('wish') ?? 'new';
const adding = id === 'new';
const item = computed(() => wishlist.data.value?.find((i) => i.id === id) ?? null);

const name = ref('');
const priceText = ref('');
const linkText = ref('');
watch(
  item,
  (i, before) => {
    if (!i || before) return;
    name.value = i.name;
    priceText.value = i.priceMinor ? formatDigits(i.priceMinor, code.value) : '';
    linkText.value = i.link ?? '';
  },
  { immediate: true },
);

const trimmed = computed(() => name.value.trim());
const priceMinor = computed(() => {
  const minor = priceText.value.trim() ? parseMinor(priceText.value) : null;
  return minor !== null && minor <= MAX_PRICE_MINOR ? minor : null;
});
const priceInvalid = computed(() => !!priceText.value.trim() && priceMinor.value === null);
const link = computed(() => normalizeLink(linkText.value));
const changed = computed(
  () =>
    !item.value ||
    trimmed.value !== item.value.name ||
    priceMinor.value !== item.value.priceMinor ||
    link.value !== item.value.link,
);
const canSave = computed(() => !!trimmed.value && !priceInvalid.value && changed.value);

const busy = ref(false);
const problem = ref<string | null>(null);
const confirming = ref(false);

async function submit() {
  if (!canSave.value || busy.value) return;
  busy.value = true;
  problem.value = null;
  const input = { name: trimmed.value, priceMinor: priceMinor.value, link: link.value };
  try {
    if (item.value) {
      const wishId = item.value.id;
      await wishlist.mutate(() => wishApi.edit(wishId, input));
      toast.show('Wishlist updated');
    } else {
      await wishlist.mutate(() => wishApi.add(input));
      toast.show(`Added to wishlist: ${input.name}`);
    }
    sheet.close();
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t save it. Try again.';
  } finally {
    busy.value = false;
  }
}

async function remove() {
  if (!item.value || busy.value) return;
  busy.value = true;
  problem.value = null;
  const wishId = item.value.id;
  try {
    await wishApi.remove(wishId);
    // Closed before the list reloads, so the sheet doesn't flash "no longer on your wishlist".
    sheet.close();
    toast.show('Removed from wishlist');
    void wishlist.refresh();
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t remove it. Try again.';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.field .meta {
  margin: 0;
}
.gone {
  padding: 0 26px 26px;
}
.confirm {
  display: grid;
  gap: 10px;
}
.confirm .meta {
  margin: 0;
}
.confirm-acts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
