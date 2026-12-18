<template>
  <div class="ui shell">
    <!-- Desktop: a sidebar. The sections sit on a ledger rule whose lit part slides to the open one. -->
    <aside class="side">
      <NuxtLink to="/app" class="brand"><AppLogo :size="36" /><AppWordmark /></NuxtLink>
      <nav class="nav" aria-label="Sections">
        <span class="track" aria-hidden="true"
          ><span class="lit" :style="{ transform: `translateY(${active * 52}px)` }"
        /></span>
        <NuxtLink
          v-for="(s, i) in SECTIONS"
          :key="s.to"
          :to="s.to"
          class="item"
          :aria-current="i === active ? 'page' : undefined">
          <AppIcon :name="s.icon" :size="22" :filled="i === active" />{{ s.label }}
        </NuxtLink>
      </nav>
      <div class="acts">
        <button class="b b-quiet add" type="button" @click="sheet.open('add')">
          <AppIcon name="plus" :size="18" /> Add expense
        </button>
        <button class="quiet" type="button" @click="sheet.open('scan')">
          <AppIcon name="scan" :size="19" /> Scan or enter a code
        </button>
        <button class="quiet" type="button" @click="sheet.open('code')">
          <AppIcon name="qr" :size="19" /> My code
        </button>
      </div>
      <NuxtLink v-if="ledger.data.value" to="/app/you" class="me">
        <AppAvatar
          :name="ledger.data.value.me.name"
          :image="ledger.data.value.me.image"
          :size="32" />
        <span class="me-name">{{ ledger.data.value.me.name }}</span>
      </NuxtLink>
    </aside>

    <main class="main"><slot /></main>

    <!-- Phone: a tab bar with an indicator on its top rule, and the add button above it. -->
    <nav class="tabs" aria-label="Sections">
      <span class="tabs-rule" aria-hidden="true"
        ><span class="tabs-lit" :style="{ transform: `translateX(${active * 100}%)` }"
      /></span>
      <NuxtLink
        v-for="(s, i) in SECTIONS"
        :key="s.to"
        :to="s.to"
        class="tab"
        :aria-current="i === active ? 'page' : undefined">
        <AppIcon :name="s.icon" :size="23" :filled="i === active" />
        <span>{{ s.label }}</span>
      </NuxtLink>
    </nav>
    <button class="fab" type="button" aria-label="Add expense" @click="sheet.open('add')">
      <AppIcon name="plus" :size="28" />
    </button>

    <AppSheets />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
const SECTIONS: { to: string; label: string; icon: IconName }[] = [
  { to: '/app', label: 'Home', icon: 'home' },
  { to: '/app/people', label: 'People', icon: 'person' },
  { to: '/app/groups', label: 'Groups', icon: 'group' },
  { to: '/app/you', label: 'You', icon: 'qr' },
];
const route = useRoute();
const sheet = useSheet();
const ledger = useLedger();
const active = computed(() => {
  const p = route.path;
  if (p.startsWith('/app/people')) return 1;
  if (p.startsWith('/app/groups')) return 2;
  if (p.startsWith('/app/you') || p.startsWith('/app/wishlist')) return 3;
  return 0;
});
useHead({
  titleTemplate: (t) => (t ? `${t} · Sober Spend` : 'Sober Spend'),
  meta: [{ name: 'robots', content: 'noindex' }],
});
</script>

<style src="~/assets/css/app.css"></style>
<style scoped>
.shell {
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  min-height: 100dvh;
}
.side {
  position: sticky;
  top: 0;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  gap: 36px;
  padding: 34px 20px 22px;
  border-right: 1px solid var(--hairline);
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  font-size: 28px;
  text-decoration: none;
}
.nav {
  position: relative;
  display: grid;
  gap: 4px;
}
.track {
  position: absolute;
  right: -20px;
  top: 0;
  bottom: 0;
  width: 4px;
  border-radius: 4px;
  background: #331720;
}
.lit {
  display: block;
  height: 48px;
  border-radius: 4px;
  background: var(--blush);
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.item {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 48px;
  padding: 0 14px;
  border-radius: 14px;
  font-weight: 600;
  font-size: 17px;
  text-decoration: none;
  color: var(--text);
  transition: background-color 140ms var(--ease);
}
.item .icon {
  color: var(--muted);
}
.item:hover:not([aria-current]) {
  background: var(--surface);
}
.item[aria-current] {
  color: var(--blush);
}
.item[aria-current] .icon {
  color: var(--blush);
}
.acts {
  display: grid;
  gap: 4px;
}
.add {
  margin-bottom: 8px;
}
.quiet {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: 14px;
  background: transparent;
  color: var(--muted) !important;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  text-align: left;
}
.quiet:hover {
  background: var(--surface);
  color: var(--text) !important;
}
.me {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 14px;
  text-decoration: none;
  font-weight: 600;
  font-size: 15px;
}
.me:hover {
  background: var(--surface);
}
.me-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.main {
  min-width: 0;
}
.tabs,
.fab {
  display: none;
}

@media (max-width: 959px) {
  .shell {
    display: block;
    padding-bottom: calc(76px + env(safe-area-inset-bottom));
  }
  .side {
    display: none;
  }
  .tabs {
    position: fixed;
    z-index: 20;
    left: 0;
    right: 0;
    bottom: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding-bottom: env(safe-area-inset-bottom);
    background: var(--ink);
  }
  .tabs-rule {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: #331720;
  }
  .tabs-lit {
    display: block;
    width: 25%;
    height: 3px;
    background: var(--blush);
    transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tab {
    display: grid;
    justify-items: center;
    gap: 3px;
    padding: 12px 0 10px;
    color: var(--muted);
    text-decoration: none;
    font-weight: 600;
    font-size: 12px;
  }
  .tab[aria-current] {
    color: var(--blush);
  }
  .fab {
    position: fixed;
    z-index: 21;
    right: 18px;
    bottom: calc(92px + env(safe-area-inset-bottom));
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    border: 0;
    border-radius: 50%;
    background: var(--blush);
    color: var(--ink) !important;
    cursor: pointer;
    transition: transform 110ms var(--ease);
  }
  .fab:active {
    transform: scale(0.96);
  }
}
@media (prefers-reduced-motion: reduce) {
  .lit,
  .tabs-lit {
    transition: none;
  }
}
</style>
