# RefundAm

Live: https://refundam.vercel.app

Debited but not credited? RefundAm counts the days your bank has to fix a failed payment, then writes your complaint to the Central Bank of Nigeria (CBN).

- Log a failed transfer, POS, web or ATM payment.
- Keep the bank's tracking number and see the next step.
- Copy or email a letter to the bank, then to the CBN.
- Add a calendar reminder for the day you can go to the CBN.
- Save and restore a backup file.

Everything is stored in your browser. There is no account and no server code. Clearing the browser deletes your cases, so save a backup.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Check it

```bash
npx vitest run
npx tsc --noEmit
npx eslint
npx next build
```

The CBN rules it follows, with links, are in [PLAN.md](PLAN.md). RefundAm is not part of the CBN or any bank.
