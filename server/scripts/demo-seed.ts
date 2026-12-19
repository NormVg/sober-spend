import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * Seeds a demo account (Meera Shah) with made-up friends, groups, expenses, subscriptions and a
 * wishlist, in the local throwaway database only. Prints a session cookie to sign in as Meera
 * at http://localhost:3100/app. Run: pnpm db:demo
 */
const env = parseEnv(readFileSync('.env', 'utf8'));
if (!new URL(env.DATABASE_URL!).hostname.endsWith('prisma.io'))
  throw new Error('Refusing: .env does not point at a throwaway Prisma Postgres database.');
process.env.DATABASE_URL = env.DATABASE_URL;

const { db } = await import('../server/db/client');
const { user, session } = await import('../server/db/auth-schema');
const { friendship, group, groupMember } = await import('../server/db/schema');
const { newId, shareCode } = await import('../server/lib/codes');
const { orderedPair } = await import('../server/lib/graph');
const { addExpense, settleUp } = await import('../server/lib/actions');
const { createSubscription } = await import('../server/lib/subscriptions');
const { addWish, WishInput } = await import('../server/lib/wishlist');

const run = randomBytes(3).toString('hex');
const person = async (name: string, extra = {}) => {
  const id = `demo_${run}_${name.split(' ')[0].toLowerCase()}`;
  await db
    .insert(user)
    .values({ id, name, email: `${id}@example.test`, code: shareCode('U'), ...extra });
  return id;
};
const me = await person('Meera Shah', { monthlyBudgetMinor: 4500000, upiId: 'meera@okbank' });
const aman = await person('Aman Rao');
const riya = await person('Riya Sen');
const kabir = await person('Kabir Mehta');
const zoya = await person('Zoya Khan');
for (const f of [aman, riya, kabir, zoya]) await db.insert(friendship).values(orderedPair(me, f));
const mk = async (name: string, ids: string[]) => {
  const id = newId('grp');
  await db.insert(group).values({ id, name, inviteCode: shareCode('G'), createdBy: me });
  await db.insert(groupMember).values(ids.map((userId) => ({ groupId: id, userId })));
  return id;
};
const goa = await mk('Goa trip', [me, aman, riya, kabir]);
const flat = await mk('Flat 302', [me, riya, zoya]);
const E = (
  description: string,
  rupees: number,
  category: 'food' | 'travel' | 'stay' | 'fun' | 'bills' | 'shopping' | 'other',
  paidBy: string,
  participantIds: string[],
  groupId: string | null = null,
) =>
  addExpense(me, {
    description,
    amountMinor: rupees * 100,
    category,
    paidBy,
    participantIds,
    groupId,
  });
await E('Dinner at the shack', 3600, 'food', me, [me, aman, riya], goa);
await E('Villa, 3 nights', 18000, 'stay', me, [me, aman, riya, kabir], goa);
await E('Scooters', 2400, 'travel', aman, [me, aman, riya, kabir], goa);
await E('December rent', 45000, 'bills', me, [me, riya, zoya], flat);
await E('Groceries', 840, 'food', me, [me, riya], flat);
await E('Electricity', 2100, 'bills', zoya, [me, riya, zoya], flat);
await E('Chai and samosa', 180, 'food', me, [me]);
await E('Metro card top-up', 500, 'travel', me, [me]);
await E('Movie night', 960, 'fun', me, [me, kabir]);
await E('Cab home', 300, 'travel', kabir, [me]);
await E('New headphones', 2999, 'shopping', me, [me]);
await settleUp(me, { withUserId: aman, amountMinor: 120000, direction: 'they_paid', note: null });
const today = new Date();
const day = (d: number) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate() + d).toISOString().slice(0, 10);
await createSubscription(me, {
  name: 'Netflix',
  amountMinor: 64900,
  category: 'fun',
  every: 'month',
  nextOn: day(5),
});
await createSubscription(me, {
  name: 'Gym',
  amountMinor: 150000,
  category: 'other',
  every: 'month',
  nextOn: day(11),
});
await createSubscription(me, {
  name: 'Phone plan',
  amountMinor: 34900,
  category: 'bills',
  every: 'month',
  nextOn: day(18),
});
await addWish(me, WishInput.parse({ name: 'Running shoes', priceMinor: 799900, link: null }));
await addWish(me, WishInput.parse({ name: 'Monsoon trek', priceMinor: 1200000, link: null }));

const token = randomBytes(24).toString('hex');
await db
  .insert(session)
  .values({
    id: newId('ses'),
    token,
    userId: me,
    expiresAt: new Date(Date.now() + 864e5),
    updatedAt: new Date(),
  });
const sig = createHmac('sha256', env.BETTER_AUTH_SECRET!).update(token).digest('base64');
writeFileSync('.demo-session', encodeURIComponent(`${token}.${sig}`));
console.log('Seeded Meera Shah. Cookie better-auth.session_token is in .demo-session.');
process.exit(0);
