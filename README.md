# Reelroom (working name)

A social platform for film and series lovers. People log what they watch, and they also **do things together**: watch in sync and drop reactions, run clubs, argue about ratings and talk about episodes without spoilers.

This repo is the starter codebase. A clickable prototype of the full vision is in `prototype/index.html`: open it in a browser, no setup needed. It covers some features this codebase doesn't have yet.

## Quick start

Requires Node.js 20 or newer.

```bash
cp .env.example .env
npm install          # also runs `prisma generate`
npm run setup        # creates the SQLite database and loads sample data
npm run dev          # http://localhost:3000
```

You're signed in as `@you`, a seeded user who follows five friends. To see the app as someone else, set `DEV_USER_HANDLE` in `.env`, or a cookie `rr_handle=ananya`, for example.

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
| Profile: stats, top four, ticket stubs, taste match | `src/app/u/[handle]/page.tsx` |
| **Daily puzzle**: the answer stays on the server until the round ends | `/api/puzzle`, `src/components/Puzzle.tsx` |
| Search and TMDB import | `/api/titles/*`, `src/lib/tmdb.ts` |

## How the pieces fit

```
src/
  app/                 pages (server components) and api/ route handlers
  components/          client components: dialogs, buttons, room, timeline, threads
  lib/
    db.ts              Prisma client and the SQLite adapter
    session.ts         who the current user is (DEV STUB: replace with real auth)
    api.ts             route() wrapper: errors and validation become clean JSON
    insights.ts        reaction timeline, series progress, taste match
    rooms.ts           the watch room's shared-clock maths
    tmdb.ts            TMDB search and import
prisma/
  schema.prisma        data model (read this first)
  seed.ts              sample data
prototype/index.html   clickable prototype of the full vision
```

**Watch rooms.** Nobody streams video through us. Everyone watches on their own service, and the room keeps a shared clock: `positionSec` at `clockAt`, plus `playing`. Every client works out the current second from that. The server stamps each reaction with the room's time (clients can't fake it), and those stamps feed the title's reaction timeline. The client polls every two seconds for now. To go real-time, push the same payload over Pusher, Ably, Supabase Realtime or Socket.IO, and keep polling as the fallback.

**Spoiler lock.** `seriesProgress()` finds the furthest episode a user has logged, and `isUnlocked()` compares against it. The episode-posts API returns 403 for anything past that point, so the lock holds even if someone calls the API directly.

## Before real users: production checklist

1. **Auth.** `src/lib/session.ts` trusts a cookie, which is fine for local work only. Replace `getCurrentUser()` with Auth.js, Clerk or Supabase Auth. Every page and route already goes through it, so nothing else has to change.
2. **Postgres.** Change `provider` to `"postgresql"` in `schema.prisma`, install `@prisma/adapter-pg` and swap the adapter in `db.ts`. Then use `prisma migrate dev` instead of `db push`. Neon or Supabase both have free tiers.
3. **Security.**
   - Add CSRF protection, or SameSite=strict cookies, once auth uses cookies.
   - Add rate limiting on writes (logs, posts, reactions, puzzle guesses), for example with Upstash Ratelimit.
   - Set a max request body size.
   - Add a content security policy.
   - Every write route already checks who you are and validates input. Room playback control and club posting also check permissions.
4. **Moderation.** Add reporting, blocking and a mod queue before opening clubs and threads to strangers.
5. **Film data licence.** TMDB requires attribution, and commercial use needs their approval. Read their API terms before launch.
6. **Real-time rooms**, as described above.
7. **Hosting.** Vercel or Railway for the app, a managed database, and Sentry for errors.

## Roadmap (in the prototype, not built yet)

- **Follow and unfollow UI.** The `Follow` model and feed logic exist; it needs buttons and a people search.
- **Head-to-head ranking.** Add a `RankScore` (userId, titleId, elo) table and a `POST /api/duel` route. The Elo update is in the prototype's script.
- **Group pick.** Find titles nobody in a chosen group has logged, ranked by their friends' ratings. This is one query over `LogEntry`.
- **Filmography badges.** Use TMDB person credits, then count each user's logged titles per director or actor.
- **Regional cinema hubs.** Add curated shelves by language. TMDB's `original_language` already arrives on import.
- **Yearly recap cards.** Server-render an image (`next/og`) from a user's year of logs.
- **Notifications.** Cover club deadlines, replies, and friends starting a room.
- **Mobile app.** The REST API under `src/app/api` is ready for a React Native client.

## Sample data

The seed creates 6 users, 10 real titles (2 of them series, with episodes), logs and reviews, 3 debates, 3 clubs, two weeks of puzzles, and about 2,600 reactions spread across past rooms so every timeline has a shape. All people and their activity are made up.
