import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { pairBalance, shareOf } from '#domain/balances';
import { CATEGORIES, type Ledger } from '#domain/types';

import { addExpense, deleteExpense, expenseToPayment, settleUp } from './actions';
import { APP_URL } from './env';
import { loadLedger } from './ledger';
import { limit } from './rate-limit';

/**
 * The AI connector's tools (served at /mcp, see server/routes/mcp.ts). Each runs as the person
 * who approved the app, through the same ledger code and rules as the app's API. People and
 * groups can be named the way you'd say them ("Aman", "Goa trip", "me"); ids work too.
 * Amounts go in and come out in major units (2400 or 99.5), in whatever currency the app shows.
 */

export const WRITE_TOOLS = new Set([
  'add_expense',
  'settle_up',
  'delete_expense',
  'expense_to_payment',
]);

/** What the connector tells an AI app before its first call. Simplified Technical English. */
const INSTRUCTIONS = `Sober Spend is a personal money tracker with bill splitting. This connector gives you the ledger of one person: the person who approved this connection. In these rules, "the user" is that person.

Rules:
1. Amounts go in and come out in major units (2400 or 99.5), in the currency that the app shows. Use at most two decimal places.
2. You can name people and groups as the user says them ("Aman", "Goa trip", "me"). Ids also work.
3. A positive balance means that the person owes the user. A negative balance means that the user owes the person.
4. Before you add, record, change or delete something, tell the user what you will do. Delete only after the user agrees.
5. This connector does not move money. It only records what the user tells you.
6. The user's budget, wishlist and subscriptions are private to the app. This connector cannot read them.
7. For questions about the app itself (what it is, what it can do, where to get it), use about_sober_spend.`;

/** The app, in its own words, for about_sober_spend. Same facts as the README. */
const ABOUT = {
  name: 'Sober Spend',
  tagline: 'All your money, yours and shared.',
  what_it_is:
    'A personal money tracker with bill splitting for friends. Your own spending comes first. Splitting is there when you share something.',
  what_you_can_do: [
    'Track what you spend by kind (food, travel, bills, fun and more), with a monthly budget that only you see.',
    'Split a bill with friends or a group, equally or in exact shares.',
    'See one balance per person, across every group and every direct expense.',
    'Record money that you gave or got (a loan, a repayment) without counting it as spending.',
    'Settle up with a UPI payment: scan a shop or a friend, pay in your UPI app, and the app records it.',
    'Add friends and join groups by scanning a QR code or opening a link.',
    'Keep a wishlist of things to buy later, and track subscriptions that renew every month or year.',
    'Ask Claude or ChatGPT about your tab, and add expenses by chat, through this connector.',
  ],
  privacy:
    'Friends see your name and photo, never your email. They see only what you share with them. Your budget, wishlist and subscriptions are only for you.',
  get_it: {
    web: `${APP_URL}/app`,
    android:
      'https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk',
    website: APP_URL,
  },
  this_connector:
    'It reads balances, expenses, payments, groups and people, and it can add an expense, record a payment, change an expense into a payment, and delete an expense that the user added.',
};

/** A tool's answer: readable JSON for the model, or the app's own message when something's wrong. */
type Answer = { content: { type: 'text'; text: string }[]; isError?: boolean };
const ok = (value: unknown): Answer => ({
  content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
});
const fail = (message: string): Answer => ({
  content: [{ type: 'text', text: message }],
  isError: true,
});

class Problem extends Error {}

/**
 * Runs a tool body for `me`, within their per-minute allowance; errors the app would show become
 * the tool's error text.
 */
async function runFor(me: string, body: () => Promise<unknown>): Promise<Answer> {
  try {
    await limit('mcp', me);
    return ok(await body());
  } catch (error) {
    const data = (error as { data?: { message?: unknown } }).data;
    if (typeof data?.message === 'string') return fail(data.message);
    if (error instanceof Problem) return fail(error.message);
    console.error('[mcp] tool failed for %s', me, error);
    return fail('Something went wrong on our side. Try again.');
  }
}

const major = (minor: number) => minor / 100;
function toMinor(amount: number): number {
  const minor = Math.round(amount * 100);
  if (Math.abs(minor - amount * 100) > 1e-6) throw new Problem('Use at most two decimal places.');
  return minor;
}

const norm = (s: string) => s.trim().toLowerCase();

/** Finds one person by id, "me", full name, or a first name that only one person has. */
function personIn(ledger: Ledger, ref: string): string {
  const me = ledger.me.id;
  const q = norm(ref);
  if (['me', 'i', 'you', 'myself'].includes(q) || ref === me) return me;
  if (ledger.users[ref]) return ref;
  const people = Object.values(ledger.users).filter((u) => u.id !== me);
  const exact = people.filter((u) => norm(u.name) === q);
  const first = people.filter((u) => norm(u.name).split(/\s+/)[0] === q);
  const starts = people.filter((u) => norm(u.name).startsWith(q));
  const found = exact.length ? exact : first.length ? first : starts;
  if (found.length === 1) return found[0]!.id;
  if (found.length > 1)
    throw new Problem(
      `More than one person matches "${ref}": ${found.map((u) => u.name).join(', ')}. Use the full name or id.`,
    );
  throw new Problem(`No one called "${ref}" is among your friends or groups.`);
}

function groupIn(ledger: Ledger, ref: string): string {
  const q = norm(ref);
  const byId = ledger.groups.find((g) => g.id === ref);
  if (byId) return byId.id;
  const exact = ledger.groups.filter((g) => norm(g.name) === q);
  const found = exact.length ? exact : ledger.groups.filter((g) => norm(g.name).includes(q));
  if (found.length === 1) return found[0]!.id;
  if (found.length > 1)
    throw new Problem(
      `More than one group matches "${ref}": ${found.map((g) => g.name).join(', ')}.`,
    );
  throw new Problem(`You're not in a group called "${ref}".`);
}

const nameOf = (ledger: Ledger, id: string) =>
  id === ledger.me.id ? 'you' : (ledger.users[id]?.name ?? 'someone');
const groupName = (ledger: Ledger, id: string | null) =>
  id ? (ledger.groups.find((g) => g.id === id)?.name ?? 'a group') : null;
const meaning = (v: number) => (v > 0 ? 'owes you' : v < 0 ? 'you owe' : 'settled');

/** Builds the tools for one request, bound to the person behind the token. */
export function ledgerServer(me: string): McpServer {
  const run = (body: () => Promise<unknown>) => runFor(me, body);
  const server = new McpServer(
    {
      name: 'sober-spend',
      title: 'Sober Spend',
      version: '1.1.0',
      websiteUrl: 'https://soberspend.taohq.org',
      // What AI apps show beside the connector: the app icon, as a crisp SVG and a PNG.
      icons: [
        { src: 'https://soberspend.taohq.org/logo.svg', mimeType: 'image/svg+xml' },
        {
          src: 'https://soberspend.taohq.org/icon-512.png',
          mimeType: 'image/png',
          sizes: ['512x512'],
        },
      ],
    },
    // The tool list never changes, so clients have nothing to listen for: saying so keeps them
    // from holding a stream open on a serverless function until it times out.
    { capabilities: { tools: { listChanged: false } }, instructions: INSTRUCTIONS },
  );
  const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: false } as const;

  server.registerTool(
    'about_sober_spend',
    {
      title: 'About Sober Spend',
      description:
        'Gives facts about the Sober Spend app: what it is, what it can do, how it keeps data private, and where to get it. Use this tool when the user asks about the app itself. This tool does not read the ledger.',
      inputSchema: z.object({}),
      annotations: read,
    },
    () => run(async () => ABOUT),
  );

  server.registerTool(
    'get_balances',
    {
      title: 'Balances',
      description:
        'Gives one balance for each person, across all groups and direct expenses. A positive balance means that the person owes the user. A negative balance means that the user owes the person. Each balance also shows the amount for each group.',
      inputSchema: z.object({
        person: z
          .string()
          .optional()
          .describe('Name or id. Give it to get the balance of one person only.'),
      }),
      annotations: read,
    },
    ({ person }) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const ids = person
          ? [personIn(ledger, person)]
          : Object.keys(ledger.users).filter((id) => id !== me);
        const people = ids
          .map((id) => {
            const b = pairBalance(me, id, ledger.expenses, ledger.settlements);
            return {
              id,
              name: nameOf(ledger, id),
              balance: major(b.totalMinor),
              meaning: meaning(b.totalMinor),
              by_group: [...b.byGroup].map(([g, v]) => ({
                group: groupName(ledger, g) ?? 'Outside groups',
                amount: major(v),
              })),
            };
          })
          .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
        const owed = people.reduce((s, p) => s + Math.max(0, p.balance), 0);
        const owe = people.reduce((s, p) => s - Math.min(0, p.balance), 0);
        return { owed_to_you: owed, you_owe: owe, net: owed - owe, people };
      }),
  );

  server.registerTool(
    'list_expenses',
    {
      title: 'Expenses',
      description:
        "Lists the expenses that the user can see, newest first. These are the expenses of the user, of the user's groups, and the expenses that include the user. You can filter by month, group, person or category. Each expense shows who paid and the share of each person. This tool does not list payments. Use list_payments for payments.",
      inputSchema: z.object({
        month: z
          .string()
          .regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM.')
          .optional()
          .describe('Calendar month, YYYY-MM.'),
        group: z.string().optional().describe('Group name or id.'),
        person: z.string().optional().describe('Only expenses involving this person.'),
        category: z.enum(CATEGORIES).optional(),
        limit: z.number().int().min(1).max(200).optional().describe('Default 50.'),
      }),
      annotations: read,
    },
    ({ month, group, person, category, limit }) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const groupId = group ? groupIn(ledger, group) : undefined;
        const personId = person ? personIn(ledger, person) : undefined;
        const list = ledger.expenses.filter(
          (e) =>
            (!month || e.createdAt.startsWith(month)) &&
            (!groupId || e.groupId === groupId) &&
            (!category || e.category === category) &&
            (!personId || e.paidBy === personId || e.splits.some((s) => s.userId === personId)),
        );
        const shown = list.slice(0, limit ?? 50);
        return {
          total_found: list.length,
          your_share_of_these: major(list.reduce((s, e) => s + shareOf(e, me), 0)),
          expenses: shown.map((e) => ({
            id: e.id,
            description: e.description,
            amount: major(e.amountMinor),
            category: e.category,
            date: e.createdAt.slice(0, 10),
            group: groupName(ledger, e.groupId),
            paid_by: nameOf(ledger, e.paidBy),
            your_share: major(shareOf(e, me)),
            split: e.splits.map((s) => ({
              who: nameOf(ledger, s.userId),
              share: major(s.shareMinor),
            })),
            you_can_delete: e.createdBy === me,
          })),
        };
      }),
  );

  server.registerTool(
    'list_groups',
    {
      title: 'Groups',
      description:
        'Lists the groups of the user. Each group shows its members and the balance of the user in that group.',
      inputSchema: z.object({}),
      annotations: read,
    },
    () =>
      run(async () => {
        const ledger = await loadLedger(me);
        return ledger.groups.map((g) => {
          let net = 0;
          for (const id of g.memberIds)
            if (id !== me) {
              const v = pairBalance(me, id, ledger.expenses, ledger.settlements).byGroup.get(g.id);
              net += v ?? 0;
            }
          return {
            id: g.id,
            name: g.name,
            members: g.memberIds.map((id) => nameOf(ledger, id)),
            your_balance: major(net),
            meaning: net > 0 ? 'the group owes you' : net < 0 ? 'you owe the group' : 'settled',
          };
        });
      }),
  );

  server.registerTool(
    'list_people',
    {
      title: 'People',
      description:
        'Lists the friends of the user, with their ids and the groups that they share with the user. The user can split only with friends and with members of the same group.',
      inputSchema: z.object({}),
      annotations: read,
    },
    () =>
      run(async () => {
        const ledger = await loadLedger(me);
        const friends = new Set(ledger.friendIds);
        return Object.values(ledger.users)
          .filter((u) => u.id !== me && friends.has(u.id))
          .map((u) => ({
            id: u.id,
            name: u.name,
            groups: ledger.groups.filter((g) => g.memberIds.includes(u.id)).map((g) => g.name),
          }));
      }),
  );

  server.registerTool(
    'get_my_code',
    {
      title: 'My code',
      description:
        'Gives the friend code and the friend link of the user. A person who opens the link, or scans the QR code in the app, becomes a friend of the user.',
      inputSchema: z.object({}),
      annotations: read,
    },
    () =>
      run(async () => {
        const ledger = await loadLedger(me);
        return {
          name: ledger.me.name,
          code: ledger.me.code,
          link: `${APP_URL}/app/connect/${ledger.me.code}`,
        };
      }),
  );

  server.registerTool(
    'add_expense',
    {
      title: 'Add an expense',
      description:
        'Adds an expense and splits it. By default, the user and the people in split_with get equal shares. To set some shares, give exact_shares. The remaining amount is split equally. All shares must add up to the amount. In a group, all people must be members of the group. Outside a group, all people must be friends of the user. For money that the user lent or borrowed, use settle_up, not this tool.',
      inputSchema: z.object({
        description: z
          .string()
          .max(120)
          .optional()
          .describe(
            'What it was for, e.g. "Dinner". Optional: left out, it is named after its kind.',
          ),
        amount: z.number().positive().describe('The total, in major units (e.g. 2400 or 99.5).'),
        category: z.enum(CATEGORIES).describe('The kind of expense.'),
        split_with: z
          .array(z.string())
          .describe('Who shares it besides you (names or ids). Empty for a personal expense.'),
        include_me: z.boolean().optional().describe('Whether you take a share. Default true.'),
        paid_by: z.string().optional().describe('Who paid: "me" (default), or a name or id.'),
        group: z.string().optional().describe('Group name or id, if it belongs to a group.'),
        exact_shares: z
          .record(z.string(), z.number().min(0))
          .optional()
          .describe('Exact shares by person (name, id or "me"), in major units.'),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    (input) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const others = input.split_with.map((p) => personIn(ledger, p));
        const participantIds = [
          ...new Set([...(input.include_me === false ? [] : [me]), ...others]),
        ];
        const fixedShares = input.exact_shares
          ? Object.fromEntries(
              Object.entries(input.exact_shares).map(([p, v]) => [personIn(ledger, p), toMinor(v)]),
            )
          : undefined;
        const e = await addExpense(me, {
          description: input.description?.trim() ?? '',
          amountMinor: toMinor(input.amount),
          category: input.category,
          paidBy: input.paid_by ? personIn(ledger, input.paid_by) : me,
          participantIds,
          groupId: input.group ? groupIn(ledger, input.group) : null,
          fixedShares,
        });
        return {
          added: e.description,
          id: e.id,
          amount: major(e.amountMinor),
          group: groupName(ledger, e.groupId),
          paid_by: nameOf(ledger, e.paidBy),
          split: e.splits.map((s) => ({
            who: nameOf(ledger, s.userId),
            share: major(s.shareMinor),
          })),
        };
      }),
  );

  server.registerTool(
    'settle_up',
    {
      title: 'Settle up',
      description:
        'Records money between the user and one person: a repayment, a loan, or money that the user gave or got. Use "i_paid" when the user paid the person. Use "they_paid" when the person paid the user. This tool does not move money. It only records the payment. A payment changes balances but does not count as spending.',
      inputSchema: z.object({
        person: z.string().describe('Name or id.'),
        amount: z.number().positive().describe('In major units.'),
        direction: z.enum(['i_paid', 'they_paid']),
        note: z.string().max(80).optional().describe('What it was for, up to 80 characters.'),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    ({ person, amount, direction, note }) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const withUserId = personIn(ledger, person);
        const s = await settleUp(me, {
          withUserId,
          amountMinor: toMinor(amount),
          direction,
          note,
        });
        const after = pairBalance(me, withUserId, ledger.expenses, [...ledger.settlements, s]);
        return {
          recorded: `${direction === 'i_paid' ? 'You paid' : `${nameOf(ledger, withUserId)} paid you`} ${major(s.amountMinor)}`,
          balance_now: major(after.totalMinor),
          meaning: meaning(after.totalMinor),
        };
      }),
  );

  server.registerTool(
    'delete_expense',
    {
      title: 'Delete an expense',
      description:
        'Deletes an expense for all the people in it. Only the person who added the expense can delete it. You cannot undo this. Before you delete, get the agreement of the user. Get the id from list_expenses.',
      inputSchema: z.object({ expense_id: z.string().min(1) }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    ({ expense_id }) =>
      run(async () => {
        const gone = await deleteExpense(me, expense_id);
        return { deleted: gone.description, amount: major(gone.amountMinor) };
      }),
  );

  server.registerTool(
    'list_payments',
    {
      title: 'Payments',
      description:
        'Lists the payments that include the user, newest first: repayments, loans, and money that the user gave or got. Payments change balances but do not count as spending. You can filter by month or person.',
      inputSchema: z.object({
        month: z
          .string()
          .regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM.')
          .optional()
          .describe('Calendar month, YYYY-MM.'),
        person: z
          .string()
          .optional()
          .describe('Name or id. Give it to get payments with this person only.'),
        limit: z.number().int().min(1).max(200).optional().describe('Default 50.'),
      }),
      annotations: read,
    },
    ({ month, person, limit }) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const personId = person ? personIn(ledger, person) : undefined;
        const list = ledger.settlements
          .filter(
            (s) =>
              (s.fromId === me || s.toId === me) &&
              (!month || s.createdAt.startsWith(month)) &&
              (!personId || s.fromId === personId || s.toId === personId),
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return {
          total_found: list.length,
          payments: list.slice(0, limit ?? 50).map((s) => ({
            id: s.id,
            date: s.createdAt.slice(0, 10),
            from: nameOf(ledger, s.fromId),
            to: nameOf(ledger, s.toId),
            amount: major(s.amountMinor),
            note: s.note ?? null,
            group: groupName(ledger, s.groupId),
          })),
        };
      }),
  );

  server.registerTool(
    'expense_to_payment',
    {
      title: 'Change an expense into a payment',
      description:
        'Changes an expense into a payment, for money that was a loan or a repayment and not spending. The expense must be between two people, and one person must have paid it all for the other. Only the person who added the expense can change it. Balances stay the same. Only spending changes. Before you change it, get the agreement of the user. Get the id from list_expenses.',
      inputSchema: z.object({ expense_id: z.string().min(1) }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    ({ expense_id }) =>
      run(async () => {
        const ledger = await loadLedger(me);
        const s = await expenseToPayment(me, expense_id);
        return {
          changed_to_payment: s.note ?? null,
          from: nameOf(ledger, s.fromId),
          to: nameOf(ledger, s.toId),
          amount: major(s.amountMinor),
        };
      }),
  );

  return server;
}
