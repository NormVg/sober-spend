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

const BASE: Article[] = [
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

/** The longer part of each guide: worked examples, mistakes, and more questions. */
const MORE: Record<string, { blocks: Block[]; faq?: { q: string; a: string }[] }> = {
  'splitwise-alternative-india': {
    blocks: [
      {
        h2: 'Tracking in the same taps as paying',
        p: [
          'Most trackers fail because you have to write things down after you pay. In Sober Spend you scan the shop’s UPI QR, check the amount and kind, save, and your UPI app opens to take your PIN. That is about the same taps as paying directly, and the expense is already recorded.',
        ],
      },
      {
        h2: 'A week in Sober Spend',
        p: [
          'Monday, you buy groceries for ₹840 and split them with your flatmate. ₹420 counts as your spending; ₹420 shows as owed to you.',
          'Wednesday, you pay ₹180 for chai and snacks at a stall by scanning its UPI QR in Sober Spend. The expense is saved as Food, and your UPI app opens to pay.',
          'Saturday, dinner with three friends comes to ₹3,600. You add it at the table, split equally. Each friend now owes you ₹900.',
          'By Sunday, the People tab shows one number per friend, and your month shows what you actually spent: your shares, not the full bills you paid.',
        ],
      },
      {
        h2: 'What stays private',
        list: [
          'Friends see only the expenses and payments between you.',
          'Your budget, subscriptions and wishlist are visible only to you, and to AI apps you choose to connect.',
          'Friends see your name and photo, never your email.',
        ],
      },
      {
        h2: 'What it does not do yet',
        list: [
          'There is no iPhone app yet. iPhone users can use the web app in Safari.',
          'It does not read your bank SMS or link to your bank account. You add or scan what you spend.',
          'Currencies are Indian rupee and US dollar, chosen once for the whole app.',
        ],
      },
    ],
    faq: [
      {
        q: 'Can I import my Splitwise history?',
        a: 'Not automatically. Add each friend’s current balance as one expense or payment, and start fresh from there.',
      },
      {
        q: 'Is my data safe?',
        a: 'You sign in with Google, so Sober Spend never sees your password. Friends see only what you share with them.',
      },
    ],
  },
  'sober-spend-vs-splitwise': {
    blocks: [
      {
        h2: 'Tracking in the same taps as paying',
        p: [
          'Most trackers fail because you have to write things down after you pay. In Sober Spend you scan the shop’s UPI QR, check the amount and kind, save, and your UPI app opens to take your PIN. That is about the same taps as paying directly, and the expense is already recorded.',
        ],
      },
      {
        h2: 'The real difference: whose money comes first',
        p: [
          'A bill splitter starts from the group: who paid, who owes. Your own month is not its job.',
          'Sober Spend starts from you. Every expense, shared or not, lands on your month by category. Splitting is there when you share something, and your share is what counts as your spending.',
        ],
      },
      {
        h2: 'Same dinner, two views',
        p: [
          'You pay ₹3,600 for dinner with Aman and Riya. In a group splitter, the record is: Aman and Riya owe you ₹1,200 each.',
          'In Sober Spend, the same record also adds ₹1,200 of Food to your month, against your budget. One entry answers both “who owes me?” and “where did my money go?”.',
        ],
      },
      {
        h2: 'Paying back',
        p: [
          'In Sober Spend, Settle up fills in what you owe and hands the payment to your UPI app. The payment is recorded when you confirm it, and the balance goes to zero.',
        ],
      },
    ],
    faq: [
      {
        q: 'Which one is better for a trip?',
        a: 'Both handle group trips. Pick Sober Spend if you also want the trip to show on your own monthly spending.',
      },
    ],
  },
  'expense-tracker-vs-bill-splitter': {
    blocks: [
      {
        h2: 'Tracking in the same taps as paying',
        p: [
          'Most trackers fail because you have to write things down after you pay. In Sober Spend you scan the shop’s UPI QR, check the amount and kind, save, and your UPI app opens to take your PIN. That is about the same taps as paying directly, and the expense is already recorded.',
        ],
      },
      {
        h2: 'Who needs which',
        table: {
          head: ['You…', 'You need'],
          rows: [
            ['Live alone and rarely split', 'An expense tracker'],
            ['Go on one group trip a year', 'A bill splitter for that trip'],
            ['Share a flat, or eat out with friends weekly', 'Both, in one app'],
            ['Lend money to friends often', 'Both, plus a way to record loans'],
          ],
        },
      },
      {
        h2: 'Three mistakes that break your numbers',
        list: [
          'Counting the full bill you paid as your spending, when most of it is owed back.',
          'Counting a friend paying you back as income.',
          'Counting money you lent as an expense. A loan is not spending.',
        ],
      },
      {
        h2: 'How Sober Spend handles each',
        list: [
          'Splits: only your share counts toward your month.',
          'Paybacks: recorded as payments, which change balances, not spending.',
          'Loans: recorded as money you gave, owed to you, outside your spending.',
        ],
      },
    ],
  },
  'best-expense-tracker-apps-india': {
    blocks: [
      {
        h2: 'Tracking in the same taps as paying',
        p: [
          'Most trackers fail because you have to write things down after you pay. In Sober Spend you scan the shop’s UPI QR, check the amount and kind, save, and your UPI app opens to take your PIN. That is about the same taps as paying directly, and the expense is already recorded.',
        ],
      },
      {
        h2: 'What we looked for',
        list: [
          'Speed: how many taps it takes to add one expense.',
          'Fit for India: rupees, UPI, and how people here actually pay.',
          'Honest numbers: whether shared bills inflate your spending.',
          'Privacy: what the app reads, and who else sees it.',
        ],
      },
      {
        h2: 'Manual or automatic?',
        p: [
          'Some trackers read bank SMS and fill in spending for you. Others, like Sober Spend, record what you add or scan.',
          'Automatic tracking saves typing but needs access to your messages, and can miss cash and split bills. Manual tracking takes a few seconds per expense, and you stay aware of each one.',
        ],
      },
      {
        h2: 'If you share costs',
        p: [
          'Most trackers count what left your account. If you paid for a group dinner, that overstates your month. An app with splits built in counts only your share.',
        ],
      },
    ],
    faq: [
      {
        q: 'Do I need an app at all?',
        a: 'A spreadsheet works if you keep it up. Apps win on speed: adding an expense at the moment you pay is what keeps the record complete.',
      },
    ],
  },
  'best-bill-splitting-apps': {
    blocks: [
      {
        h2: 'What matters in a bill splitter',
        list: [
          'Unequal splits: someone skipped dessert, someone ordered more.',
          'One balance per person across every group you share.',
          'Settling up easily, ideally with the way you already pay.',
          'Your friends will actually use it: free and quick to join.',
        ],
      },
      {
        h2: 'Apps vs a spreadsheet',
        p: [
          'A shared sheet works for one trip with careful people. It breaks when one person forgets an entry, or when balances run across several groups. Apps keep one running number per person for you.',
        ],
      },
      {
        h2: 'Where Sober Spend fits',
        p: [
          'Use it if you are in India, pay with UPI, and also want to see your own month. Friends join by scanning your QR code.',
        ],
      },
    ],
  },
  'how-to-split-bills-with-friends': {
    blocks: [
      {
        h2: 'A worked example',
        p: [
          'Dinner for four is ₹2,750. Split equally, that is ₹687.50 each. Sober Spend works in paise, so the shares add up to exactly ₹2,750, with any leftover paisa going to one person.',
          'If Kabir only had a drink worth ₹250, use exact shares: Kabir ₹250, and the other three ₹833.33, ₹833.33 and ₹833.34.',
        ],
      },
      {
        h2: 'Rules that keep friendships intact',
        list: [
          'Write it down the same day. Memory gets generous in your own favour.',
          'Agree on equal by default; exact shares only when the gap is large.',
          'Settle when the balance is worth a payment, not after every coffee.',
          'Whoever paid adds it, so nobody adds the same bill twice.',
        ],
      },
      {
        h2: 'Tips, taxes and service charge',
        p: [
          'Add the final amount you paid, including tax and tip. Split it the same way as the food.',
        ],
      },
    ],
    faq: [
      {
        q: 'What if a friend never settles?',
        a: 'Their balance stays visible to both of you. One clear number is easier to bring up than a list of old bills.',
      },
    ],
  },
  'split-rent-with-flatmates': {
    blocks: [
      {
        h2: 'Splitting rent by room size',
        p: [
          'Rent is ₹45,000 for three rooms of 150, 120 and 120 square feet. Total area is 390. The big room pays 150 ÷ 390 of the rent, ₹17,308; the two others pay ₹13,846 each.',
          'Add the rent as one expense with these exact shares.',
        ],
      },
      {
        h2: 'The deposit',
        p: [
          'Record the security deposit as money each flatmate gave the person who paid the landlord. It shows as owed, not as spending, until it comes back.',
        ],
      },
      {
        h2: 'When someone moves out',
        steps: [
          'Settle their balance first.',
          'Return their share of the deposit, and record it as a payment.',
          'Add the new flatmate to the group by QR code.',
        ],
      },
    ],
    faq: [
      {
        q: 'Should groceries go in the same group?',
        a: 'Yes, if you share them. Leave out people who do not eat in, using exact shares or by unticking them.',
      },
    ],
  },
  'split-trip-expenses': {
    blocks: [
      {
        h2: 'A three-day Goa trip',
        table: {
          head: ['Cost', 'Paid by', 'Split between'],
          rows: [
            ['Villa, ₹18,000', 'You', 'All four'],
            ['Scooters, ₹2,400', 'Aman', 'All four'],
            ['Dinner at the shack, ₹3,600', 'You', 'You, Aman, Riya'],
            ['Parasailing, ₹4,000', 'Riya', 'Riya, Kabir'],
          ],
        },
        p: [
          'At the end, each person sees one balance. Nobody needs to work out who owes whom across twelve bills.',
        ],
      },
      {
        h2: 'Before you leave',
        list: [
          'Create the group and have everyone scan its QR code.',
          'Decide whether shared transport and stays split equally.',
          'If one person books everything, add each booking as it is paid.',
        ],
      },
      {
        h2: 'Cash on the trip',
        p: [
          'Add cash payments like any other expense. The app records who paid; it does not need to know how.',
        ],
      },
    ],
  },
  'track-upi-spending': {
    blocks: [
      {
        h2: 'Tracking in the same taps as paying',
        p: [
          'Most trackers fail because you have to write things down after you pay. In Sober Spend you scan the shop’s UPI QR, check the amount and kind, save, and your UPI app opens to take your PIN. That is about the same taps as paying directly, and the expense is already recorded.',
        ],
      },
      {
        h2: 'Where UPI money usually goes',
        list: [
          'Food: tea stalls, delivery, restaurants.',
          'Travel: autos, cabs, metro top-ups.',
          'Shopping: small stores, online orders.',
          'Bills: phone, electricity, rent.',
        ],
        p: ['Payments under ₹200 are easy to forget and add up fastest.'],
      },
      {
        h2: 'Set a budget you can see',
        p: [
          'Set a monthly budget in Sober Spend. Your month shows what you spent by category and what is left. The budget is private: friends never see it.',
        ],
      },
      {
        h2: 'Review once a week',
        steps: [
          'Open your month on Sunday.',
          'Look at the biggest category.',
          'Pick one thing to cut next week.',
        ],
      },
    ],
    faq: [
      {
        q: 'Which UPI apps work with it?',
        a: 'On Android, Sober Spend hands the payment to the UPI app you choose from those installed on your phone.',
      },
    ],
  },
  'track-subscriptions': {
    blocks: [
      {
        h2: 'Renewals become expenses',
        p: [
          'When a subscription renews, it is added to your month as an expense, so your spending stays complete without typing it again.',
        ],
      },
      {
        h2: 'Shared plans',
        p: [
          'If you share a family plan, link the subscription to a group. Each renewal is split with the group like any other expense.',
        ],
      },
    ],
  },
  'ask-chatgpt-or-claude-about-your-spending': {
    blocks: [
      {
        h2: 'What it can do',
        list: [
          'Read balances, expenses, payments, groups and people.',
          'Add expenses and record payments.',
          'Read and change your budget, wishlist and subscriptions.',
          'Delete only expenses you added, after asking you.',
        ],
      },
      {
        h2: 'How access works',
        p: [
          'The connector uses sign-in with Google and your approval. You choose read-only access, or read and write. You can remove it any time in Claude or ChatGPT settings.',
        ],
      },
      {
        h2: 'It does not move money',
        p: ['The connector records what you tell it. It does not send payments.'],
      },
    ],
  },
  'settle-up-over-upi': {
    blocks: [
      {
        h2: 'Paying back part of it',
        p: [
          'Change the amount before you pay. The balance drops by what you paid, and the rest stays owed.',
        ],
      },
      {
        h2: 'When a friend pays you',
        p: ['Record it as a payment you got. Their balance with you goes down by that amount.'],
      },
      {
        h2: 'Why the app asks you to confirm',
        p: [
          'UPI apps do not tell other apps whether a payment went through. So Sober Spend records the payment, and you delete it if the payment failed.',
        ],
      },
    ],
  },
  'lend-money-to-friends': {
    blocks: [
      {
        h2: 'Loan or split?',
        table: {
          head: ['Situation', 'Record it as'],
          rows: [
            ['You paid for a dinner you also ate', 'An expense, split'],
            ['You sent a friend ₹2,000 for their rent', 'Money you gave'],
            ['A friend paid you back', 'A payment you got'],
            ['You paid a friend’s cab home', 'Money you gave'],
          ],
        },
      },
      {
        h2: 'Getting it back',
        p: [
          'The friend’s balance shows what they owe across loans and shared bills. When they pay you, record it and the balance goes down.',
        ],
      },
    ],
  },
};

export const ARTICLES: Article[] = BASE.map((a) => {
  const m = MORE[a.slug];
  return m ? { ...a, blocks: [...a.blocks, ...m.blocks], faq: [...a.faq, ...(m.faq ?? [])] } : a;
});

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
