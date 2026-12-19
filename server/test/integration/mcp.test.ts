import { createMcpHandler } from '@modelcontextprotocol/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { sql } from '../../server/db/client';
import { loadLedger } from '../../server/lib/ledger';
import { ledgerServer } from '../../server/lib/mcp-tools';
import { seeder } from '../seed';

/**
 * The AI connector's tools, called the way an AI app calls them (a JSON-RPC `tools/call` over
 * the stateless HTTP handler), minus the OAuth layer in front. They must keep every rule the
 * app's API keeps, and answer in the app's own words when something is refused.
 */
const seed = seeder();
let asha: string, bina: string, chirag: string, dev: string;
let trip: string;

beforeAll(async () => {
  asha = await seed.person('Asha Rao');
  bina = await seed.person('Bina Shah');
  chirag = await seed.person('Chirag Iyer');
  dev = await seed.person('Dev Menon');
  await seed.friends(asha, bina);
  trip = await seed.group('Goa trip', asha, [asha, chirag]);
});

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

type Answer = { text: string; isError: boolean };

async function callTool(me: string, name: string, args: Record<string, unknown>): Promise<Answer> {
  const handler = createMcpHandler(() => ledgerServer(me), { maxSubscriptions: 0 });
  const res = await handler.fetch(
    new Request('http://localhost/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-06-18',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    }),
  );
  const body = await res.text();
  const data = body.split('\n').find((line) => line.startsWith('data: '));
  const message = JSON.parse(data ? data.slice(6) : body) as {
    result?: { content: { text: string }[]; isError?: boolean };
    error?: { message: string };
  };
  if (!message.result) throw new Error(`MCP call failed: ${message.error?.message ?? body}`);
  return { text: message.result.content[0]?.text ?? '', isError: message.result.isError === true };
}

const json = (answer: Answer) => {
  expect(answer.isError).toBe(false);
  return JSON.parse(answer.text) as Record<string, unknown>;
};

describe('the AI connector', () => {
  it('adds an expense with a friend named by first name, in major units', async () => {
    const added = json(
      await callTool(asha, 'add_expense', {
        description: 'Chai',
        amount: 99.99,
        category: 'food',
        split_with: ['bina'],
      }),
    );
    expect(added).toMatchObject({
      added: 'Chai',
      amount: 99.99,
      paid_by: 'you',
      split: [
        { who: 'you', share: 50 },
        { who: 'Bina Shah', share: 49.99 },
      ],
    });
    const stored = (await loadLedger(bina)).expenses.find((e) => e.id === added.id);
    expect(stored?.splits.reduce((s, x) => s + x.shareMinor, 0)).toBe(9999);
  });

  it('will not split with someone you are not connected to, by name or by id', async () => {
    const byName = await callTool(asha, 'add_expense', {
      amount: 10,
      category: 'food',
      split_with: ['Dev'],
    });
    expect(byName).toEqual({
      isError: true,
      text: 'No one called "Dev" is among your friends or groups.',
    });
    const byId = await callTool(asha, 'add_expense', {
      amount: 10,
      category: 'food',
      split_with: [dev],
    });
    // A stranger's id is as unknown to the connector as their name.
    expect(byId).toEqual({
      isError: true,
      text: `No one called "${dev}" is among your friends or groups.`,
    });
    expect((await loadLedger(dev)).expenses).toEqual([]);
  });

  it('refuses amounts with more than two decimal places instead of rounding money', async () => {
    const answer = await callTool(asha, 'add_expense', {
      amount: 10.005,
      category: 'food',
      split_with: ['Bina'],
    });
    expect(answer).toEqual({ isError: true, text: 'Use at most two decimal places.' });
  });

  it('keeps group expenses to group members', async () => {
    const answer = await callTool(asha, 'add_expense', {
      amount: 30,
      category: 'travel',
      split_with: ['Bina'],
      group: 'goa',
    });
    expect(answer).toEqual({ isError: true, text: 'Everyone in the split must be in the group.' });
    const ok = json(
      await callTool(asha, 'add_expense', {
        amount: 30,
        category: 'travel',
        split_with: ['Chirag'],
        group: 'goa',
      }),
    );
    expect(ok.group).toBe('Goa trip');
    expect(
      (await loadLedger(chirag)).expenses.some((e) => e.id === ok.id && e.groupId === trip),
    ).toBe(true);
  });

  it('only lets the person who added an expense delete it', async () => {
    const added = json(
      await callTool(asha, 'add_expense', { amount: 12, category: 'fun', split_with: ['Bina'] }),
    );
    expect(await callTool(bina, 'delete_expense', { expense_id: added.id })).toEqual({
      isError: true,
      text: 'Only the person who added it can delete it.',
    });
    expect(json(await callTool(asha, 'delete_expense', { expense_id: added.id }))).toEqual({
      deleted: 'Fun',
      amount: 12,
    });
  });

  it('will not settle up with a stranger', async () => {
    expect(
      await callTool(asha, 'settle_up', { person: dev, amount: 5, direction: 'i_paid' }),
    ).toEqual({ isError: true, text: `No one called "${dev}" is among your friends or groups.` });
    expect((await loadLedger(dev)).settlements).toEqual([]);
  });

  it('reports balances that match the ledger, one per person', async () => {
    const answer = json(await callTool(chirag, 'get_balances', {}));
    const people = answer.people as { id: string; balance: number }[];
    // Chirag can see Asha (shared group) but not Bina or Dev.
    expect(people.map((p) => p.id)).toEqual([asha]);
    expect(answer.net).toBe(people[0]?.balance);
  });

  it('says what the app is, without reading the ledger', async () => {
    const about = json(await callTool(dev, 'about_sober_spend', {}));
    expect(about).toMatchObject({
      name: 'Sober Spend',
      tagline: 'All your money, yours and shared.',
    });
    expect(JSON.stringify(about)).not.toContain('Dev Menon');
  });

  it('turns a loan saved as an expense into a payment, keeping the balance', async () => {
    const before = json(await callTool(asha, 'get_balances', { person: 'bina' })).net;
    const loan = json(
      await callTool(asha, 'add_expense', {
        description: 'Lent for the cab',
        amount: 300,
        category: 'other',
        split_with: ['bina'],
        include_me: false,
      }),
    );
    expect(await callTool(bina, 'expense_to_payment', { expense_id: loan.id })).toEqual({
      isError: true,
      text: 'Only the person who added it can change it.',
    });
    expect(json(await callTool(asha, 'expense_to_payment', { expense_id: loan.id }))).toEqual({
      changed_to_payment: 'Lent for the cab',
      from: 'you',
      to: 'Bina Shah',
      amount: 300,
    });
    expect(json(await callTool(asha, 'get_balances', { person: 'bina' })).net).toBe(
      (before as number) + 300,
    );
    const paid = json(await callTool(bina, 'list_payments', { person: 'asha' }));
    expect(paid.payments).toContainEqual(
      expect.objectContaining({
        from: 'Asha Rao',
        to: 'you',
        amount: 300,
        note: 'Lent for the cab',
      }),
    );
    expect((await loadLedger(asha)).expenses.some((e) => e.id === loan.id)).toBe(false);
  });
});
