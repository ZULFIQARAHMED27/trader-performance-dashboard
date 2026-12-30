# Trader Performance Dashboard

**A dashboard that tells a trading coach which student to speak to first, and what to ask them.**

[Live demo](https://zulfiqarahmed27.github.io/trader-performance-dashboard/) · [How it works, in plain English](docs/HOW-IT-WORKS.md) · [Product page](https://www.hypernovaglobal.com/trader-dashboards)

![Coach view: a headline naming the trader to speak to first, four group figures and the list of traders with flags](docs/images/coach-view.png)

> **This is a working prototype on sample data.** Every name, trade and figure in the demo is made up. It has no paying customers yet, and it doesn't connect to brokers yet.

## The problem

In the year to March 2026, **87.7% of individual traders in India's equity derivatives market lost money** after costs, with combined net losses of ₹91,685 crore ([SEBI, August 2026](https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1787233506209.pdf)).

Some of them turn to a coach or an academy for help. But a coach with 100 students can't read 100 trade histories every week. So the students who most need a conversation, such as those breaking their risk rules or sliding into a deep loss, are easy to miss until they give up.

## Who it's for

| | Trading coaches and academies | Small prop desks |
|---|---|---|
| **What they need to decide** | Who to speak to this week, and which lessons are working | Who is taking too much risk |
| **What they get** | A ranked call list and results for each setup they teach | Limit breaks and drawdown for every trader |

It's deliberately **not** for individual traders. They already have good trading journals to choose from. The gap is for the person responsible for a whole group.

## What it does

- **Ranks who to speak to first**, with the facts behind each flag and a question to open the conversation.
- **Puts a figure on broken rules**: what trades over the risk limit made or lost, next to trades within it.
- **Shows each trader's results** by setup, time of day and habit, with drawdown and risk on every trade.
- **Adapts to the coach's own rules.** Change the group name, risk limit or flag levels and everything updates.
- **Works with real trades.** Import a CSV for one trader or a whole group. The file is read in the browser and never uploaded.

![Trader view: headline result, six key figures and a running total chart with drawdown shaded](docs/images/trader-view.png)

## The options I weighed

| Option | For | Against | Decision |
|---|---|---|---|
| Recommend an existing journal | Nothing to build | Carries another company's brand. TradeZella, for example, needs [a paid plan for both coach and student](https://www.tradezella.com/mentor-mode), at [$59 a month for the coach and from $35 for each student](https://www.tradezella.com/blog/tradezella-pricing) (checked December 2026) | No |
| Sell a journal to individual traders | Large market | Crowded, and hard to stand out | No |
| Sell signals or strategy advice | High demand | Heavily regulated, and it profits from the behaviour that loses people money | No |
| **White-label dashboard for coaches** | One sale reaches a whole group, and the coach's brand stays in front | Smaller market, and each coach needs setting up | **Yes** |

Three product decisions followed:

1. **Lead with an action, not a chart.** The first thing on the screen is a name. The charts are there to back it up.
2. **Report on the past only.** No signals, price targets or trade ideas. That keeps the product honest, and is meant to keep it clear of investment advice rules. A lawyer should confirm this before launch.
3. **Start with file import, not broker connections.** It works with any broker and tests whether coaches want this before paying for live data.

## The business model

The coach pays a one-time setup fee and a monthly fee. Students pay nothing.

At [current prices](https://www.hypernovaglobal.com/trader-dashboards#pricing), an academy with 250 students pays ₹12,000 a month, which is **₹48 per student**, plus ₹90,000 for setup.

## How I'd measure success

These are targets for a pilot, not results.

| Question | Measure | Target |
|---|---|---|
| Does anyone want it? | Serious enquiries from coaches in the first two months | 2 to 3 |
| Do coaches use it? | Coaches opening the call list every week | 4 in 5 |
| Can they trust it? | Net profit matching the broker's contract notes | Every trade checked |
| Does it change behaviour? | Share of trades over the risk limit, before and after 8 weeks | Down by a quarter |

Student profit is left out on purpose. Markets move it far more than a dashboard can, so it would be a misleading way to judge the product.

## Risks

| Risk | What I'd do about it |
|---|---|
| Too few coaches will pay | Test with a small founding group before building more |
| Numbers don't match the broker | Check every trade against contract notes during the pilot |
| A flag is wrong or unfair | Show the facts behind every flag, let the coach set the limits, and suggest a question rather than a verdict |
| Students' financial data leaks | Read-only access, separate storage for each client, and deletion when a client leaves |
| It drifts into giving advice | Keep "past trades only" as a fixed rule for every new feature |

## Rollout plan

1. **Now: prototype.** Sample data and CSV import, to show coaches and collect feedback.
2. **Pilot, 4 to 8 weeks.** One coach and 5 to 10 students. Check the numbers, then measure use.
3. **First paying groups.** Sign-in, secure storage and one broker connection.
4. **Scale.** More brokers, weekly summary emails and alerts.

**The decision point:** if coaches in the pilot don't open the call list weekly, I'd stop and find out why before building stage 3.

## What it doesn't do yet

- No sign-in or saved data. Closing the tab clears anything you import.
- No broker connections. Net profit has to be in the file, already after charges.
- One account size for the whole group.
- The flags show patterns, not causes. [The explainer covers what that means](docs/HOW-IT-WORKS.md#what-the-numbers-cant-tell-you).

## Under the hood

A static website built with React, TypeScript, Tailwind CSS and Vite. There is no server, so there is nowhere for trade data to go. The calculations are in [`src/lib`](src/lib), apart from the screens, and covered by automated tests that run on every change.

```bash
npm install
npm run dev     # open the dashboard on your computer
npm test        # check the calculations
npm run build   # make the version for hosting
```

Needs Node.js 22 or later.

## About

Built by **Zulfiqar Syed**, founder of [HyperNova](https://www.hypernovaglobal.com) ([LinkedIn](https://www.linkedin.com/in/zulfiqarsyed27/)). I set the product direction, audience, pricing and boundaries, and used Claude, an AI assistant, to build it.

This dashboard reports on past trades only. It is not investment advice, and past results do not predict future results.

© 2026 Zulfiqar Syed. All rights reserved. You're welcome to read the code and run it to evaluate it. Please ask before using it in anything else.
