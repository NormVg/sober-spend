<template>
  <AppPage title="You">
    <div v-if="ledger" class="you">
      <div class="pass-col">
        <AppPass
          :eyebrow="ledger.me.upiId ? 'Scan to split with or pay' : 'Scan to split with'"
          :name="ledger.me.name"
          :code="ledger.me.code"
          :upi-id="ledger.me.upiId"
          @copy="copy(ledger.me.code, 'Code copied')" />
        <p class="meta center">
          {{
            ledger.me.upiId
              ? 'Scan it in Sober Spend to split with you, or in any UPI app to pay you.'
              : 'Friends scan this with their phone’s camera, or type your code.'
          }}
        </p>
      </div>

      <div class="settings">
        <section>
          <p class="small-caps">Your name</p>
          <form class="name-row" @submit.prevent="saveName">
            <input v-model="name" class="input" maxlength="40" aria-label="Your name" />
            <button class="b b-quiet" type="submit" :disabled="!nameChanged || saving">
              {{ saving ? 'Saving…' : 'Save' }}
            </button>
          </form>
          <p class="meta">Friends see this name on shared expenses.</p>
        </section>

        <section>
          <p class="small-caps">UPI ID</p>
          <form class="name-row" @submit.prevent="saveUpi">
            <input
              v-model="upi"
              class="input"
              maxlength="100"
              placeholder="name@bank"
              autocapitalize="none"
              autocomplete="off"
              spellcheck="false"
              aria-label="UPI ID" />
            <button class="b b-quiet" type="submit" :disabled="!upiChanged || savingUpi">
              {{ savingUpi ? 'Saving…' : 'Save' }}
            </button>
          </form>
          <p class="meta" :class="{ 'meta-problem': upiInvalid }">
            {{
              upiInvalid
                ? 'A UPI ID looks like name@bank. Find yours in your UPI app’s profile.'
                : 'Optional. Friends can then pay you from Settle up in the phone app. Leave it empty to remove it.'
            }}
          </p>
        </section>

        <section>
          <p class="small-caps">Monthly budget</p>
          <form class="name-row" @submit.prevent="saveBudget">
            <input
              v-model="budgetText"
              class="input"
              maxlength="14"
              inputmode="decimal"
              :placeholder="`${CURRENCIES[code].symbol}20,000`"
              autocomplete="off"
              aria-label="Monthly budget" />
            <button class="b b-quiet" type="submit" :disabled="!budgetChanged || savingBudget">
              {{ savingBudget ? 'Saving…' : 'Save' }}
            </button>
          </form>
          <p class="meta" :class="{ 'meta-problem': budgetInvalid }">
            {{
              budgetInvalid
                ? `Enter an amount from ${CURRENCIES[code].symbol}1 to ${CURRENCIES[code].symbol}${formatDigits(MAX_BUDGET_MINOR, code)}, or leave it empty.`
                : 'Optional. The phone app’s Home shows how much of it you’ve used this month. Only you see it.'
            }}
          </p>
        </section>

        <section>
          <p class="small-caps">Plan ahead</p>
          <NuxtLink to="/app/wishlist" class="line wish-link">
            <AppIcon name="shopping" :size="20" class="t-muted" />
            <span class="words">
              <span class="title">Wishlist</span>
              <span class="meta">{{
                wishlist.data.value
                  ? wishlistDetail(wishlist.data.value, code)
                  : 'Things to buy later'
              }}</span>
            </span>
            <AppIcon name="forward" :size="16" class="t-faint" />
          </NuxtLink>
          <NuxtLink to="/app/subscriptions" class="line wish-link">
            <AppIcon name="bills" :size="20" class="t-muted" />
            <span class="words">
              <span class="title">Subscriptions</span>
              <span class="meta">{{
                ledger.subscriptions?.length
                  ? `${formatMoney(monthlyCost(ledger.subscriptions), code)} a month`
                  : 'Netflix, the gym, your phone plan'
              }}</span>
            </span>
            <AppIcon name="forward" :size="16" class="t-faint" />
          </NuxtLink>
        </section>

        <section>
          <p class="small-caps">Currency</p>
          <AppSegmented
            :model-value="code"
            label="Currency"
            :options="
              (Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => ({
                value: c,
                label: `${CURRENCIES[c].symbol}  ${c}`,
              }))
            "
            @update:model-value="set" />
          <p class="meta">Changes the symbol in this browser only. Amounts aren’t converted.</p>
        </section>

        <section>
          <p class="small-caps">AI apps</p>
          <p class="lead">
            Add Sober Spend as a connector in Claude, ChatGPT or Cursor, then ask it who owes you or
            to split a bill. You approve what it can do when you connect.
          </p>
          <div class="addr">
            <code>{{ mcpUrl }}</code>
            <button class="b b-quiet" type="button" @click="copy(mcpUrl, 'Address copied')">
              <AppIcon name="copy" :size="16" /> Copy
            </button>
          </div>
          <div class="add-to">
            <a class="b b-primary" href="/claude" target="_blank" rel="noopener">Add to Claude</a>
            <a
              class="b b-quiet"
              href="/chatgpt"
              target="_blank"
              rel="noopener"
              @click="copy(mcpUrl, 'Address copied: paste it in ChatGPT')"
              >Add to ChatGPT</a
            >
          </div>
          <p class="meta">In ChatGPT, paste the address under Settings → Connectors → Create.</p>
        </section>

        <section>
          <p class="small-caps">Account</p>
          <div v-if="confirm" class="confirm">
            <p class="meta">{{ CONFIRM[confirm].text }}</p>
            <div class="acts">
              <button class="b b-quiet" type="button" @click="confirm = null">Cancel</button>
              <button
                class="b b-danger"
                type="button"
                :disabled="leaving"
                @click="CONFIRM[confirm].run">
                <AppIcon :name="confirm === 'out' ? 'signOut' : 'trash'" :size="18" />{{
                  CONFIRM[confirm].label
                }}
              </button>
            </div>
          </div>
          <div v-else class="acts">
            <button class="b b-danger" type="button" @click="confirm = 'out'">
              <AppIcon name="signOut" :size="18" /> Sign out
            </button>
            <button class="b b-danger-quiet" type="button" @click="confirm = 'delete'">
              <AppIcon name="trash" :size="18" /> Delete account
            </button>
          </div>
          <p v-if="problem" class="meta t-danger" role="alert">{{ problem }}</p>
          <p class="meta legal">
            <NuxtLink to="/privacy">Privacy</NuxtLink> · <NuxtLink to="/terms">Terms</NuxtLink> ·
            <NuxtLink to="/dmca">Copyright</NuxtLink>
          </p>
        </section>
      </div>
    </div>
  </AppPage>
</template>

<script setup lang="ts">
import { normalizeUpiId } from '#domain/upi';

/** You: your pass, your name, your UPI ID, the currency, connecting an AI app, and the account. */
definePageMeta({ layout: 'ledger', middleware: 'session' });
useHead({ title: 'You' });
const store = useLedger();
const ledger = computed(() => store.data.value);
const { code, set } = useCurrency();
const wishlist = useWishlist();
const toast = useToast();
const mcpUrl = computed(() => (import.meta.client ? `${location.origin}/mcp` : '/mcp'));

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.show(done);
  } catch {
    toast.show('Couldn’t copy. Select it and copy instead.');
  }
}

const name = ref('');
watch(
  () => ledger.value?.me.name,
  (n) => (name.value = n ?? ''),
  { immediate: true },
);
const nameChanged = computed(
  () => name.value.trim().length > 0 && name.value.trim() !== ledger.value?.me.name,
);
const saving = ref(false);
const problem = ref<string | null>(null);
const upi = ref('');
watch(
  () => ledger.value?.me.upiId,
  (v) => (upi.value = v ?? ''),
  { immediate: true },
);
const upiTyped = computed(() => upi.value.trim());
const upiId = computed(() => (upiTyped.value ? normalizeUpiId(upiTyped.value) : null));
const upiInvalid = computed(() => !!upiTyped.value && !upiId.value);
const upiChanged = computed(
  () => !upiInvalid.value && (upiId.value ?? '') !== (ledger.value?.me.upiId ?? ''),
);
const savingUpi = ref(false);
async function saveUpi() {
  if (!upiChanged.value || savingUpi.value) return;
  savingUpi.value = true;
  problem.value = null;
  try {
    await store.mutate(() => api.updateProfile({ upiId: upiId.value }));
    toast.show(upiId.value ? 'UPI ID saved' : 'UPI ID removed');
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t save your UPI ID. Try again.';
  } finally {
    savingUpi.value = false;
  }
}

/** The largest budget the server takes: 1 crore, in minor units. */
const MAX_BUDGET_MINOR = 10_000_000_00;
const budgetText = ref('');
watch(
  () => ledger.value?.me.monthlyBudgetMinor,
  (v) => (budgetText.value = v ? formatDigits(v, code.value) : ''),
  { immediate: true },
);
const budgetTyped = computed(() => budgetText.value.trim());
const budget = computed(() => {
  const minor = budgetTyped.value ? parseMinor(budgetTyped.value) : null;
  return minor !== null && minor >= 100 && minor <= MAX_BUDGET_MINOR ? minor : null;
});
const budgetInvalid = computed(() => !!budgetTyped.value && budget.value === null);
const budgetChanged = computed(
  () => !budgetInvalid.value && budget.value !== (ledger.value?.me.monthlyBudgetMinor ?? null),
);
const savingBudget = ref(false);
async function saveBudget() {
  if (!budgetChanged.value || savingBudget.value) return;
  savingBudget.value = true;
  problem.value = null;
  try {
    await store.mutate(() => api.updateProfile({ monthlyBudgetMinor: budget.value }));
    toast.show(budget.value ? 'Budget saved' : 'Budget removed');
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t save your budget. Try again.';
  } finally {
    savingBudget.value = false;
  }
}

async function saveName() {
  if (!nameChanged.value || saving.value) return;
  saving.value = true;
  problem.value = null;
  try {
    await store.mutate(() => api.updateProfile({ name: name.value.trim() }));
    toast.show('Name saved');
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Couldn’t save your name. Try again.';
  } finally {
    saving.value = false;
  }
}

const confirm = ref<'out' | 'delete' | null>(null);
const leaving = ref(false);
async function leave(run: () => Promise<unknown>) {
  leaving.value = true;
  problem.value = null;
  try {
    await run();
    await authClient.signOut().catch(() => undefined);
    useState('signed-in').value = false;
    store.data.value = null;
    await navigateTo('/app/sign-in', { replace: true });
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Something went wrong. Try again.';
    leaving.value = false;
  }
}
const CONFIRM = {
  out: {
    text: 'Sign out of this browser? Your tab stays saved. Sign in again any time.',
    label: 'Sign out',
    run: () => leave(async () => {}),
  },
  delete: {
    text: 'Delete your account? Your profile, code and personal expenses are erased, and you leave every group. Shared expenses stay on your friends’ tabs as “Deleted user”. This can’t be undone.',
    label: 'Delete account',
    run: () => leave(() => api.deleteAccount()),
  },
};
</script>

<style scoped>
.you {
  display: grid;
  grid-template-columns: 360px minmax(0, 560px);
  gap: 64px;
  align-items: start;
}
.pass-col {
  display: grid;
  gap: 14px;
  position: sticky;
  top: 24px;
}
.center {
  text-align: center;
  margin: 0;
}
.settings {
  display: grid;
  gap: 36px;
}
section {
  display: grid;
  gap: 10px;
  justify-items: start;
}
section .small-caps,
section .meta {
  margin: 0;
}
section .meta-problem {
  color: var(--owe);
}
.name-row {
  display: flex;
  gap: 8px;
  width: 100%;
}
.wish-link {
  border-radius: 16px;
  background: var(--surface);
  border-bottom: 0;
  color: inherit;
}
.lead {
  margin: 0;
  color: var(--muted);
  line-height: 1.55;
}
.addr {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 6px 6px 18px;
  border-radius: 999px;
  background: var(--surface);
}
.addr code {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: inherit;
  font-weight: 700;
  color: var(--blush);
}
.add-to {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.acts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.confirm {
  display: grid;
  gap: 12px;
  padding: 18px;
  border-radius: 18px;
  background: var(--surface);
}
.legal {
  padding-top: 8px;
}
.legal a {
  color: var(--muted);
}
@media (max-width: 959px) {
  .you {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
  }
  .pass-col {
    position: static;
    max-width: 380px;
    width: 100%;
    margin: 0 auto;
  }
}
</style>
