<template>
  <div class="ticket">
    <div class="top">
      <p class="eyebrow">{{ eyebrow }}</p>
      <p class="name" :class="{ 'with-upi': upiId }">{{ name }}</p>
      <p v-if="upiId" class="upi">UPI · {{ upiId }}</p>
      <div class="qr">
        <AppQr
          :value="upiId ? payMeUri(upiId, name, code) : connectLink(code)"
          :label="`QR code for ${name}`" />
      </div>
    </div>
    <div class="tear" aria-hidden="true">
      <span class="notch l" /><span class="perf" /><span class="notch r" />
    </div>
    <button class="stub" type="button" :aria-label="`Copy code ${code}`" @click="$emit('copy')">
      <span class="code">{{ code }}</span>
      <span class="copy"><AppIcon name="copy" :size="16" /> Copy</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { payMeUri } from '#domain/upi';

/**
 * A ticket: a name and its QR, a perforated tear, and the code on the stub. With a UPI ID
 * the QR does both jobs: any UPI app pays the person, and Sober Spend reads the friend code
 * from its note (the same code as the phone app's card).
 */
defineProps<{ eyebrow: string; name: string; code: string; upiId?: string | null }>();
defineEmits<{ copy: [] }>();
</script>

<style scoped>
.ticket {
  background: var(--blush);
  color: var(--ink);
  border-radius: 26px;
  overflow: hidden;
}
.top {
  padding: 26px 28px 22px;
  text-align: center;
}
.eyebrow {
  margin: 0;
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.6;
}
.name {
  margin: 4px 0 18px;
  font-weight: 800;
  font-size: 30px;
  line-height: 1.1;
  letter-spacing: -0.04em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.name.with-upi {
  margin-bottom: 4px;
}
.upi {
  margin: 0 0 18px;
  font-weight: 600;
  font-size: 14px;
  opacity: 0.72;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qr {
  width: min(232px, 100%);
  margin: 0 auto;
}
.tear {
  display: flex;
  align-items: center;
  height: 22px;
}
.notch {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--ink);
  flex: none;
}
.notch.l {
  margin-left: -11px;
}
.notch.r {
  margin-right: -11px;
}
.perf {
  flex: 1;
  border-top: 2px dashed rgba(11, 9, 9, 0.25);
  margin: 0 6px;
}
.stub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 16px 28px 20px;
  border: 0;
  background: transparent;
  color: var(--ink) !important;
  cursor: pointer;
}
.code {
  font-weight: 800;
  font-size: 24px;
  letter-spacing: 0.04em;
}
.copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 14px;
  opacity: 0.65;
}
.stub:hover .copy {
  opacity: 1;
}
</style>
