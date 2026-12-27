# Daynest

Personal day planner built with Next.js, React and private Vercel Blob storage. Includes automatic scheduling, a calendar, focus sessions, daily habits and personal logs.

## Development

Use Node.js 22 or 24. Run `npm install`, set `BLOB_READ_WRITE_TOKEN` in `.env.local` for a private development Blob store, then run `npm run dev`. Run `npm run build` to check the production build.

## Data and access

Each browser creates a separate workspace. After saving your first change, copy your private sync key in Settings and store it securely. Anyone with the key can read and edit this workspace. Use the same key on a second device to reopen the saved plan. Export a JSON backup before clearing browser data.

Deploy with the Next.js preset and attach a private Vercel Blob store. Keep credentials out of source control.
