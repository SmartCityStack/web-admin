import { createRouter, createWebHistory } from 'vue-router'
import { isAuthenticated } from '@/services/authApi.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      // `public` exempts the route from the auth guard; `hideChrome` tells
      // App.vue to drop the nav/footer shell for a standalone screen.
      meta: { public: true, hideChrome: true },
      component: () => import('../views/LoginView.vue')
    },
    {
      path: '/',
      redirect: { name: 'entries' }
    },
    {
      path: '/entries',
      name: 'entries',
      component: () => import('../views/EntriesView.vue')
    },
    {
      path: '/warnings',
      name: 'warnings',
      component: () => import('../views/WarningsView.vue')
    },
    {
      path: '/parking',
      name: 'parking',
      component: () => import('../views/ParkingView.vue')
    },
    {
      path: '/ev-stations',
      name: 'ev-stations',
      component: () => import('../views/EvStationView.vue')
    },
    {
      path: '/passers',
      name: 'passers',
      component: () => import('../views/PassersView.vue')
    },
    {
      path: '/telemetry',
      name: 'telemetry',
      component: () => import('../views/TelemetryView.vue')
    },
    {
      path: '/statistics',
      name: 'statistics',
      component: () => import('../views/StatisticsView.vue')
    },
    {
      path: '/files',
      name: 'files',
      component: () => import('../views/FilesView.vue')
    },
    {
      path: '/media-library',
      name: 'media-library',
      component: () => import('../views/MediaLibraryView.vue')
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/SettingsView.vue')
    },
    {
      path: '/csv-imports',
      redirect: { name: 'settings', query: { tab: 'csv' } }
    },
    {
      path: '/users',
      name: 'users',
      redirect: { name: 'settings', query: { tab: 'users' } }
    },
    {
      path: '/surveys',
      name: 'surveys',
      component: () => import('../views/SurveysView.vue')
    },
    {
      path: '/contact-messages',
      name: 'contact-messages',
      component: () => import('../views/ContactMessagesView.vue')
    },
  ],

  // Scroll-Verhalten definieren
  scrollBehavior(to, from, savedPosition) {
    // Falls eine gespeicherte Position existiert (z. B. Zurück-Navigation), diese verwenden
    if (savedPosition) {
      return savedPosition
    } else {
      // Ansonsten immer zur oberen Position scrollen
      return { top: 0 }
    }
  }
})

// Global auth guard: unauthenticated users are sent to /login (remembering
// where they were headed); already-authenticated users skip /login.
router.beforeEach((to) => {
  if (to.name === 'entries' && to.query.section === 'types') {
    return { name: 'settings', query: { tab: 'types' }, replace: true }
  }

  const authed = isAuthenticated()

  if (to.meta.public) {
    if (to.name === 'login' && authed) {
      const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/'
      return redirect
    }
    return true
  }

  if (!authed) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  return true
})

export default router
