<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="sheet.name.value" class="ui scrim" @mousedown.self="sheet.close()">
        <div
          ref="card"
          class="card"
          role="dialog"
          aria-modal="true"
          :aria-label="TITLES[sheet.name.value]"
          tabindex="-1">
          <header class="card-head">
            <h2>{{ TITLES[sheet.name.value] }}</h2>
            <button
              class="b b-ghost b-icon"
              type="button"
              aria-label="Close"
              @click="sheet.close()">
              <AppIcon name="close" :size="22" />
            </button>
          </header>
          <SheetAdd v-if="sheet.name.value === 'add'" />
          <SheetExpense v-else-if="sheet.name.value === 'expense'" />
          <SheetSettle v-else-if="sheet.name.value === 'settle'" />
          <SheetGroup v-else-if="sheet.name.value === 'group'" />
          <SheetMembers v-else-if="sheet.name.value === 'members'" />
          <SheetCode v-else-if="sheet.name.value === 'code'" />
          <SheetScan v-else-if="sheet.name.value === 'scan'" />
          <SheetWish v-else-if="sheet.name.value === 'wish'" />
          <SheetBought v-else-if="sheet.name.value === 'bought'" />
          <SheetSubscription v-else-if="sheet.name.value === 'subscription'" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
/**
 * The open sheet as a dialog: a card over the dimmed page on a desktop, the whole screen on a
 * phone. Escape, the close button and a click outside it all close it, like the browser's back.
 */
const TITLES: Record<SheetName, string> = {
  add: 'Add',
  expense: 'Expense',
  settle: 'Settle up',
  group: 'New group',
  members: 'Add people',
  code: 'Code',
  scan: 'Scan a code',
  wish: 'Wishlist',
  bought: 'Bought it',
  subscription: 'Subscription',
};
const sheet = useSheet();
const card = ref<HTMLElement | null>(null);
const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && sheet.name.value) sheet.close();
};
onMounted(() => addEventListener('keydown', onKey));
onBeforeUnmount(() => removeEventListener('keydown', onKey));
// Focus moves into the dialog when it opens, and the page behind stops scrolling.
watch(
  () => sheet.name.value,
  async (open) => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    await nextTick();
    const first = card.value?.querySelector<HTMLElement>('[autofocus], input, textarea');
    (first ?? card.value)?.focus();
  },
  { immediate: true },
);
</script>

<style scoped>
.scrim {
  position: fixed;
  z-index: 50;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 32px;
  background: rgba(11, 9, 9, 0.78);
}
.card {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: min(860px, 100%);
  border: 1px solid var(--faint);
  border-radius: 24px;
  background: var(--ink);
  overflow: hidden;
  outline: none;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 16px 6px 26px;
}
h2 {
  margin: 0;
  font-weight: 800;
  font-size: 24px;
  letter-spacing: -0.03em;
}
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 200ms var(--ease);
}
.sheet-enter-active .card,
.sheet-leave-active .card {
  transition: transform 240ms var(--ease);
}
.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
.sheet-enter-from .card,
.sheet-leave-to .card {
  transform: translateY(12px);
}
@media (max-width: 959px) {
  .scrim {
    padding: 0;
    place-items: stretch;
  }
  .card {
    width: 100%;
    max-height: none;
    height: 100dvh;
    border: 0;
    border-radius: 0;
  }
}
</style>
