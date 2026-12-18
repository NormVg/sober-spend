import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { pairBalance, shareOf } from '#domain/balances';
import { CATEGORIES, type Ledger } from '#domain/types';

import { addExpense, deleteExpense, settleUp } from './actions';
import { APP_URL } from './env';
import { loadLedger } from './ledger';
import { limit } from './rate-limit';

/**
 * The AI connector's tools (served at /mcp, see server/routes/mcp.ts). Each runs as the person
 * who approved the app, through the same ledger code and rules as the app's API. People and
 * groups can be named the way you'd say them ("Aman", "Goa trip", "me"); ids work too.
 * Amounts go in and come out in major units (2400 or 99.5), in whatever currency the app shows.
 */

export const WRITE_TOOLS = new Set(['add_expense', 'settle_up', 'delete_expense']);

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
      version: '1.0.0',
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
    { capabilities: { tools: { listChanged: false } } },
  );
  const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: false } as const;

  server.registerTool(
    'get_balances',
    {
      title: 'Balances',
      description:
        'One balance per person: what each friend owes you (positive) or you owe them (negative), netted across every group and direct expense, with the per-group breakdown. Amounts are in major units.',
      inputSchema: z.object({
        person: z.string().optional().describe('Only this person (name or id).'),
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
        'Expenses you can see, newest first: yours, your groups’, and ones that involve you. Filter by month, group, person or category. Each has what you paid and your share.',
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
      description: 'Your groups, who is in each, and where you stand in each one.',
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
        'Everyone you can split with: your friends and the people in your groups, with their ids.',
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
        'Your friend code and link. Anyone who opens the link (or scans your QR in the app) is added as your friend.',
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
        'Adds an expense and splits it. By default it splits equally between you and `split_with`; give `exact_shares` to set some shares exactly (the rest is split equally, and everything must add up to the amount). In a group, everyone must be a member; outside a group, only friends.',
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
        'Records a repayment between you and one person: "i_paid" if you paid them, "they_paid" if they paid you. It only records it; no money moves.',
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
        'Deletes an expense you added, for everyone in it. It cannot be undone, so confirm with the person first. Get the id from list_expenses.',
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

  return server;
}
