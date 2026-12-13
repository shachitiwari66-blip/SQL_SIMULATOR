# SQL Office Simulator

Practise SQL as if it is your first job at NovaMart, a made-up online shop.
Everything runs in the browser. It is free: no server database, no paid services.

## Run it on your laptop
You need [Node.js](https://nodejs.org) (version 22 or newer).

```
cd C:\Users\Adira\Desktop\sql-office-simulator
npm install
npm run dev
```
Then open http://localhost:3000. Press `Ctrl+C` in the terminal to stop.

`npm test` checks the data, the answer checker and every ticket.

## Put it online for free (Vercel)
1. Create a free account at https://vercel.com.
2. In this folder run `npx vercel` and accept the default answers.
3. Run `npx vercel --prod` to get your public link.

Vercel's free "Hobby" plan is for personal, non-commercial use.

## Good to know
- Progress is saved in the student's own browser. A different browser or cleared data starts over.
- The login screen is part of the story, not real security.
