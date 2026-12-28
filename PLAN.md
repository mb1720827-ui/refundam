# RefundAm

Log a failed bank transfer, keep the bank's tracking number, know the day you can escalate, and get the complaint letters written for you.

Goal: a working first version that opens in a browser, deployed to Vercel.

## Features

1. Log a failed transaction: bank, type, amount, date, reference.
2. Record when it was reported to the bank, and the tracking number.
3. See what to do next, and how many days are left before the CBN will take the complaint.
4. Get a letter for the bank and a letter for the CBN. Copy it or open it in email.
5. Add a reminder to a calendar for the day the case can be escalated.
6. Mark a case as refunded, reopen, edit or delete it.
7. Save a backup file and restore it.

## Screens

- Home: list of cases with total money still owed.
- New or edit case: one form.
- Case: next step, timeline, letters, reminder.
- Your details: name, phone, email, address, used in letters. Backup and restore.

## Tech stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Vitest. No server code, database or account.

## Checklist

- [x] 1. Project setup, builds and runs
- [x] 2. Rules, letters and calendar logic, with tests
- [x] 3. Saving on the device, with tests for damaged data
- [x] 4. Home, form, case and details screens
- [x] 5. Every main feature tested in a real browser, phone size
- [x] 6. README
- [ ] 7. Deployed to Vercel and checked live

## Rules used, and where they come from

- Report to the bank first and allow 2 weeks. Letter contents and the address: [CBN Complaint Lodgement](https://www.cbn.gov.ng/FinInc/FinLit/LodgeComplaint.html).
- Escalate early if the bank does not acknowledge within 3 days or gives no tracking number: [CBN How to Lodge a Complaint, 2022](https://www.cbn.gov.ng/Out/2022/CCD/CBN%20How%20to%20Lodge%20a%20Complaint.pdf).
- Refund limits, June 2020: own bank's ATM 24 hours, another bank's ATM 48 hours, POS or web 72 hours: [CBN press release](https://www.cbn.gov.ng/Out/2020/CCD/Press%20Release%20on%20Payment%20Channels.pdf).
- No official time limit was found for failed bank-to-bank transfers, so the app does not state one.

## Decisions

- Web app, not a WhatsApp bot: a bot needs paid business API access.
- Everything is stored in the browser. Bank details never reach a server, and there is nothing to sign in to. Cost: clearing the browser loses the cases, so there is a backup file.
- Reminders use the phone's calendar, because a website without a server cannot send its own.
- Letters come from fixed templates, not AI, so facts are never invented.
- Airtime and data refunds are left out: the 2026 CBN and NCC rules found were a draft.
- The account number belongs to each case, not to the profile, because many people use more than one bank.
- Design: one panel says what to do now. Yellow means tell the bank, blue means wait, red means go to the CBN, green means paid. The two-week calendar with crossed-off days is the one bold element; everything else stays plain.
- The user sends every letter. The app never sends anything.

## Needs Temi

- Sign in to Vercel. The app is ready to deploy, but no Vercel sign-in was found on this computer.
- Say yes to a new GitHub repository for the code, since Vercel deploys from it.
- Try it once on a real phone: the keyboard, the email button and the calendar file cannot be fully checked on a computer.
