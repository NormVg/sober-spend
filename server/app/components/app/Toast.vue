<template>
  <div class="toast-host" aria-live="polite">
    <Transition name="toast">
      <p v-if="toast.message.value" :key="toast.message.value.id" class="toast">
        <AppIcon name="check" :size="18" />{{ toast.message.value.text }}
      </p>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const toast = useToast();
</script>

<style scoped>
.toast-host {
  position: fixed;
  z-index: 60;
  left: 0;
  right: 0;
  bottom: calc(28px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.toast {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 13px 20px;
  border-radius: 999px;
  background: var(--text);
  color: var(--ink);
  font-weight: 700;
  font-size: 15px;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 240ms var(--ease),
    transform 240ms var(--ease);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
@media (max-width: 959px) {
  .toast-host {
    bottom: calc(164px + env(safe-area-inset-bottom));
  }
}
</style>
