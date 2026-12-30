# Gym PT

A mobile-first web app for a personal trainer and their clients, built from the
[PT App design](https://www.figma.com/design/lpg7OknsCy9pQKr1OBHLKk/PT-App?node-id=19-899), page "Iteration 2, green".

- **Trainer**: today's sessions, clients, plans, schedule, messages, notifications, payments.
- **Client**: today's workout with sets and a rest timer, plan, progress, check-ins, coach, booking, membership.

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the tests. `npm run build` checks types and writes a static site to `dist/`, which any static host can serve.

## What is real and what is not

There is no server yet. Both sides share one set of sample data, kept in the browser's storage, so what the
client does shows up for the trainer in the same browser. "Today" is fixed at 30 December 2026, 09:40, to match
the sample data (`src/dates.ts`). The first screen picks a side in place of signing in. Inside the app,
tap your picture at the top right of Today to switch between trainer and client, or to restore the sample data.

Still to be connected: accounts, syncing between devices, video calls, filming exercises and card payments.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/App.tsx` | Routes and the first screen |
| `src/trainer/`, `src/client/` | The screens of each side |
| `src/Chat.tsx`, `src/Booking.tsx` | Screens both sides use |
| `src/store.ts` | All data and every action that changes it |
| `src/logic.ts`, `src/dates.ts` | Rules without any interface: clashes, plan weeks, dates |
| `src/data.ts` | Exercises and sample data |
| `src/ui.tsx`, `src/styles.css` | Shared components and design tokens |
