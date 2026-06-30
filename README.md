# 💶 Loan Refinance Tracker

A tiny, **zero-dependency** local dashboard that watches euro-area consumer-loan
interest rates and tells you the **exact rate at which refinancing your loan
starts to pay off** — so you know the precise number to hold out for.

It pulls the official **ECB benchmark** (the average rate banks charge
households for new consumer loans, updated monthly) and compares it against
your loan's terms, accounting for the early-repayment fee.

![dashboard](docs/screenshot.png)

## Why

A lower advertised rate doesn't automatically mean refinancing is worth it.
On a small or nearly-paid-off loan, the early-repayment penalty can eat the
entire benefit. This tool does the annuity math for you and answers one
question plainly: **"At what rate should I actually switch?"**

## Features

- 🎯 **Target rate** — solves for the rate a new loan must beat to save you at
  least the amount you choose (and the plain break-even rate).
- 📈 **Live ECB data** — monthly consumer-loan benchmark for 19 euro-area
  markets, selectable in the sidebar.
- 🧮 **Full loan model** — remaining balance, interest left, monthly payment,
  and net savings, all recalculated live as you edit.
- 💾 **Private** — runs entirely on your machine. Your loan details are saved
  only in your own browser (localStorage); nothing is sent anywhere except the
  public, anonymous ECB data request.
- 🪶 **No dependencies** — just Node's built-ins. Nothing to `npm install`.

## Requirements

- [Node.js](https://nodejs.org) **18 or newer** (uses the built-in `fetch`).

## Run it

```bash
git clone https://github.com/<your-username>/loan-refinance-tracker.git
cd loan-refinance-tracker
npm start
```

Then open **http://localhost:4321**. That's it.

> Want a different port? `PORT=8080 npm start`

Enter your loan on the **Your loan** page, pick your country in the sidebar, and
the **Overview** page shows your target rate and verdict.

## How it works

- **Market figure.** No public feed quotes the personal rate a lender would
  offer *you* — consumer-loan pricing is individual. This uses the ECB's
  official benchmark: the average *annualised agreed rate* (AAR/NDER) banks in
  the selected country charge households for new consumption loans. Treat it as
  "what the market costs right now," not a personal quote.
- **The target rate.** The app finds the interest rate at which a new loan
  covering your remaining balance **plus the early-repayment penalty** would
  cost less than finishing your current loan. *Break-even* = €0 savings; the
  headline *"go get it"* rate = your chosen savings target.
- **Nominal vs APR.** The benchmark is a nominal-style rate, so it's compared to
  your nominal rate. Any real offer's true cost is its own APR — compare that.
- **CORS.** The ECB API sends no CORS header, so the included Node server
  proxies the request; the browser never calls the ECB directly.

Data source: [ECB Data Portal](https://data.ecb.europa.eu/), MIR statistics
(`MIR/M.<country>.B.A2B.A.R.A.2250.EUR.N`).

## ⚠️ Disclaimer

This is an educational estimate built on a standard annuity model and a
national-average benchmark — **not financial advice**. Always confirm any
decision against the actual loan offer and terms. Early-repayment rules and
fees vary by country and contract.

## License

[MIT](LICENSE)
