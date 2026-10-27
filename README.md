# Machute

**Gather. Shuffle. Play.** A Thai-first football organization application built with Next.js App Router, React, strict TypeScript and Supabase. The main workflow is create → invite → join → balance → adjust → publish → export.

## Quick start

Requirements: Node 22 LTS or newer, pnpm 10.20.0, and a Supabase project with the migrations applied.

```sh
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env.local
# Fill in the project URL, publishable key, and app URL.
pnpm dev
```

Open http://localhost:3000. No secret or service-role key is needed by this application.

```sh
pnpm typecheck
pnpm lint
pnpm build
pnpm start
```

Development and production builds use Webpack. The pnpm lockfile is the canonical dependency lock.

## Implemented workflows

- Email/password authentication, persistent SSR sessions, conditional Google OAuth, logout, protected organizer routes and guest-to-account linking.
- Dashboard, group membership and owner/admin delegation, reusable group ratings, weekly templates with explicit session generation.
- Match creation/editing, unlisted invitation URLs, group-only visibility, registration status transitions and organizer-only notes.
- Secure guest join, persistent HttpOnly credential, duplicate prevention, transactional capacity checks, ordered waitlists, cancellation and automatic promotion.
- Match-scoped participant edits without changing another player's account profile. Group organizers can save a group rating from the participant editor.
- Deterministic random, skill, position and advanced team balancing; selected players, optional bench, keeper requirements, pairing/separation constraints, player/team locks, disruption-aware rebalance proposals.
- Persisted team names/colors/assignments, drag and drop, keyboard/tap alternatives, swaps, undo and previous saved snapshots, optimistic version checks, explicit publication.
- Responsive pitch views for 5/6/7/8/11 players, formation presets, pointer and arrow-key positioning, fallback arrangements for other sizes.
- Native canvas PNG export: team summary, pitch lineup and invitation, in 1080×1350 or 1080×1920; Thai names, file sharing and download/copy fallbacks.
- Thai/English interface, reduced-motion animation, visible focus, labeled forms, loading/error/empty states and confirmation dialogs.

## Architecture

`src/app` contains route entry points and the event-stream route. `src/features` contains auth, matches, participants, groups, profiles, the deterministic team engine, lineup rendering and PNG export. `src/components` holds the shadcn-style Radix/CVA primitives, layout and shared controls. `src/lib` contains validation, identity, and separate browser/server Supabase clients.

Server Actions validate Zod input, authenticate organizers, then call scoped PostgreSQL RPCs. PostgreSQL independently checks ownership, group roles, state transitions, locks and version numbers. No browser identity or organizer ID is trusted. All durable state lives in Supabase; cookies store only authentication and language preferences.

The database stores normalized `teams` and `team_assignments` plus a canonical team-state snapshot for atomic saving/undo. `save_teams` updates both in one transaction. UUID foreign keys and a unique participant assignment prevent cross-match or duplicate assignments.

### Routes

| Route                                         | Purpose                                   |
| --------------------------------------------- | ----------------------------------------- |
| `/`                                           | Landing and marked illustrative preview   |
| `/login`, `/signup`, `/auth/callback`         | Authentication                            |
| `/dashboard`                                  | Upcoming/recent matches and groups        |
| `/join`                                       | Open an invitation link                   |
| `/matches/new`                                | Create match                              |
| `/matches/[matchId]`                          | Realtime lobby                            |
| `/matches/[matchId]/join`                     | Guest/player registration                 |
| `/matches/[matchId]/edit`                     | Organizer editing                         |
| `/matches/[matchId]/teams`                    | Generation, management, pitch and exports |
| `/groups`, `/groups/new`, `/groups/[groupId]` | Groups, members and weekly templates      |
| `/groups/invite/[token]`                      | Explicit group invite redemption          |
| `/players/[playerId]`                         | Limited player profile and history        |
| `/api/matches/[matchId]/events`               | Exact-match version stream                |

## Database and Supabase setup

Versioned SQL is in `supabase/migrations`. Migrations were applied through the Supabase integration to the verified project; local version filenames are synchronized with the integration's returned migration-history versions. Do not apply these migrations a second time to that project.

For a **new local/test database**:

```sh
pnpm exec supabase start
pnpm exec supabase db reset
pnpm exec supabase status
```

Copy the local URL and publishable/anon key from `status` into a local environment file. Use a publishable key for hosted applications. For a new remote environment, link the correct project and review the SQL before `pnpm exec supabase db push`. Never reset a remote database. Existing connected project data was not overwritten.

Tables: `profiles`, `groups`, `group_members`, `group_invites`, `guest_identities`, `players`, `matches`, `match_participants`, `player_group_ratings`, `teams`, `team_assignments`, `team_generation_runs`, `match_events`, `recurring_templates`. The private schema contains authorization helpers, transactional implementations and persistent rate-limit buckets.

All exposed tables have RLS. Direct writes are revoked and explicitly denied; only narrowly scoped invoker RPC entry points may call the private, fixed-search-path implementations. Public lobby/profile RPCs return limited projections. Anonymous users cannot enumerate match/event tables. Organizer reads use separate permission-checked RPCs.

### Capacity and realtime

Join/cancel/promote operations lock the parent match row. This serializes claims on the last slot and guarantees waitlist ordering. A match's `open`/`closed` status is explicit; `full` is derived from confirmed capacity and never incorrectly replaces the registration status.

Supabase Postgres Changes is used for authorized organizers. Guest clients use an SSE version stream for the exact invitation ID they opened, with a three-second database check; streams reconnect after 50 seconds. This avoids granting anonymous users a list of all unlisted match IDs. Clients reconcile server state after events/reconnects and poll every 30 seconds as a fallback. Version conflicts require an explicit reload before saving; published teams are not overwritten by generation previews.

## Environment variables

| Variable                               | Required        | Description                                     |
| -------------------------------------- | --------------- | ----------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes             | Verified project API URL                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes             | Active `sb_publishable_…` key                   |
| `NEXT_PUBLIC_APP_URL`                  | Yes             | Canonical app origin, localhost for development |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`      | No              | `true` only after Google is configured          |
| `LOCAL_DATABASE_URL`                   | Local seed only | Must be a loopback Postgres URL                 |

Never prefix a privileged secret with `NEXT_PUBLIC_`. `.env*` is ignored except `.env.example`. No service-role key is required, logged, or committed.

### Authentication setup

Set Supabase Auth **Site URL** to the production app origin and allow `https://your-domain/auth/callback` (and localhost for development). Configure production SMTP and email confirmation before inviting users. Signup supports email confirmation and does not pretend an unconfirmed user has a session.

For Google, create an OAuth client in Google Cloud; put the provider credentials in **Supabase Auth → Providers → Google**, using Supabase's displayed callback URL. Add the app's `/auth/callback` to Auth redirect allowlists. Then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` and redeploy. The Google button is hidden until configured.

## Team objective and constraints

The engine is pure TypeScript (`src/features/teams/engine.ts`), version 1.0.0. It uses seeded Mulberry32 shuffling, grouped feasible candidates, fixed assignments and up to 32 candidates × 1200 bounded local swap attempts (random mode stops at its first feasible candidate). At most 100 participants and 10 teams are supported; typical 10–40 player groups are the performance target.

For each team calculate rating average, total, role counts, keeper count and size. An unrated player contributes **5.5/10**, with an explicit low-confidence message.

Let `V` be population variance across teams, `S` the configured team size, `K` the total number of keepers (minimum denominator 1), `N` the eligible player count, and `M` the number of existing players moved:

- Rating term: `V(team average) / 81` (ratings range 1–10).
- Position term: mean over GK/DEF/MID/FWD of `V(role count) / S²`.
- Keeper term: `V(keeper count) / max(1,K²)`.
- Size term: `V(team size) / S²`.
- Disruption term: `M / max(1,N)`, enabled for rebalance.

Advanced cost = `10 × rating + 4 × position + 6 × keeper + 8 × size + 2 × disruption`.
Skill uses only rating and size; position mode uses position, keeper and size. Random mode uses feasible seeded distribution without cost optimization. Total ratings are displayed, while average/size penalties avoid unfairly favoring large or small uneven teams. Lower cost is better; no invented fairness percentage or perfect fairness promise is shown.

Locks, selected participant eligibility, configured team capacity, pair/separation constraints, and optional per-team keeper requirements are hard constraints. Impossible combinations produce errors. Local swaps never relax them. Pair units reduce the feasible search space; this is a bounded heuristic, not a proof of global optimality or an exhaustive constraint solver. Rebalance prioritizes stability, presents proposed changes, and requires explicit application and publication.

## Local demonstration data

```sh
pnpm db:seed:local
```

Requires `psql` and the local Supabase database. Seeds are disabled in automatic configuration, and both the Node runner and SQL require an explicit local-only path. The demo includes a clearly marked group, 15 Thai player profiles/ratings, one upcoming match with a waitlist, one completed match and published teams. Local login: `captain@kickoff.local` / `LocalFootball123!`. This seed was **not applied to the connected hosted project**.

## Vercel deployment

1. Push this repository to your Git provider and import it into Vercel as a Next.js project.
2. Choose Node 22 LTS and pnpm; use `pnpm install --frozen-lockfile` and `pnpm build`.
3. Add the required public environment variables for the verified Supabase project and the final HTTPS app origin.
4. Configure Supabase Site URL, email and OAuth redirect URLs as above. The existing project already has the application's migrations applied.
5. Deploy, then repeat login, guest join/cancel, realtime, publish and PNG export smoke checks against the final domain.

No Vercel deployment has been performed by this implementation session. A connected Vercel account/project and final production domain are still needed.

## Production considerations and limits

- Enable Supabase leaked-password protection before public launch; the Auth advisor reports it disabled on the connected project. This is a dashboard/provider configuration, not a schema migration.
- Supabase's Auth rate limits cover sign-in/signup. Database buckets limit match creation, joins, group creation and invite redemption, including per-match join bursts. Add edge/WAF IP limits and CAPTCHA for public exposure; opaque identities alone do not prevent a determined attacker from minting identities. Rate buckets count committed operations; rejected transactions roll back their increments.
- Guest ownership survives only while the secure cookie exists on that device. Registration links an unowned guest player when the account has no existing player profile. Cross-device recovery/account merging needs a separate verified recovery flow.
- Group avatars use a private Storage bucket with group-role policies and short-lived signed URLs. Player profiles use initials. PNG exports do not upload to Storage.
- Team state keeps one previous saved snapshot and up to 20 local undo steps; a full audit-history restore UI is not included.
- Saved draft and published state share one versioned snapshot. Editing a published team is local until an explicit save-and-publish. Separate simultaneous draft/public branches are not implemented.
- Weekly sessions are generated explicitly. There is no background calendar scheduler or automatic player enrollment.
- Interface copy has Thai/English alternatives; PostgreSQL errors use Thai with some bilingual fallbacks. Full server-error translation catalogs and locale-specific email templates are follow-up work.
- Google Fonts are loaded externally with system fallbacks. Self-host the openly licensed fonts if offline/in-app font consistency is essential. PNG exports wait for loaded fonts.
- Canvas font/layout and Web Share behavior still need testing on physical iOS/Android/LINE devices.
- Dashboard/history reads are bounded (100/50 rows); pagination beyond those limits is not yet exposed.
- Add retention jobs for rate buckets/events and operational monitoring as usage grows. No live timers, scores, tournament system or payments are included in v1.
