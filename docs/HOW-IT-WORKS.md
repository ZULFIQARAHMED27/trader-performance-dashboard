# How it works, in plain English

No trading or coding knowledge needed.

## The idea in one minute

A trader's broker keeps a list of every trade. The dashboard takes that list for each student and does three things:

1. **Adds it up** into a few numbers that show how the student is really doing.
2. **Checks it against the coach's rules**, such as "never risk more than 1.5% of your account on one trade".
3. **Ranks the students** so the coach knows who to speak to first.

There is no AI making judgements here. Every flag comes from a rule the coach can see and change, so it can always be explained to a student.

## The numbers, with a worked example

Take a trader with four trades, after charges: **+₹1,000, −₹600, −₹300, +₹800**.

| Number | What it means | In the example |
|---|---|---|
| **Net profit** | Everything won minus everything lost | ₹900 |
| **Win rate** | Share of trades that made money | 2 of 4, so 50% |
| **Average win and loss** | The size of a typical win and a typical loss | ₹900 and ₹450 |
| **Profit factor** | Rupees won for every rupee lost. Above 1 is profitable | 1,800 ÷ 900 = 2.0 |
| **Drawdown** | How far the running total falls from its highest point | From ₹1,000 down to ₹100, so ₹900 |
| **Risk per trade** | Share of the account the trader stood to lose if the trade went wrong | Recorded by the trader |

**Win rate alone can mislead.** Someone can win 7 trades in 10 and still lose money if their losses are much bigger than their wins. That's why profit factor sits beside it.

Drawdown is measured from the start of the period you choose, so it can change when you switch from 30 days to 6 months.

## The three flags

| Flag | Raised when | Starting level |
|---|---|---|
| **Risk** | Too many trades went over the risk limit | More than 15% of trades over 1.5% |
| **Drawdown** | The trader is well below their last high | More than 3% of the account |
| **Quiet** | They have stopped trading | More than 7 days since the last trade |

The starting levels are sensible guesses, not research findings. A coach should set their own under **Rules**.

The call list puts whoever has the most flags first. If two traders tie, the one in the deeper drawdown comes first.

## About the sample data

The demo has eight invented traders and about six months of invented trades. The same group appears every time, with dates that always end today.

**The sample is built so that breaking the rules costs money.** The generator gives trades a lower chance of winning when they break the risk limit or follow two losses in a row. So when the demo shows those habits losing money, that is an assumption, not a discovery. Only real trades from a pilot could show whether it's true.

## What the numbers can't tell you

- **Patterns aren't causes.** If trades over the limit lost money, the extra risk may not be the reason. A trader might take bigger risks on days that were already going badly.
- **Bigger trades make bigger totals.** Trades over the limit are larger, so their wins and losses are both larger.
- **Small numbers mislead.** Two winning trades is a 100% win rate and means very little. The trade count is always shown for this reason.
- **Mistake tags lean towards losses.** People are more likely to call a trade a mistake after it loses.
- **The data is only as good as the file.** The dashboard trusts the profit and risk figures it is given.

## Importing your own trades

Use a CSV file, which any spreadsheet can save. Three columns are needed and the rest are optional.

| Column | Needed? | Example |
|---|---|---|
| `date` | Yes | 2026-03-10 |
| `symbol` | Yes | NIFTY |
| `net_pnl` | Yes | -1800 (after charges, in rupees) |
| `trader` | No | Asha |
| `setup` | No | Pullback to VWAP |
| `risk_pct` | No | 1.2 |
| `hour` | No | 9 (0 to 23) |
| `mistake` | No | Moved stop |
| `note` | No | Held past the plan |

If a row has a problem, the dashboard tells you which line and leaves it out. It never guesses. A missing risk figure is treated as unknown, not as zero.

The file is read inside your browser. It isn't sent anywhere, and it's gone when you close the tab.

## Words used in the demo

- **Setup:** a named trading pattern that a coach teaches.
- **Prop desk:** a firm whose traders trade with the firm's money.
- **White-label:** the client's name and logo go on it, not the maker's.
- **NIFTY and BANKNIFTY:** two of India's main share indexes.
- **VWAP:** the average price of the day, weighted by how much was traded.
