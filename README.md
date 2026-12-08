# Reelroom (working name)

A social platform for film and series lovers. People log what they watch, and they also **do things together**: watch in sync and drop reactions, run clubs, argue about ratings and talk about episodes without spoilers.

This repo is the starter codebase. A clickable prototype of the full vision is in `prototype/index.html`: open it in a browser, no setup needed. It covers some features this codebase doesn't have yet.

## Quick start

Requires Node.js 20 or newer.

```bash
cp .env.example .env
npx auth secret      # writes AUTH_SECRET into .env.local; copy it into .env if you prefer one file
npm install          # also runs `prisma generate`
npm run setup        # creates the SQLite database and loads sample data
npm run dev          # http://localhost:3000
```

**Signing in locally:** go to /signin and enter any email. With no email service configured, the sign-in link is printed in the terminal running `npm run dev`; open it and choose your @handle. The seeded people (Ananya, Rohan, Meera, Kabir, Zoya, Arjun) are sample content to follow; they have no email, so nobody can sign in as them.

To turn on real emails, add a Resend key. For Google sign-in, add a Google OAuth client ID and secret (see `.env.example`).

To search and import any film or series beyond the ten seeded ones, add a TMDB read token to `.env` (see *Film data* below).

Other commands: `npm run db:studio` to browse the database, `npm run db:seed` to reset the sample data, `npm run typecheck`, `npm run build`.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript | Server-rendered pages plus API routes in one project |
| Data | Prisma 6 with a driver adapter (no Rust engine) | Typed queries; same setup Prisma 7 uses by default |
| Database | SQLite locally, Postgres in production | No setup to start; one-line switch later |
| Validation | Zod on every API input | Bad input gets a 400, never reaches the database |
| Styling | Plain CSS with design tokens (`src/app/globals.css`) | Easy to read; move to Tailwind or CSS modules if you prefer |

## What's built

| Feature | Where it lives |
| --- | --- |
| Feed of your circle's logs, likes, live rooms, club deadlines | `src/app/page.tsx` |
| Logging films and episodes: rating, review, rewatch, cinema (ticket stub) | `src/components/LogDialog.tsx`, `POST /api/logs` |
| Title pages: friends' ratings, reviews, reaction timeline | `src/app/title/[slug]/page.tsx`, `src/lib/insights.ts` |
| **Watch rooms**: shared clock, host controls, reactions, chat | `src/components/WatchRoom.tsx`, `/api/rooms/*` |
| **Reaction timeline**: every reaction from every room, binned across the runtime | `reactionTimeline()` in `src/lib/insights.ts` |
| **Spoiler-safe episode threads**: locked until you log the episode, enforced on the server | `/api/episodes/[id]/posts`, `src/components/EpisodeList.tsx` |
| **Defend your rating** debates: vote, then argue your side | `src/components/DebateCard.tsx`, `/api/debates/*` |
| **Clubs**: weekly pick, discussion, members-only posting, club ranking | `src/app/clubs/*`, `/api/clubs/*` |
| Profile: stats, top four, ticket stubs, taste match, follow button | `src/app/u/[handle]/page.tsx` |
| **Accounts**: sign in with Google or an email link, choose a @handle, edit profile and top four | `src/auth.ts`, `src/app/signin`, `src/app/welcome`, `src/app/settings`, `PATCH /api/me` |
| Following: follow/unfollow, followers and following pages | `POST /api/users/[handle]/follow`, `src/app/u/[handle]/followers` |
| Watchlist (titles leave it when you log them) and title hearts | `POST /api/watchlist`, `POST /api/titles/[id]/like`, `src/app/u/[handle]/watchlist` |
| Diary by month, with a series' same-day episodes grouped into one row | `src/app/u/[handle]/diary/page.tsx` |
| Review pages with likes and comments; edit or delete your own logs | `src/app/review/[id]`, `/api/comments`, `PATCH`/`DELETE /api/logs/[id]` |
| Title stats: half-star rating chart, average, logged-by and watchlist counts | `src/components/RatingHistogram.tsx` |
| **Lists**: ranked or unranked, public or private, notes, likes, comments; private lists are invisible (404) to others | `src/app/list/*`, `/api/lists/*`, `src/lib/lists.ts` |
| **Notifications**: follows, likes and comments on your reviews and lists, and replies; bell with unread count | `src/lib/notify.ts`, `src/app/notifications` |
| Popular this week and popular lists | `src/app/discover/page.tsx` |
| Header search finds people by name or @handle | `GET /api/search`, `src/components/Search.tsx` |
| Feed collapses a friend's same-day episode binge into one entry | `src/app/page.tsx` |
| **Live rooms**: Server-Sent Events with polling fallback; invite link and "Invite friends" (people you follow); host controls send one update per drag | `src/lib/roomBus.ts`, `/api/rooms/[id]/stream`, `/api/rooms/[id]/invite` |
| **Episode rooms**: series rooms are per episode, each with its own reaction timeline (episode picker on the title page) | `POST /api/rooms`, `src/components/EpisodePicker.tsx` |
| **Create clubs**: owner sets the weekly pick and discussion time; members notified; times shown in each viewer's own time zone | `/clubs/new`, `/api/clubs`, `/api/clubs/[slug]/picks`, `src/components/LocalTime.tsx` |
| **Debates from reviews**: "Defend your rating" from your own review; title pages show all debates | `POST /api/debates`, `src/lib/debates.ts` |
| **Rate limits** on every write (per person, e.g. 10 room messages per 10 s, 10 comments a minute) | `src/lib/rateLimit.ts` |
| **Head-to-head ranking**: "which would you rather rewatch?" between two titles you've logged; Elo scores; public ranking page | `/api/duel`, `src/lib/elo.ts`, `/u/[handle]/ranking` |
| **Group pick**: choose friends you follow; up to 3 titles none of you has logged, with reasons (watchlists, ratings) | `/api/group-pick`, `src/components/PlayGames.tsx` |
| **Regional cinema hubs**: Malayalam, Tamil, Telugu, Hindi, Bengali, Kannada, Marathi, Assamese, Punjabi, Gujarati, Odia; with a TMDB token, a "More to discover" shelf adds films nobody has logged | `/hub/[slug]`, `src/lib/languages.ts` |
| Un-tick episodes (this and later ones; reviewed episodes are protected) | `DELETE /api/episodes/[id]/watched` |
| Daily puzzles schedule themselves from logged titles when none is written for the day | `src/lib/puzzles.ts` |
| **Filmography badges**: progress through each director's films (Started / Halfway there / Completist, with "next up"); filmographies cached from TMDB for 30 days, at most 5 fetched per profile view; without TMDB, "N films logged" | `src/lib/badges.ts`, `src/components/Badges.tsx` |
| **Yearly recap**: page plus a 1080×1920 story image (next/og, Big Shoulders font bundled), with download | `/u/[handle]/recap/[year]`, `src/lib/recap.ts` |
| **Letterboxd import**: upload the export ZIP; films matched (catalogue, then TMDB) a batch at a time with progress; unsure matches go to a manual pick; re-importing never duplicates; imports stay out of feeds | `src/lib/letterboxd.ts` (reading + matching), `src/lib/importer.ts`, `/api/import/*`, `/settings/import` |
| **Daily puzzle**: the answer stays on the server until the round ends | `/api/puzzle`, `src/components/Puzzle.tsx` |
| Search and TMDB import | `/api/titles/*`, `src/lib/tmdb.ts` |
| **Your data**: download everything as a zip (full JSON plus a diary CSV); delete your account by typing your handle (everything you made goes; clubs you own pass to the longest-standing member) | `src/lib/account.ts`, `GET /api/me/export`, `DELETE /api/me`, `src/components/AccountData.tsx` |
| **Privacy policy and terms** (drafts written for India's DPDP Act; 18+ only, confirmed at sign-up). Fill in `src/lib/legal.ts` and get a legal review before launch | `src/app/privacy`, `src/app/terms`, `src/lib/legal.ts` |

## How the pieces fit

```
src/
  app/                 pages (server components) and api/ route handlers
  components/          client components: dialogs, buttons, room, timeline, threads
  lib/
    db.ts              Prisma client and the SQLite adapter
    session.ts         who the current user is (reads the Auth.js session)
    api.ts             route() wrapper: errors and validation become clean JSON
    insights.ts        reaction timeline, series progress, taste match
    rooms.ts           the watch room's shared-clock maths
    tmdb.ts            TMDB search and import
prisma/
  schema.prisma        data model (read this first)
  seed.ts              sample data
prototype/index.html   clickable prototype of the full vision
```

**Watch rooms.** Nobody streams video through us. Everyone watches on their own service, and the room keeps a shared clock: `positionSec` at `clockAt`, plus `playing`. The server stamps each reaction with the room's time (clients can't fake it), and those stamps feed the reaction timeline: per title for films, **per episode** for series. Updates are **live via Server-Sent Events**: each room page holds a connection to `/api/rooms/[id]/stream`, and `src/lib/roomBus.ts` pushes every reaction, chat line and clock change to everyone in that room (tested: under 0.1 s). If the stream can't connect, the page falls back to polling every 2 seconds.

**Hosting note (important).** `roomBus.ts` keeps live connections in one server's memory, and `src/lib/rateLimit.ts` keeps rate-limit counts there too. That's right for **one always-on server: Railway, Render or a VPS**. On Vercel, or with several servers, swap `roomBus.ts` for Pusher/Ably (or Redis pub/sub) and `rateLimit.ts` for Upstash; nothing else changes.

**Spoiler lock.** `seriesProgress()` finds the furthest episode a user has logged, and `isUnlocked()` compares against it. The episode-posts API returns 403 for anything past that point, so the lock holds even if someone calls the API directly.

**Letterboxd import notes.** The export has no TMDB ids, only names and years, so films are matched by year (within one year) and title, word by word: numbers and short words must match exactly, so "The Kissing Booth 3" never merges into "The Kissing Booth 2". Anything uncertain goes to a manual pick. Films marked watched without a diary date become `undated` logs, shown in the diary under "Date unknown". Uploads are capped at 5 MB, and decompression stops once 20 MB of real data has been written, whatever sizes the ZIP claims. Tested against a real 281-film export with TMDB stubbed; **the first run against the real TMDB API is still to be done** (needs `TMDB_READ_TOKEN`).

## Before real users: production checklist

1. **Auth.** Done in Phase 1: Auth.js v5 (pinned to 5.0.0-beta.32; the v5 line is still labelled beta on npm) with Google and email magic links, database sessions, and a same-origin check on every write. Before launch: set `AUTH_SECRET`, a verified sending domain in Resend, and Google's production redirect URI.
2. **Postgres.** Change `provider` to `"postgresql"` in `schema.prisma`, install `@prisma/adapter-pg` and swap the adapter in `db.ts`. Then use `prisma migrate dev` instead of `db push`. Neon or Supabase both have free tiers.
3. **Security.**
   - Add CSRF protection, or SameSite=strict cookies, once auth uses cookies.
   - Rate limits are in (`src/lib/rateLimit.ts`), counted in memory: move them to Upstash when you run more than one server.
   - Set a max request body size.
   - Add a content security policy.
   - Every write route already checks who you are and validates input. Room playback control and club posting also check permissions.
4. **Moderation.** Add reporting, blocking and a mod queue before opening clubs and threads to strangers.
5. **Film data licence.** TMDB requires attribution, and commercial use needs their approval. Read their API terms before launch.
6. **Real-time rooms** are done (SSE). Keep to one server, or swap `roomBus.ts` as described above.
7. **Hosting.** Vercel or Railway for the app, a managed database, and Sentry for errors.

## Roadmap (everything in the prototype is now built)

- **Profile photo uploads** (pick a storage service: S3, Cloudflare R2 or UploadThing).
- **Email and push notifications** for invites, club picks and replies (in-app ones exist).
- **Moderation**: reporting, blocking and a review queue before clubs and threads open to strangers.
- **"Add to list" from title pages**, and a per-list search.
- **Mobile app**: the REST API under `src/app/api` is ready for a React Native client.
- **First real runs** of everything TMDB-backed (import matching, hubs' "More to discover", badges), which were tested with a stand-in here.

## Sample data

The seed creates 6 users, 10 real titles (2 of them series, with episodes), logs and reviews, 3 debates, 3 clubs, two weeks of puzzles, and about 2,600 reactions spread across past rooms so every timeline has a shape. All people and their activity are made up.
