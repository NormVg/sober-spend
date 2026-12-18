<template>
  <SheetMoney kind="settle" :friend-id="friendId" />
</template>

<script setup lang="ts">
/** Settle up: the same money form as Add · Gave / Got, starting at what's owed. */
const friendId = useSheet().param('friend') ?? '';
</script>
