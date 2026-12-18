<template>
  <AppSkeleton v-if="!ledger" :rows="2" />
  <SheetBody v-else>
    <div class="pass">
      <AppPass
        :eyebrow="
          group
            ? 'Scan to join'
            : ledger.me.upiId
              ? 'Scan to split with or pay'
              : 'Scan to split with'
        "
        :name="group ? group.name : ledger.me.name"
        :code="group ? group.inviteCode : ledger.me.code"
        :upi-id="group ? null : ledger.me.upiId"
        @copy="copy(group ? group.inviteCode : ledger.me.code, 'Code copied')" />
    </div>
    <p class="meta">
      {{
        group
          ? 'Anyone who scans this with their phone’s camera, or types the code, joins the group.'
          : ledger.me.upiId
            ? 'Scan it in Sober Spend to split with you, or in any UPI app to pay you.'
            : 'A friend scans this with their phone’s camera, or types your code, and you’re connected.'
      }}
    </p>
    <template #footer>
      <button
        class="b b-quiet b-wide"
        type="button"
        @click="copy(connectLink(group ? group.inviteCode : ledger.me.code), 'Link copied')">
        <AppIcon name="copy" :size="18" /> Copy invite link
      </button>
    </template>
  </SheetBody>
</template>

<script setup lang="ts">
/** Your code, or a group's invite (?group=…), as the ticket a phone can scan. */
const store = useLedger();
const ledger = computed(() => store.data.value);
const sheet = useSheet();
const toast = useToast();
const groupId = sheet.param('group');
const group = computed(() =>
  groupId ? (ledger.value?.groups.find((g) => g.id === groupId) ?? null) : null,
);
async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.show(done);
  } catch {
    toast.show('Couldn’t copy. Select it and copy instead.');
  }
}
</script>

<style scoped>
.pass {
  width: min(360px, 100%);
  margin: 0 auto;
}
.meta {
  margin: 0;
  text-align: center;
}
</style>
