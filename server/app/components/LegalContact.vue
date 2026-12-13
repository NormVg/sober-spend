<template>
  <a v-if="legalEmail" :href="`mailto:${legalEmail}`">{{ legalEmail }}</a>
  <a v-else href="https://taohq.org" rel="noopener">taohq.org</a>
</template>

<script setup lang="ts">
/** The legal contact: NUXT_PUBLIC_LEGAL_EMAIL when set, otherwise TaoHQ's site. */
const { legalEmail } = useRuntimeConfig().public;
</script>
