# Book Club Notes

Full-stack book club app: browse books, watch a shared intro video, and keep notes pinned to video moments.

**Stack:** React (Vite) · Node.js / Express · MongoDB Atlas (free) · Vercel (free)

**Live demo:** https://the-book-club-notes.vercel.app

## Current status

| Area | Status |
| --- | --- |
| Books list + All/Fiction/Nonfiction filter | Done |
| Book detail | Done |
| Notes CRUD + validation JSON errors | Done |
| Unknown book / note IDs rejected with 404 JSON | Done |
| Automated API + UI tests | Done (`npm test`) |
| Video play / pause / seek + resume position (resumes after a browser refresh or server restart + refresh; in-app navigation and fresh visits start at 0:00) | Done |
| Pin notes to video time + click-to-seek | Done |
| Edit note keeps original `pinTime` | Done |
| Mobile + loading + clear errors | Done |
| No sign-in (one demo reader) | Done |
| Vercel deploy | Done |
| AI summary bonus (stream ≤5 bullets, 10/day) | Done |
| Docker Compose bonus | Done |

## Prerequisites

- [Git](https://git-scm.com/)
- Node.js 18+ (20.x recommended) — check with `node -v`
- MongoDB, either:
  - **Local** MongoDB on `127.0.0.1:27017` (needed for `npm test`), or
  - a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) M0 cluster (required for Vercel)
- Optional: a free [Groq](https://console.groq.com) API key for the AI summary
- Optional: [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the Compose setup

## Setup (local)

### 1. Clone and install

```bash
git clone https://github.com/Priyank-a-a/the-book-club-notes.git book-club-notes
cd book-club-notes
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Start MongoDB

Pick one:

```bash
# macOS (Homebrew)
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# or any OS with Docker
docker run -d --name book-club-mongo -p 27017:27017 mongo:7
```

Or skip this step and use Atlas (see [Atlas tips](#atlas-free-tips)).

### 3. Configure environment

```bash
cp .env.example .env
```

`.env` lives in the project root and is git-ignored. Variables:

| Name | Required | Default / example | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/book-club-notes` | Local or Atlas connection string; keep `book-club-notes` as the DB name |
| `PORT` | No | `4000` | Local API port |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | CORS allowlist (comma-separate several) |
| `SAMPLE_VIDEO_URL` | No | `/videos/intro.mp4` | Shared intro video for every book |
| `GROQ_API_KEY` | For Summarise | — | Groq key; server-side only, never exposed to the browser |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Groq model (the old `llama-3.1-8b-instant` is no longer on the free tier) |
| `SUMMARY_DAILY_LIMIT` | No | `10` | Summaries allowed per UTC day |

Leave `VITE_API_BASE_URL` unset so the browser calls same-origin `/api`.

### 4. Seed the five books

```bash
npm run seed
```

Safe to run more than once — it never duplicates or wipes books. (The API also auto-seeds an empty database on first request.)

### Atlas (free) tips

1. Create an **M0** cluster.
2. **Database Access** → add a user + password.
3. **Network Access** → allow your IP, or `0.0.0.0/0` for demos/Vercel.
4. Connect → Drivers → copy the URI into `.env` as `MONGODB_URI`.
5. Put the database name in the path: `...mongodb.net/book-club-notes?retryWrites=true&w=majority`.
6. URL-encode special characters in the password (`@`, `#`, `/`, …).

## Run locally

```bash
npm run dev
```

Starts the API (port 4000, auto-restarts on change) and the Vite client (port 5173) together.

| URL | Purpose |
| --- | --- |
| http://localhost:5173 | React UI (Vite proxies `/api` to port 4000) |
| http://localhost:4000/api/health | API health + Mongo ping |
| http://localhost:4000/api/books | Book list |

## Test

```bash
npm test
```

Runs the API suite (`node --test`, **needs local MongoDB on 127.0.0.1:27017**; uses throwaway `book-club-notes-test*` databases and a fake Groq stream) and the UI suite (Vitest + React Testing Library in jsdom). Run either alone with `npm test --prefix server` or `npm test --prefix client`.

**Coverage:** `npm run test:coverage` regenerates both reports (committed to the repo). Open `server/coverage/index.html` and `client/coverage/index.html` in a browser for line-by-line detail; `coverage-summary.json` and `lcov.info` sit alongside for tooling.

| Suite | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| API (`server/coverage`, c8) | 88.33% | 77.24% | 90.32% | 88.33% |
| UI (`client/coverage`, Vitest v8) | 95.12% | 88.74% | 88.57% | 95.12% |

All tested scenarios, edge cases, and breakages found during exploratory testing are listed in [`test-scenarios.csv`](test-scenarios.csv).

### Manual check: unknown book IDs are rejected

Every book route returns `404 {"error":"Unknown book ID","message":"No book exists with that ID."}` for both a malformed ID and a well-formed ID that does not exist. Automated coverage lives in `server/test/books.test.js`, `notes.test.js` and `summarise.test.js`. To check by hand (swap `BASE` for the live URL to test production):

```bash
BASE=http://localhost:4000/api
MISSING=000000000000000000000000   # valid ObjectId format, no such book

curl -i $BASE/books/abc                                   # malformed ID → 404
curl -i $BASE/books/$MISSING                              # missing book → 404
curl -i -X POST  -H 'Content-Type: application/json' -d '{"text":"hi"}' $BASE/books/$MISSING/notes
curl -i -X PATCH -H 'Content-Type: application/json' -d '{"text":"hi"}' $BASE/books/$MISSING/notes/$MISSING
curl -i -X DELETE $BASE/books/$MISSING/notes/$MISSING
curl -i -X PUT   -H 'Content-Type: application/json' -d '{"position":5}' $BASE/books/$MISSING/position
curl -i -X POST  $BASE/books/$MISSING/summarise
```

An unknown **note** ID on a real book returns `404 "Unknown note ID"`. In the UI, open http://localhost:5173/books/abc — you should see **Book not found** with a retry button.

## Shared sample video

Every book uses:

`client/public/videos/intro.mp4` → `/videos/intro.mp4`

Replace it with your assignment sample:

```bash
cp "/path/to/your-video.mp4" client/public/videos/intro.mp4
```

Then hard-refresh. To rewrite stored URLs after changing `SAMPLE_VIDEO_URL`:

```bash
npm run update:video-url --prefix server
```

## Deploy on Vercel (free)

### 1. Push to GitHub

Create a GitHub repo and push this project (grant the reviewer access if the repo is private).

### 2. Import in Vercel

- In [Vercel](https://vercel.com) → **Add New → Project** → import the GitHub repo.
- Framework preset can be **Other**; install / build / output are already set in `vercel.json`.
- If Vercel says the project name is taken, change only the **project name** — avoid options that create a *new copy* of the repo, or Vercel will watch the copy instead of the repo you push to.

### 3. Environment variables (Project → Settings → Environment Variables)

| Name | Value |
| --- | --- |
| `MONGODB_URI` | Atlas connection string (required) |
| `GROQ_API_KEY` | Groq key (needed for Summarise) |
| `GROQ_MODEL` | `openai/gpt-oss-20b` (optional; this is the default) |
| `SUMMARY_DAILY_LIMIT` | `10` (optional) |
| `SAMPLE_VIDEO_URL` | `/videos/intro.mp4` (optional; this is the default) |
| `CLIENT_ORIGIN` | Your Vercel URL, e.g. `https://your-app.vercel.app` (comma-separate several). Only these origins, localhost:5173 and the current deployment's `VERCEL_URL` pass CORS. |

Do **not** commit `.env`.

### 4. Deploy

Every push to `main` deploys automatically. After changing env vars, redeploy (**Deployments → ⋯ → Redeploy**) so they take effect.

On first API request the app **auto-seeds** five books if the database is empty. Seeding upserts on title + author (backed by a unique index), so several serverless instances cold-starting at once cannot insert duplicates.

**Cleaning up duplicates from older deploys.** Earlier versions could seed the shelf twice when two cold starts raced. To merge the copies (notes are combined, the furthest video position is kept, then the unique index is built), run against your Atlas database — dry run first, then apply:

```bash
MONGODB_URI="<atlas uri>" npm run dedupe:books --prefix server            # report only
MONGODB_URI="<atlas uri>" npm run dedupe:books --prefix server -- --apply # merge + build unique index
```

A `MONGODB_URI` set on the command line takes priority over `.env`.

### 5. Smoke-check the live URL

- `/` — five books + filters
- Open a book — video play/pause/seek, notes, pins
- **Summarise** on a book with notes — bullets stream in
- `/api/health` — should report Mongo ping OK

## Bonus: AI summary

On a book page, **Summarise** sends that book’s notes to Groq from the **server** and streams up to 5 bullets. With no notes, the model is skipped. Cap: 10 summaries/day (demo reader), tracked in MongoDB; failed attempts don't use up the quota.

Set `GROQ_API_KEY` in `.env` (local) or Vercel env vars (production).

## Bonus: Docker Compose

```bash
docker compose up --build
```

- App: http://localhost:8080
- API: http://localhost:4000
- MongoDB: localhost:27017

One `docker compose up` starts web (nginx) + API + database. Compose reads `GROQ_API_KEY` from the root `.env`; after adding it, run `docker compose up -d --force-recreate api`. Mongo logging `Connection not authenticating` is informational (local Mongo runs without a password).

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `querySrv ENOTFOUND _mongodb._tcp.CLUSTER.mongodb.net` | `MONGODB_URI` still contains the example placeholder — paste your real Atlas URI. |
| UI: "The server hit a problem" on the shelf | API can't reach Mongo; open `/api/health` for the exact error. Check Atlas Network Access allows `0.0.0.0/0`. |
| Summarise: "upstream 404" | `GROQ_MODEL` names a model Groq no longer serves — use `openai/gpt-oss-20b`. |
| Summarise: "not configured (missing GROQ_API_KEY)" | Add the key to `.env` / Vercel and restart / redeploy. |
| Books appear twice | Run the dedupe script in [Deploy → 4](#4-deploy). |
| `npm test` hangs or fails to connect | Start local MongoDB on 127.0.0.1:27017. |
| Vercel never deploys new commits | Vercel is connected to a different repo — check **Settings → Git**. |

## Project layout

```
book-club-notes/
  api/index.js              # Vercel serverless → Express
  client/                   # React (Vite) + public/videos + UI tests
  server/                   # Express + Mongoose + seed/dedupe scripts + API tests
  ai-logs/                  # AI session notes / exports
  docker-compose.yml        # web + API + Mongo
  Dockerfile.api, Dockerfile.web
  test-scenarios.csv        # tested scenarios + findings
  vercel.json
  .env.example
```

## Known limitations

- Free **Vercel cold starts** and Atlas spin-up can make the first request after idle slower; the UI shows loading states.
- AI summary needs `GROQ_API_KEY`; without it, Summarise returns a clear server error.
- Seed is idempotent: it does not wipe existing books.
- One shared demo reader (no accounts / auth), as required.

## AI usage

AI agents (Cursor) were used. See [`ai-logs/README.md`](ai-logs/README.md) for:

- where to put unedited chat/session exports
- one concrete AI mistake (broken remote MP4 URL → 403) and how manual testing caught it

## Reviewer checklist

1. Clone → `npm install` (root, server, client) → start MongoDB → `cp .env.example .env` → `npm run seed` → `npm run dev`
2. `npm test`
3. Open the live Vercel URL and exercise books, notes, video resume, pinned seeks, unknown IDs (`/books/abc`), and Summarise
4. Optional: `docker compose up --build`
