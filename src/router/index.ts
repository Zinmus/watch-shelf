import { createRouter, createWebHistory } from 'vue-router'

import DiscoverView from '@/views/DiscoverView.vue'
import LibraryView from '@/views/LibraryView.vue'
import MediaDetailsView from '@/views/MediaDetailsView.vue'
import { DEFAULT_DOCUMENT_TITLE, setDocumentTitle } from '@/router/documentTitle'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'home',
      component: DiscoverView,
      props: { heading: 'Trending' },
      meta: { title: DEFAULT_DOCUMENT_TITLE },
    },
    {
      path: '/movies',
      name: 'movies',
      component: DiscoverView,
      props: { heading: 'Movies', mediaType: 'movie' },
      meta: { title: 'Movies' },
    },
    {
      path: '/series',
      name: 'series',
      component: DiscoverView,
      props: { heading: 'Series', mediaType: 'tv' },
      meta: { title: 'Series' },
    },
    {
      path: '/library',
      name: 'library',
      component: LibraryView,
      meta: { title: 'Library' },
    },
    {
      path: '/title/:type/:id',
      name: 'media-details',
      component: MediaDetailsView,
      meta: { title: DEFAULT_DOCUMENT_TITLE },
    },
  ],

  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

router.afterEach((to) => {
  setDocumentTitle(to.meta.title)
})

export default router
