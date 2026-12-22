# WatchShelf

WatchShelf is a personal movie and TV tracking application built with Vue. It combines TMDB-powered discovery with an account library that syncs across devices.

## Live Demo

[Open WatchShelf](https://watch-shelf-puce.vercel.app/)

## Features

- Browse weekly trending titles or dedicated Movies and Series catalogs as a guest.
- Sign in with Google or an email one-time code to sync your library.
- Import a previous local library from the same browser and site.
- Search TMDB separately for movies and TV series.
- Filter catalog results by genre and year, then sort by popularity, rating, or release date.
- Continue browsing through infinite scrolling while stale requests are safely ignored when the active view changes.
- View title details, including artwork, overview, genres, release year, media type, and release status.
- Organize a personal library into Planned, Watching, and Completed sections. Movies use Planned and Completed; TV series use all three statuses.
- Filter the library by media type, sort it by title or most recent update, and scan titles in a compact row layout.
- Track TV progress across a series and its seasons with increment, decrement, and direct-edit controls.
- Keep TV completion and watched progress consistent as progress or TMDB's episode total changes.
- Show normalized TMDB release-status badges independently of the user's library status.
- Restore the active Discover tab, filters, sort order, and search state within the browser session.
- Switch between light and dark themes, with the saved preference taking priority over the system color scheme.
- Use a responsive interface across mobile and desktop layouts.

## Tech Stack

- Vue 3 with the Composition API and `<script setup>`
- TypeScript
- Vite
- Vue Router
- Tailwind CSS
- Supabase Auth and Postgres for accounts and libraries
- IndexedDB for reading legacy libraries during import
- `sessionStorage` for Discover state and `localStorage` for theme preference
- TMDB API for catalog, search, genre, and title data
- Vercel Functions for the server-side TMDB integration
- Vercel for deployment and local full-stack development

## Architecture

### Account library

Supabase Postgres stores library entries with their status, TV progress, and timestamps. Row Level Security limits each account to its own entries. WatchShelf reloads the relevant library data when you open Library, Title Details, or a catalog view and when you return to its browser tab.

If a previous WatchShelf library exists in IndexedDB for the same browser profile and site origin, Library offers a manual import. Import adds missing titles and leaves existing cloud entries and the IndexedDB backup intact. You can run it again after an interrupted attempt.

### TMDB proxy

Production requests follow this path:

```text
Vue frontend
  -> WatchShelf /api/tmdb/...
  -> Vercel Function
  -> TMDB API
```

Catalog and title metadata requests go through WatchShelf's own API routes. `TMDB_ACCESS_TOKEN` is read server-side by the functions and is never included in the client bundle. The API exposes an intentional allowlist of operations—trending, discovery, search, genres, and details—instead of forwarding arbitrary TMDB paths. It also validates query parameters, normalizes error responses, applies route-specific CDN caching, and times out unavailable upstream requests.

### TV progress model

Each TV show is one Library entry with a single sequential `watchedEpisodeCount`. Its `totalEpisodeCount` is stored in Postgres as a TMDB metadata snapshot, so Library can display `watched / total` without fetching TMDB whenever it opens. Media Details refreshes that snapshot when fresh TMDB metadata is available.

Season progress on Details is derived from the same show-level count, and every season control updates that global sequential progress. Season 0 (Specials) is excluded.

A TV show is Planned at zero episodes, Watching with positive progress below a known total or with an unknown total, and Completed when progress reaches a known positive total. Selecting Planned resets progress. Selecting Watching preserves progress where possible and sets it to at least one episode. Selecting Completed fills progress to the total. If TMDB adds episodes, a previously Completed show returns to Watching with its earlier watched count.

## Getting Started

### Prerequisites

- Node.js `^22.18.0` or `>=24.12.0`
- npm
- A [TMDB API Read Access Token](https://developer.themoviedb.org/docs/authentication-application)
- A Supabase project for sign-in and the account library
- A Vercel account and the Vercel CLI workflow included in this repository

### Installation

1. Clone the repository and enter the project directory:

   ```sh
   git clone https://github.com/Zinmus/watch-shelf.git
   cd watch-shelf
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Copy the example environment file to a local, ignored file:

   ```sh
   cp .env.example .env
   ```

   On PowerShell, use `Copy-Item .env.example .env` instead.

4. Fill in the three variables below. Complete the Supabase, Google Cloud, and SMTP setup before testing sign-in.

5. Authenticate and link the project when prompted by Vercel, then start the full local environment:

   ```sh
   npm run dev:vercel
   ```

`npm run dev` starts only the Vite frontend. Because browser requests target the serverless `/api/tmdb/*` routes, use `npm run dev:vercel` for normal local development with live TMDB data.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite frontend development server only. |
| `npm run dev:vercel` | Start the frontend and Vercel Functions together. |
| `npm run build` | Type-check the project and create a production build. |
| `npm run preview` | Preview the production build locally. |
| `npm run type-check` | Run Vue and TypeScript type checking. |
| `npm run lint` | Run oxlint and ESLint with automatic fixes. |
| `npm run format` | Format files under `src/` with Prettier. |

## Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| TMDB_ACCESS_TOKEN | Server only | TMDB API Read Access Token for the Vercel Functions. |
| VITE_SUPABASE_URL | Browser | Supabase project URL, for example https://example-project.supabase.co. |
| VITE_SUPABASE_PUBLISHABLE_KEY | Browser | Public Supabase publishable key, for example sb_publishable_example. |

Find the Supabase values in the project's Connect dialog or API Keys settings. Keep the TMDB token server-side and store real values in the ignored local environment file or Vercel settings. The browser only needs the publishable key. Supabase service-role and secret keys, the Google client secret, and SMTP credentials belong outside the frontend environment.

## Supabase setup

1. Apply [the library migration](supabase/migrations/20261222190000_create_library_entries.sql). With the Supabase CLI, run `supabase init` if needed, `supabase link --project-ref example-project`, then `supabase db push`. The migration creates the library table, the per-account title key, progress constraints, and four owner-scoped RLS policies. [Supabase migration guide](https://supabase.com/docs/guides/deployment/database-migrations)
2. In Authentication, allow new users to sign up. Keep anonymous sign-ins disabled. Enable the Email provider and Confirm email. In Email Templates, edit **Confirm sign up** and **Magic link or OTP** (also shown as **Magic Link**). Both templates must send the code with `{{ .Token }}`. Use a six-digit OTP and keep the minimum request interval at 60 seconds to match the resend timer. [Supabase passwordless email setup](https://supabase.com/docs/guides/auth/auth-email-passwordless)
3. In Authentication ? URL Configuration, set **Site URL** to your production origin, for example `https://watch-shelf.example.com`. Add the exact WatchShelf callback URLs under **Redirect URLs**, for example `http://localhost:3000/sign-in` for Vercel CLI, `http://localhost:5173/sign-in` for Vite, and `https://watch-shelf.example.com/sign-in` for production. Match the actual local host and port. Add `https://watch-shelf-preview.example.com/sign-in` if you use a stable preview domain. [Supabase redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)

### Google Cloud OAuth

1. In Google Auth Platform, set up Branding, an External audience, and the `openid`, `email`, and `profile` scopes. Add test users during testing and publish the OAuth app for public sign-in.
2. Create a **Web application** OAuth client. Add the local and deployed WatchShelf origins to **Authorized JavaScript origins**. Under **Authorized redirect URIs**, use the callback displayed under the Supabase Google provider, for example `https://example-project.supabase.co/auth/v1/callback`.
3. Enable Google under Supabase Authentication ? Sign In / Providers, enter the Google client ID and secret, and save. Supabase handles the Google callback, then redirects the browser to the allowlisted WatchShelf `/sign-in` route. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

### SMTP for public email sign-in

Verify a sender address or domain with your SMTP provider. Enable custom SMTP in Supabase Authentication and enter the SMTP host, port, username, password, sender name, and verified sender address. Set an appropriate project email rate limit and test with an address outside your Supabase team. Supabase's default delivery service is restricted to team addresses. [Supabase custom SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp)

## Vercel deployment

Add the three variables in Vercel Project Settings ? Environment Variables for Production and for any Preview or Development environments you use. Redeploy after editing them so Vite builds with the updated public Supabase configuration. The existing SPA rewrite in [vercel.json](vercel.json) serves Vue Router paths, including the OAuth callback. Add the deployed callback URL to the Supabase allowlist before testing Google sign-in. [Vercel environment variables](https://vercel.com/docs/environment-variables)

## Verification

- Run `npm run lint` and `npm run build`.
- As a guest, browse the catalog and a title. Open Library and sign in to check the return to Library. Start sign-in from **Add to Library** and confirm the return to the title. Save the title with a separate click.
- In a configured deployment, test new and returning accounts with Google and with email OTP. Check wrong and expired codes, resend, and session restoration after reloading the page and reopening the browser.
- Sign in to the same account in two browser profiles. In the first browser, save a title, change its status, update series progress, and remove it. After each action, revisit Library or Title Details in the second browser or switch away from that tab and back. Check the catalog badges after returning to Discover.
- Sign in as a different account and confirm that the first account's titles are absent. Sign out and check that Title Details and catalog badges clear and that Library prompts for sign-in.
- Use a browser profile with legacy IndexedDB data on the same origin. Import after signing in, compare status, progress and timestamps, and run import again to confirm duplicates are skipped. Verify that a title already in the cloud keeps its cloud state and that the local copy is still readable.

## Project Decisions

- **Cloud persistence:** Supabase Postgres stores account libraries. The app reads IndexedDB only for explicit legacy imports.
- **Separate status concepts:** Library statuses describe the user's relationship with a title; TMDB release badges describe its production or release state. Movies use Planned and Completed, while TV uses Planned, Watching, and Completed.
- **Sequential TV progress:** One Library entry and one watched count per show support overall and derived season progress without a per-episode data model.
- **Single media provider:** TMDB supplies discovery and media metadata. Postgres holds the account library and cached TV totals.
- **Server-side credentials:** A narrow Vercel API layer keeps the TMDB token out of the browser and centralizes validation, caching, timeouts, and safe error handling.
- **Scoped browser state:** Discover controls use session storage. Theme preference and the Supabase Auth session persist in local storage.
- **Composition over global state:** Focused composables, domain modules, and data-access functions provide shared behavior without an additional state-management dependency.

## TMDB Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB.
