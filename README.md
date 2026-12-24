# WatchShelf

WatchShelf is a personal movie and TV tracking application built with Vue. It combines TMDB-powered discovery with an account library that syncs across devices.

## Live Demo

[Open WatchShelf](https://watch-shelf-puce.vercel.app/)

## Features

- Browse weekly trending titles, dedicated Movies and Series catalogs, and title pages as a guest.
- Sign in with Google to sync your library. Your first sign-in creates a WatchShelf account.
- Search for movies and TV series together from the header.
- Filter the Movies and Series catalogs by genre, production company, release status, year range, or TMDB rating range. Sort by popularity, rating, or release date. Sign in to filter your saved titles by Library status within either catalog.
- Scroll to load more catalog results. If a page has no matches and more pages are available, use **Search more titles** to continue.
- View title details, including artwork, overview, genres, release year, media type, release status, TMDB rating, and production companies when available.
- Organize a personal library into Planned, Watching, and Completed sections. Movies use Planned and Completed; TV series use all three statuses.
- Filter the library by media type, sort it by title or most recent update, and scan titles in a compact row layout.
- Track TV progress with increment, decrement, and direct-edit controls. Per-season controls appear for series with multiple regular seasons and a known episode total.
- Keep TV completion and watched progress consistent as progress or TMDB's episode total changes.
- Show normalized TMDB release-status badges independently of the user's library status.
- Restore applied filters and sorting separately for Movies and Series within the browser session.
- Switch among English, Ukrainian, Russian, and Polish for the interface and available TMDB translations, including saved Library titles. The browser remembers the selected language.
- Switch between light and dark themes, with the saved preference taking priority over the system color scheme.
- Use a responsive interface across mobile and desktop layouts.

## Tech Stack

- Vue 3 with the Composition API and `<script setup>`
- TypeScript
- Vite
- Vue Router
- Tailwind CSS
- Supabase Auth and Postgres for accounts and libraries
- `sessionStorage` for catalog filters and sorting, and `localStorage` for language, theme, and the Supabase Auth session
- TMDB API for catalog, search, genre, and title data
- Vercel Functions for the server-side TMDB integration
- Vercel for deployment and local full-stack development

## Architecture

### Account library

Supabase Postgres stores library entries, including status, TV progress, and timestamps. Row Level Security limits each account to its own entries. WatchShelf refreshes the relevant library data when you open Library, Title Details, or a catalog view and when you return to its browser tab. Library and catalog views reuse an in-memory cache for the signed-in account during navigation. Library also caches TMDB titles by language in memory and falls back to the saved title when it cannot load a title from TMDB.

For users of the old local library, any existing IndexedDB copy stays in its original browser profile and site origin as a backup.

### TMDB proxy

Production requests follow this path:

```text
Vue frontend
  -> WatchShelf /api/tmdb/...
  -> Vercel Function
  -> TMDB API
```

Catalog and title metadata requests go through WatchShelf's API routes. The functions read `TMDB_ACCESS_TOKEN` on the server. The API handles trending, discovery, title search, company search, genres, and details. It also validates query parameters, normalizes error responses, applies route-specific CDN caching, and times out unavailable upstream requests. The browser loads artwork directly from TMDB's image CDN.

### TV progress model

Each TV show is one Library entry with a single sequential `watchedEpisodeCount`. Postgres also stores a `totalEpisodeCount` snapshot based on TMDB's regular-season episode counts. Library reads both counts from Supabase. Opening a saved show's title page reconciles the stored total with the TMDB metadata loaded for that page.

Season progress on Details is derived from the same show-level count, and every season control updates that global sequential progress. Season 0 (Specials) is excluded.

A TV show is Planned at zero episodes, Watching with positive progress below a known total or with an unknown total, and Completed when progress reaches a known positive total. Selecting Planned resets progress. Selecting Watching keeps progress within that status's range and sets it to at least one episode. Watching is available when the total is unknown or greater than one. Selecting Completed fills progress to the known total. When the title page refreshes a Completed show's total and finds more episodes, the show returns to Watching with its earlier watched count.

## Getting Started

### Prerequisites

- Node.js `^22.18.0` or `>=24.12.0`
- npm
- A [TMDB API Read Access Token](https://developer.themoviedb.org/docs/authentication-application)
- A Supabase project and Google OAuth client for sign-in and the account library
- A Vercel account for deployment and the linked development workflow below. npm installs the Vercel CLI with the project's development dependencies.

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

4. Set `TMDB_ACCESS_TOKEN` to browse the catalog. For guest-only development, clear both Supabase placeholders. To test sign-in and the account library, set both Supabase variables and complete the [Supabase setup](#supabase-setup) and [Google Cloud OAuth setup](#google-cloud-oauth).

5. Authenticate and link the project when prompted by Vercel, then start the full local environment:

   ```sh
   npm run dev:vercel
   ```

Use `npm run dev:vercel` to serve the frontend and the `/api/tmdb/*` functions together. The Vite `dev` and `preview` scripts serve the frontend only.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite frontend development server only. |
| `npm run dev:vercel` | Start the frontend and Vercel Functions together. |
| `npm run build` | Type-check the project and create a production build. |
| `npm run preview` | Preview the built frontend locally through Vite. |
| `npm run type-check` | Run Vue and TypeScript type checking. |
| `npm run lint` | Run oxlint and ESLint with automatic fixes. |
| `npm run format` | Format files under `src/` with Prettier. |

## Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| TMDB_ACCESS_TOKEN | Server only | TMDB API Read Access Token for the Vercel Functions. |
| VITE_SUPABASE_URL | Browser | Supabase project URL, for example https://example-project.supabase.co. |
| VITE_SUPABASE_PUBLISHABLE_KEY | Browser | Public Supabase publishable key, for example sb_publishable_example. |

Find the Supabase URL and publishable key in the project's Connect dialog or API Keys settings. Store the TMDB token in the ignored local environment file or in Vercel settings. Enter the Google client secret in the Supabase Google provider settings.

## Supabase setup

1. Apply [the library migration](supabase/migrations/20261222190000_create_library_entries.sql). Install the Supabase CLI, run `supabase init` if needed, sign in with `supabase login`, and link your project using `supabase link --project-ref YOUR_PROJECT_REF`. Run `supabase db push --remote` to create the table, progress constraints, and owner-scoped policies in the linked project. [Supabase migration guide](https://supabase.com/docs/guides/deployment/database-migrations)
2. In **Sign In / Providers** under **Authentication**, allow new users to sign up so Supabase can create an account on the first Google sign-in. Keep anonymous sign-ins disabled. [Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)
3. In **URL Configuration** under **Authentication**, set **Site URL** to your production origin, such as `https://watch-shelf.example.com`. Under **Redirect URLs**, add the exact WatchShelf `/sign-in` URLs for the environments you use. For example, use `http://localhost:3000/sign-in` for Vercel CLI and `https://watch-shelf.example.com/sign-in` for production. Match the actual hostname and port, including for preview or Vite-only development. [Supabase redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)

### Google Cloud OAuth

1. In Google Auth Platform, set up Branding, an External audience, and the `openid`, `email`, and `profile` scopes. Add test users during testing and publish the OAuth app for public sign-in.
2. Create a **Web application** OAuth client. Add the local and deployed WatchShelf origins to **Authorized JavaScript origins**. Under **Authorized redirect URIs**, use the callback displayed under the Supabase Google provider, for example `https://example-project.supabase.co/auth/v1/callback`.
3. Enable Google in **Sign In / Providers** under Supabase **Authentication**, enter the Google client ID and secret, and save. Supabase handles the Google callback, then redirects the browser to the allowlisted WatchShelf `/sign-in` route. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## Vercel deployment

In Vercel Project Settings, add the three variables under **Environment Variables** for Production and for any Preview or Development environments you use. Redeploy after editing them so Vite builds with the updated public Supabase configuration. The SPA rewrite in [vercel.json](vercel.json) serves Vue Router paths, including `/sign-in`. Add the deployed WatchShelf `/sign-in` URL to the Supabase allowlist before testing Google sign-in. [Vercel environment variables](https://vercel.com/docs/environment-variables)

## Verification

- Run `npm run lint` and `npm run build`.
- As a guest, browse the catalog, search from the header, and open a title. Apply different filters in Movies and Series, then reload both pages to check that each restores its own filters. On `/sign-in` in a configured environment, check that **Continue with Google** is the only sign-in action.
- In a configured deployment, open Library as a guest and sign in with a new Google account. Confirm that Supabase creates the account and WatchShelf returns to Library. Reload the page and reopen the browser to check session restoration.
- Sign out, then start sign-in from **Add to Library** on a title page. Sign in with the same Google account and confirm the return to that title. Select a status to save it.
- Change the interface language and verify that it survives a reload. Check that the catalog and saved Library titles use the selected language when TMDB has translations.
- Sign in to the same account in two browser profiles. In the first browser, save a title, change its status, update series progress, and remove it. After each action, revisit Library or Title Details in the second browser or switch away from that tab and back. Check the catalog badges after returning to Discover.
- Sign in as a different account and confirm that the first account's titles are absent. Sign out and check that Title Details and catalog badges clear and that Library prompts for sign-in.
- Use a browser profile with legacy IndexedDB data on the same origin. After signing in, confirm Library shows the Supabase entries, the import section is absent, and the backup is still readable in browser developer tools.
- While signed in, block requests to the Supabase library endpoint and reload Library. Verify that it shows a load error. Unblock requests and select **Try again** to reload the library.

## Project Decisions

- **Cloud persistence.** Supabase Postgres stores account libraries for Library, Title Details, and catalog badges.
- **Separate status concepts.** Library statuses track the user's progress. TMDB release badges describe production or release state.
- **Sequential TV progress.** One Library entry and one watched count per show support overall and derived season progress.
- **Single media provider.** TMDB supplies discovery and media metadata. Postgres holds the account library and cached TV totals.
- **Server-side credentials.** Vercel Functions use the TMDB token and handle validation, caching, timeouts, and errors.
- **Scoped browser state.** Catalog filters and sorting use session storage. Language, theme, and the Supabase Auth session persist in local storage.
- **Vue composables.** Composables, domain modules, and data-access functions share behavior across views.

## TMDB Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB.
