/**
 * The guides, comparisons and lists at /blog/<slug>. One source for the pages, the sitemap and
 * /llms.txt. Rule: about other apps, state only what they are; never their prices or limits.
 */
export type Block = {
  h2: string;
  p?: string[];
  list?: string[];
  steps?: string[];
  table?: { head: string[]; rows: string[][] };
};
export type Article = {
  slug: string;
  kind: 'Guide' | 'Comparison' | 'List';
  title: string;
  description: string;
  h1: string;
  /** The answer, first. One or two sentences. */
  answer: string;
  updated: string;
  blocks: Block[];
  faq: { q: string; a: string }[];
};

const UPDATED = '2026-12-19';

export const ARTICLES: Article[] = [
  {
    slug: 'splitwise-alternative-india',
    kind: 'Comparison',
    title: 'Splitwise alternative for India: Sober Spend',
    description:
      'Looking for a Splitwise alternative in India? Sober Spend splits bills with friends, tracks your own spending, and settles up over UPI. Free.',
    h1: 'A Splitwise alternative built for India',
    answer:
      'Sober Spend splits bills with friends like Splitwise does, and also tracks your own month, works with UPI, and answers questions through Claude or ChatGPT. It is free on Android and the web.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Why people look for an alternative',
        list: [
          'They want their own spending and their shared bills in one place.',
          'They pay with UPI and want the app to fit that.',
          'They want fewer taps to add an expense.',
        ],
      },
      {
        h2: 'What Sober Spend does',
        list: [
          'Splits a bill equally or in exact shares, to the paisa.',
          'Groups for trips and flats; direct splits for one-off dinners.',
          'One balance per friend across every group.',
          'Your own spending by category, against a budget only you see.',
          'Scan a shop or friend’s UPI QR, pay in your UPI app, and the expense is recorded.',
          'Money you lend or borrow is recorded without counting as spending.',
        ],
      },
      {
        h2: 'How to switch',
        steps: [
          'Sign in with Google on Android or in your browser.',
          'Share your QR code with friends. Scanning it connects you.',
          'Add what each friend owes you today as one expense or payment, so balances start right.',
        ],
      },
    ],
    faq: [
      { q: 'Is Sober Spend free?', a: 'Yes. Sober Spend is free on Android and the web.' },
      {
        q: 'Do my friends need the app?',
        a: 'Yes, each person has an account. They can use the web app if they do not want to install anything.',
      },
      {
        q: 'Does it work on iPhone?',
        a: 'Use the web app in Safari. An iPhone app is planned.',
      },
    ],
  },
  {
    slug: 'sober-spend-vs-splitwise',
    kind: 'Comparison',
    title: 'Sober Spend vs Splitwise (2026)',
    description:
      'Sober Spend vs Splitwise: how they compare on bill splitting, personal budgets, UPI and AI. A plain side-by-side for India.',
    h1: 'Sober Spend vs Splitwise',
    answer:
      'Both split bills with friends. Splitwise is focused on shared expenses. Sober Spend also tracks your personal spending and budget, works with UPI, and connects to Claude and ChatGPT.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Side by side',
        table: {
          head: ['', 'Sober Spend', 'Splitwise'],
          rows: [
            ['Split bills with friends and groups', 'Yes', 'Yes'],
            ['One balance per person across groups', 'Yes', 'Yes'],
            ['Personal spending by category', 'Yes', 'Not its focus'],
            ['Private monthly budget', 'Yes', 'Not its focus'],
            ['Scan a UPI QR and pay', 'Yes, in your UPI app', 'Check their site'],
            ['Subscriptions and wishlist', 'Yes', 'Not its focus'],
            ['Ask Claude or ChatGPT about your tab', 'Yes', 'Check their site'],
            ['Platforms', 'Android, web', 'Android, iPhone, web'],
          ],
        },
      },
      {
        h2: 'Pick Splitwise if',
        list: [
          'You only need to split shared costs.',
          'You and your friends are on iPhone and want a native app.',
        ],
      },
      {
        h2: 'Pick Sober Spend if',
        list: [
          'You want your own month and your shared bills in one app.',
          'You pay with UPI.',
          'You want to ask an AI about your money.',
        ],
      },
    ],
    faq: [
      {
        q: 'Can I use both?',
        a: 'Yes. Many people try Sober Spend for a new trip or flat before moving everything.',
      },
    ],
  },
  {
    slug: 'expense-tracker-vs-bill-splitter',
    kind: 'Comparison',
    title: 'Expense tracker or bill splitter: which do you need?',
    description:
      'An expense tracker follows your own spending. A bill splitter follows what friends owe. Here is when you need each, and when you need both.',
    h1: 'Expense tracker or bill splitter?',
    answer:
      'An expense tracker shows where your money goes. A bill splitter shows who owes whom. If you share rent, trips or dinners, you need both, ideally in one app so a split counts only your share as spending.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'The difference',
        table: {
          head: ['', 'Expense tracker', 'Bill splitter'],
          rows: [
            ['Answers', 'Where did my money go?', 'Who owes whom?'],
            ['Counts', 'What you spent', 'What each person owes'],
            ['Used', 'Every day', 'When you share a cost'],
          ],
        },
      },
      {
        h2: 'Why two apps go wrong',
        p: [
          'You pay ₹3,600 for a dinner for three. Your tracker says you spent ₹3,600. You really spent ₹1,200; the rest is owed to you. In one app, only your share counts as spending.',
        ],
      },
    ],
    faq: [
      {
        q: 'Does Sober Spend do both?',
        a: 'Yes. Your share of a split counts toward your month, and the rest shows as owed to you.',
      },
    ],
  },
  {
    slug: 'best-expense-tracker-apps-india',
    kind: 'List',
    title: '10 best expense tracker apps in India (2026)',
    description:
      'The best expense tracker apps for India in 2026, from simple loggers to budgeting tools, with what each one is good for.',
    h1: '10 best expense tracker apps in India',
    answer:
      'For most people in India, pick by how you spend: Sober Spend if you also share costs with friends, Money Manager or Monefy for quick manual logging, Goodbudget or YNAB for strict budgeting. We make Sober Spend, so weigh that.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'The list',
        table: {
          head: ['App', 'Best for'],
          rows: [
            ['Sober Spend', 'Your own month plus splits with friends, UPI, AI'],
            ['Axio (earlier Walnut)', 'Tracking spending from bank SMS in India'],
            ['Money Manager (Realbyte)', 'Detailed manual tracking on Android'],
            ['Monefy', 'Fast one-tap logging'],
            ['Wallet by BudgetBakers', 'Budgets and reports'],
            ['Spendee', 'Budgets and shared wallets'],
            ['Goodbudget', 'Envelope budgeting'],
            ['YNAB', 'Zero-based budgeting'],
            ['Splitwise', 'Shared expenses only'],
            ['A spreadsheet', 'Full control, full effort'],
          ],
        },
      },
      {
        h2: 'How to choose',
        list: [
          'Count your taps: the app you open daily must be quick.',
          'If you split often, a tracker without splits will overcount your spending.',
          'Check where your data goes before you link anything.',
        ],
      },
    ],
    faq: [
      {
        q: 'Which free expense tracker is best in India?',
        a: 'If you share costs with friends, Sober Spend, which is free. For solo manual logging, Money Manager and Monefy are popular.',
      },
    ],
  },
  {
    slug: 'best-bill-splitting-apps',
    kind: 'List',
    title: '10 best bill splitting apps (2026)',
    description:
      'The best apps to split bills with friends, flatmates and trip groups in 2026, and what each one is best at.',
    h1: '10 best bill splitting apps',
    answer:
      'Splitwise, Tricount and Settle Up are the best-known group splitters. Sober Spend adds your own spending, UPI and AI on top. We make Sober Spend, so weigh that.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'The list',
        table: {
          head: ['App', 'Best for'],
          rows: [
            ['Sober Spend', 'Splits plus your own month, UPI, AI (India)'],
            ['Splitwise', 'The classic group splitter'],
            ['Tricount', 'Trips with friends'],
            ['Settle Up', 'Groups and multiple currencies'],
            ['Splid', 'Simple group splitting'],
            ['Spliit', 'Free, open-source, in the browser'],
            ['Kittysplit', 'One-off splits in the browser'],
            ['Cospend', 'People who run Nextcloud'],
            ['A shared spreadsheet', 'Groups that like formulas'],
            ['A notes app', 'Two people, small amounts'],
          ],
        },
      },
    ],
    faq: [
      {
        q: 'What is the best bill splitting app in India?',
        a: 'If you pay with UPI and also want to track your own spending, Sober Spend. For splitting only, Splitwise is the most widely used.',
      },
    ],
  },
  {
    slug: 'how-to-split-bills-with-friends',
    kind: 'Guide',
    title: 'How to split bills with friends (without the awkwardness)',
    description:
      'A simple way to split bills with friends: who pays, how to split fairly, and how to settle up over UPI without chasing anyone.',
    h1: 'How to split bills with friends',
    answer:
      'One person pays, everyone’s share goes into a shared app the same day, and you settle up over UPI when the total is worth it. Writing it down at once is what prevents the awkward part.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'The steps',
        steps: [
          'One person pays the bill.',
          'Add it at the table: amount, who was there, equal or exact shares.',
          'Let balances add up across the week or the trip.',
          'Settle once, over UPI, and record it.',
        ],
      },
      {
        h2: 'Equal or exact?',
        p: [
          'Split equally by default. Use exact shares when someone ordered much more, or skipped.',
        ],
      },
    ],
    faq: [
      {
        q: 'How do I split a bill that doesn’t divide evenly?',
        a: 'Give the extra paisa to one person. Sober Spend does this for you so shares always add up to the bill.',
      },
    ],
  },
  {
    slug: 'split-rent-with-flatmates',
    kind: 'Guide',
    title: 'How to split rent and bills with flatmates',
    description:
      'Split rent, electricity, Wi-Fi and groceries with flatmates fairly, and keep one running balance instead of monthly fights.',
    h1: 'How to split rent with flatmates',
    answer:
      'Make a group for the flat, add rent and each bill as it comes, and settle the running balance once a month. Rent can be split by room size with exact shares.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Set it up once',
        steps: [
          'Create a group for the flat and add everyone by QR code.',
          'Add rent each month, with exact shares if rooms differ.',
          'Add electricity, Wi-Fi, cook and groceries as they come.',
          'Settle the balance on the first of the month.',
        ],
      },
      {
        h2: 'Common splits',
        table: {
          head: ['Bill', 'Usual split'],
          rows: [
            ['Rent', 'By room size, or equal'],
            ['Electricity', 'Equal, or by AC use'],
            ['Wi-Fi, cook, maid', 'Equal'],
            ['Groceries', 'Equal among those who eat in'],
          ],
        },
      },
    ],
    faq: [
      {
        q: 'Who should pay the landlord?',
        a: 'One person pays and records it; the others’ shares show as owed to them until settled.',
      },
    ],
  },
  {
    slug: 'split-trip-expenses',
    kind: 'Guide',
    title: 'How to split trip expenses with friends',
    description:
      'Split a group trip’s costs fairly: stays, cabs, food and activities, with one balance per person at the end.',
    h1: 'How to split trip expenses',
    answer:
      'Create a group for the trip, add every cost on the day it happens with who was part of it, and settle once when you are back. Each person sees one number.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'During the trip',
        list: [
          'Whoever pays adds it right away.',
          'Only include people who were part of that cost.',
          'Scan the shop’s UPI QR to pay and record in one go.',
        ],
      },
      {
        h2: 'After the trip',
        p: ['Each person sees one balance. Pay it over UPI and record it, and the trip is closed.'],
      },
    ],
    faq: [
      {
        q: 'What if someone joins halfway?',
        a: 'Add them to the group. Only include them in the costs they shared.',
      },
    ],
  },
  {
    slug: 'track-upi-spending',
    kind: 'Guide',
    title: 'How to track your UPI spending',
    description:
      'UPI made paying instant, but it is easy to lose track. Here is how to see where your UPI money goes each month.',
    h1: 'How to track your UPI spending',
    answer:
      'Record each payment with a category when you make it. In Sober Spend, scan the UPI QR there, pay in your UPI app, and the expense is already on your month.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Why UPI spending is hard to see',
        p: [
          'Small payments add up, and UPI apps show a list of payments, not a month by category.',
        ],
      },
      {
        h2: 'How it works in Sober Spend',
        steps: [
          'Scan the shop’s UPI QR in Sober Spend.',
          'Check the amount and category, and save.',
          'Pay in your UPI app. The expense is on your month.',
        ],
      },
    ],
    faq: [
      {
        q: 'Does Sober Spend read my SMS or bank account?',
        a: 'No. It records what you add or scan.',
      },
    ],
  },
  {
    slug: 'track-subscriptions',
    kind: 'Guide',
    title: 'How to track your subscriptions in India',
    description:
      'Netflix, gym, phone plan, cloud storage: see what your subscriptions cost a month and what renews next.',
    h1: 'How to track your subscriptions',
    answer:
      'List every subscription once with its price and renewal date. Sober Spend shows the monthly total and asks you to confirm each renewal when it comes due.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Find them all',
        list: [
          'Streaming: video and music.',
          'Phone and internet plans.',
          'Gym and classes.',
          'Cloud storage and apps.',
        ],
      },
      {
        h2: 'Then',
        steps: [
          'Add each with its price and whether it renews monthly or yearly.',
          'Check the monthly total.',
          'Cancel the one you would not buy again today.',
        ],
      },
    ],
    faq: [
      {
        q: 'Can friends see my subscriptions?',
        a: 'No. Only you, and the AI apps you connect, can see them.',
      },
    ],
  },
  {
    slug: 'ask-chatgpt-or-claude-about-your-spending',
    kind: 'Guide',
    title: 'Ask ChatGPT or Claude about your spending',
    description:
      'Connect Sober Spend to ChatGPT or Claude and ask who owes you, where your month went, or add expenses by chat.',
    h1: 'Ask ChatGPT or Claude about your spending',
    answer:
      'Add the Sober Spend connector in Claude or ChatGPT, approve access, and ask in plain words. It reads your tab and can add expenses, with your permission.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Connect it',
        steps: [
          'Open Claude or ChatGPT settings and add a custom connector.',
          'Use the address https://soberspend.taohq.org/mcp',
          'Sign in with Google and approve.',
        ],
      },
      {
        h2: 'Things to ask',
        list: [
          'Who owes me, and how much?',
          'Where did my money go this month?',
          'Am I on budget? What renews this week?',
          'Add ₹840 for groceries, split with Riya.',
          'What did the Goa trip cost me?',
        ],
      },
      {
        h2: 'Your plan too',
        p: [
          'It can read and change your budget, wishlist and subscriptions. Friends never see them.',
        ],
      },
    ],
    faq: [
      {
        q: 'Can the AI delete my expenses?',
        a: 'Only expenses you added, and it must ask you first.',
      },
    ],
  },
  {
    slug: 'settle-up-over-upi',
    kind: 'Guide',
    title: 'How to settle up with friends over UPI',
    description:
      'Settle what you owe a friend over UPI and keep the record straight, in a few taps.',
    h1: 'How to settle up over UPI',
    answer:
      'Open the friend in Sober Spend, tap Settle up, and pay in your UPI app. The payment is recorded and the balance drops to zero.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Steps',
        steps: [
          'Open the person and tap Settle up.',
          'The amount you owe is filled in.',
          'Pick your UPI app and pay.',
          'Confirm, and the balance is settled.',
        ],
      },
    ],
    faq: [
      {
        q: 'What if the payment failed?',
        a: 'UPI apps do not report back, so delete the recorded payment and try again.',
      },
    ],
  },
  {
    slug: 'lend-money-to-friends',
    kind: 'Guide',
    title: 'How to keep track of money you lend friends',
    description:
      'Record money you lend or borrow so nobody forgets, without it counting as spending.',
    h1: 'How to keep track of money you lend',
    answer:
      'Record it as money you gave, not as an expense. It shows as owed to you, and your monthly spending stays correct.',
    updated: UPDATED,
    blocks: [
      {
        h2: 'Why not an expense?',
        p: [
          'A loan is not spending. Recording it as an expense makes your month look worse than it is.',
        ],
      },
      {
        h2: 'Steps',
        steps: [
          'Tap Add, then Gave.',
          'Pick the friend and the amount.',
          'Add a note like “Cab home”.',
        ],
      },
    ],
    faq: [
      {
        q: 'I already saved a loan as an expense. Can I fix it?',
        a: 'Yes. Open it and turn it into money given. Balances stay the same.',
      },
    ],
  },
];

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
