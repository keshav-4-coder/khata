# Khata

A digital credit ledger (udhaar khata) for small shops in Nepal.

**[Try it live](https://khata-theta-gules.vercel.app)**: press “Try the demo shop” for a sample shop of your own.

Many neighbourhood shops sell on credit and track it in a paper notebook. Pages get lost, totals are added by hand, and it is hard to see whose debt is oldest. Khata records sales, credit, payments and stock together, and shows who to remind first.

![Today screen](docs/today.png)

| Customer ledger | New sale |
| --- | --- |
| ![Customer ledger](docs/customer.png) | ![New sale](docs/sale.png) |

## Features

- Sales paid in full, in part, or fully on credit
- A running ledger for each customer, with optional credit limits
- Debt age, with payments applied to the oldest credit first
- Reminders in Nepali or English, sent from the shopkeeper's own WhatsApp or SMS
- Stock that goes down with each sale, and low-stock warnings
- Daily reports and a CSV export
- Separate, private data for every shop
- Layouts for phone and desktop
- Optional live demo, where each visitor gets a separate sample shop for a day

## Built with

Next.js 16 (App Router), React 19, TypeScript, Node.js, PostgreSQL 16, Prisma 7, Tailwind CSS 4 and Zod.

## Run it

You need Node.js 20.19 or newer, and Docker (or your own PostgreSQL).

1. Install packages: `npm install`
2. Copy `.env.example` to `.env`
3. Start the database: `docker compose up -d`
4. Create the tables: `npm run db:deploy`
5. Add demo data: `npm run db:seed`
6. Start the app: `npm run dev`, then open http://localhost:3000

Demo login: `demo@khata.local` / `demo-khata`

Without Docker, create the databases `khata` and `khata_test` yourself and put their addresses in `.env`.

## Test it

```
npm run test:setup
npm test
```

The tests use a real PostgreSQL database, because the locking they check cannot be tested with a mock. They erase `khata_test` each time.

## Put it online

Vercel and Neon both have free plans that are enough for a demo.

1. [Import this repository](https://vercel.com/new/import?s=https://github.com/keshav-4-coder/khata) into Vercel. Add the environment variable `DEMO_MODE` with the value `1`, then deploy. This first build stops with "No database yet".
2. In the Vercel project, open **Storage**, create a **Neon** database and connect it to the project.
3. Open **Deployments** and redeploy. The build creates the tables by itself.

With `DEMO_MODE` set to `1`, the sign-in page offers "Try the demo shop". Leave it out for a real shop. Do not run `db:seed` on a live site, because its password is published above.

## How it is organised

```
prisma/           schema, migrations, demo data
src/app/          pages, and API routes under app/api
src/components/   forms, dialogs, navigation, chart
src/server/       business rules and database access (server only)
src/lib/          pure functions: money, dates, debt age, validation
tests/            unit and database tests
```

A write goes: form, API route (login and origin check, Zod validation), function in `src/server`, database. Pages are server components that read through `src/server` directly.

## Design decisions

**Money is stored as integers.** Amounts are in paisa and quantities in thousandths of a unit, so floating-point errors cannot reach a balance.

**The balance is calculated, not stored.** It is the sum of ledger entries, so it cannot disagree with them. Entries are never edited or deleted. Mistakes are cancelled and stay visible.

**A sale is one transaction.** Stock, sale and ledger entry are saved together or not at all.

**Simultaneous sales are safe.** The customer row is locked (`SELECT ... FOR UPDATE`) while the credit limit is checked. Stock is reduced only if enough remains, in the same SQL statement.

**Retries are safe.** Each sale or ledger entry carries a request ID with a unique constraint, so pressing Save twice on a slow connection records it once.

**Demo visitors are kept apart.** Each one gets a new shop with a password nobody can enter. Demo shops are deleted after a day, and at most 60 are made per hour.

**Security.** Passwords are hashed with bcrypt. Session tokens are stored as hashes and can be revoked. Repeated failed logins are paused for 15 minutes. Every query is limited to the signed-in shop.

## Known limits

- One login per shop; no staff accounts or password reset
- Needs an internet connection; no offline mode
- Failed logins are limited per email, not per IP address
- Customer balances are calculated on each page load. This suits a neighbourhood shop; thousands of customers would need pagination and aggregation in SQL

