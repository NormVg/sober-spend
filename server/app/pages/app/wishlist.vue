<template>
  <AppPage title="Wishlist">
    <template #sub>
      <p class="meta sub">Things to buy later. Only you see it.</p>
    </template>
    <template #actions>
      <button class="b b-primary" type="button" @click="sheet.open('wish', { wish: 'new' })">
        <AppIcon name="plus" :size="18" /> Add to wishlist
      </button>
    </template>

    <template v-if="ledger">
      <AppSkeleton v-if="!items && !wishlist.error.value" :rows="3" />
      <AppFailed
        v-else-if="!items && wishlist.error.value"
        :message="wishlist.error.value.message"
        @retry="wishlist.refresh" />
      <AppEmpty
        v-else-if="items && !items.length"
        :art="[
          { icon: 'tab', color: '#5B4B52' },
          { icon: 'shopping', color: CATEGORY_META.shopping.color },
          { icon: 'wallet', color: '#5B4B52' },
        ]"
        title="Things to buy later"
        body="Things you want, and whether they fit this month."
        :primary="{
          label: 'Add something',
          icon: 'plus',
          run: () => sheet.open('wish', { wish: 'new' }),
        }" />
      <div v-else-if="items" class="wish">
        <section class="brief">
          <p class="small-caps">Total</p>
          <AppMoney :minor="totals.totalMinor" size="large" tone="blush" symbol animate />
          <p class="meta">
            {{
              totals.priced < totals.count
                ? `${thingsCount(totals.count)} · ${totals.priced} priced`
                : thingsCount(totals.count)
            }}<template v-if="left !== null"> · {{ leftWords(left, code) }}</template>
          </p>
          <div class="rule" />
        </section>

        <ul class="list">
          <li
            v-for="(item, i) in items"
            :key="item.id"
            class="rise"
            :style="{ animationDelay: `${Math.min(i, 8) * 35}ms` }">
            <button
              class="line"
              type="button"
              :aria-label="`Edit ${item.name}`"
              @click="sheet.open('wish', { wish: item.id })">
              <span class="words">
                <span class="title">{{ item.name }}</span>
                <span class="meta">{{ wantedFor(item.createdAt, now) }}</span>
              </span>
              <span v-if="item.priceMinor !== null" class="end">
                <AppMoney :minor="item.priceMinor" />
                <span v-if="fitOf(item)" class="meta" :class="`t-${fitOf(item)!.tone}`">{{
                  fitOf(item)!.text
                }}</span>
              </span>
            </button>
            <div class="acts">
              <button
                class="pill"
                type="button"
                :aria-label="`Bought ${item.name}`"
                @click="sheet.open('bought', { wish: item.id })">
                <AppIcon name="check" :size="14" /> Bought it
              </button>
              <a
                v-if="item.link"
                class="pill"
                :href="item.link"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`Open the link for ${item.name}`">
                <AppIcon name="forward" :size="14" /> Open link
              </a>
            </div>
          </li>
        </ul>
      </div>
    </template>
  </AppPage>
</template>

<script setup lang="ts">
/**
 * The wishlist: things you want to buy later, private to you, each with how long you've wanted
 * it and whether it fits what's left of this month's budget.
 */
definePageMeta({ layout: 'ledger', middleware: 'session' });
useHead({ title: 'Wishlist' });
const sheet = useSheet();
const { code } = useCurrency();
const store = useLedger();
const ledger = computed(() => store.data.value);
const wishlist = useWishlist();
const items = computed(() => wishlist.data.value);
const totals = computed(() => wishlistTotals(items.value ?? []));
const left = computed(() => (ledger.value ? budgetLeft(ledger.value) : null));
const now = new Date();
const fitOf = (item: WishlistItem) => fitWords(fitsBudget(item.priceMinor, left.value), code.value);
</script>

<style scoped>
.sub {
  margin: 6px 0 0;
}
.wish {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 56px;
  align-items: start;
}
.brief {
  display: grid;
  gap: 10px;
  position: sticky;
  top: 24px;
}
.brief .small-caps,
.brief .meta {
  margin: 0;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.list li {
  border-bottom: 1.5px solid var(--hairline);
}
.list .line {
  border-bottom: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  min-height: 0;
  padding-bottom: 6px;
}
.acts {
  display: flex;
  gap: 8px;
  padding: 0 14px 12px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: var(--surface-high);
  color: var(--text);
  font: inherit;
  font-weight: 600;
  font-size: 13.5px;
  text-decoration: none;
  cursor: pointer;
  transition: transform 110ms var(--ease);
}
.pill:active {
  transform: scale(0.97);
}
@media (max-width: 959px) {
  .wish {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }
  .brief {
    position: static;
  }
}
</style>
