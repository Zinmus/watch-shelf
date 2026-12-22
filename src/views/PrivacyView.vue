<template>
  <main class="mx-auto max-w-3xl px-4 py-8 sm:py-12">
    <article
      class="space-y-6 rounded-xl border border-gray-200 bg-white p-5 text-base leading-7 text-gray-700 sm:p-8 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
    >
      <header class="space-y-3">
        <h1 class="text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl dark:text-white">
          Privacy Policy
        </h1>
        <p>
          WatchShelf lets you browse movies and series and sync your watch library across devices.
        </p>
      </header>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">Signing in</h2>
        <p>
          When you sign in with Google, Supabase Auth receives your Google account ID, email
          address, email verification status, and, when available, your name and profile picture
          URL. Supabase stores these details with your sign-in record. WatchShelf uses this Google
          account data only for sign-in and uses your Supabase account ID to find your library.
        </p>
        <p>
          If you choose email sign-in, WatchShelf sends the email address you enter to Supabase Auth
          to request a one-time code. Supabase uses your email address and the code you enter to
          verify your sign-in and create an account when needed.
        </p>
        <p>
          WatchShelf saves your session in your browser so you can stay signed in. If you sign in
          with Google, that session can include a Google access token.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">Your library</h2>
        <p>
          Supabase stores your saved titles, their TMDB IDs, whether they are movies or series, and
          their watch status. For series it also stores the number of episodes watched and the total
          when known. Each entry is linked to your account ID and includes the dates it was added
          and updated and a version number to track changes. WatchShelf uses this information to
          sync your library and progress when you sign in on another device.
        </p>
        <p>
          When you open your library, WatchShelf checks this browser for an older library saved in
          IndexedDB. It copies missing titles to your account only when you choose Import local
          library. Your existing cloud entries and the copy in your browser are kept.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">Browsing WatchShelf</h2>
        <p>
          Vercel hosts WatchShelf. WatchShelf sends your title searches to The Movie Database (TMDB)
          and uses TMDB to load movie and series details and artwork.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">
          Data access and deletion
        </h2>
        <p>
          You can remove individual titles and their watch progress from your WatchShelf library.
        </p>
        <!-- TODO: Before publishing, replace the paragraph below with a mailto link to a confirmed,
          monitored email address for data access and deletion requests. -->
        <p>A contact email for data access and deletion requests is pending.</p>
      </section>
    </article>
  </main>
</template>
