# Curated Stash

Save resources, then sort and find them by category, tag, search and sort order.

- `frontend/`: Vite + React, deployed to **Netlify**
- `backend/`: Cloudflare Worker + **D1**

## Local dev

```bash
npm run install:all
cp backend/.dev.vars.example backend/.dev.vars   # then set your own ADMIN_TOKEN in it
cd backend && npm run db:migrate                 # creates the table in the local D1
npm run dev:backend    # http://localhost:8787
npm run dev:frontend   # http://localhost:5173
```

To add, edit or delete resources, click **Unlock** in the app and enter your `ADMIN_TOKEN`.
`.dev.vars` is gitignored. Never commit it.

## Deploy

**Backend (Cloudflare)**
```bash
cd backend
npx wrangler login
npx wrangler d1 create curated-list        # copy database_id into wrangler.jsonc
npm run db:migrate:remote                  # creates the table in the real D1
npx wrangler secret put ADMIN_TOKEN        # your production admin key
npm run deploy
```
Then set `ALLOWED_ORIGIN` in `wrangler.jsonc` to your Netlify URL and run `npm run deploy` again.

**Frontend (Netlify)**: import the repo (`netlify.toml` already sets base `frontend`), and add env var
`VITE_API_URL` = your worker URL (no trailing slash).

## API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/resources?q=&category=&tag=&sort=newest\|oldest\|az\|za\|category` | public |
| GET | `/api/categories` | counts per category |
| POST / PUT / DELETE | `/api/resources[/:id]` | `Authorization: Bearer <ADMIN_TOKEN>` |
