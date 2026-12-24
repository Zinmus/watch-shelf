import { watch } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

import { authReady, useAuth } from '@/data/auth'
import DiscoverView from '@/views/DiscoverView.vue'
import LibraryView from '@/views/LibraryView.vue'
import MediaDetailsView from '@/views/MediaDetailsView.vue'
import { locale, t, type MessageKey } from '@/i18n'
import { setDocumentTitle } from '@/router/documentTitle'
import { signInRoute } from '@/router/signInRoute'

declare module 'vue-router' {
  interface RouteMeta {
    title?: MessageKey
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'home',
      component: DiscoverView,
      props: { heading: 'trending' },
    },
    {
      path: '/movies',
      name: 'movies',
      component: DiscoverView,
      props: { heading: 'movies', mediaType: 'movie' },
      meta: { title: 'movies' },
    },
    {
      path: '/series',
      name: 'series',
      component: DiscoverView,
      props: { heading: 'series', mediaType: 'tv' },
      meta: { title: 'series' },
    },
    {
      path: '/library',
      name: 'library',
      component: LibraryView,
      meta: { title: 'library' },
    },
    {
      path: '/sign-in',
      name: 'sign-in',
      component: () => import('@/views/SignInView.vue'),
      meta: { title: 'signIn' },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/PrivacyView.vue'),
      meta: { title: 'privacy' },
    },
    {
      path: '/title/:type/:id',
      name: 'media-details',
      component: MediaDetailsView,
    },
  ],

  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

const { account } = useAuth()

router.beforeEach(async (to) => {
  if (to.name === 'library') {
    await authReady
    if (!account.value) return signInRoute(to.fullPath)
  }
})

function updateRouteTitle(to: typeof router.currentRoute.value) {
  if (to.meta.title === 'privacy') {
    setDocumentTitle(`${t('privacy')} | WatchShelf`)
  } else {
    setDocumentTitle(to.meta.title ? t(to.meta.title) : undefined)
  }
}

router.afterEach(updateRouteTitle)
watch(locale, () => {
  const route = router.currentRoute.value
  if (route.name !== 'media-details') updateRouteTitle(route)
})

export default router
