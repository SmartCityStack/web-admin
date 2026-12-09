<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Drawer from 'primevue/drawer'
import { getCurrentUser, logout } from '@/services/authApi.js'
import { listCategories } from '@/services/genericsApi.js'
import { usePlatformBranding } from '@/composables/usePlatformBranding.js'

const { title, logoSrc, hideUnavailableLogo } = usePlatformBranding()

const canManagePlatform = getCurrentUser()?.is_admin === true

const sections = [
	{
		label: 'Themenübergreifend',
		items: [
			{ label: 'Warnungen', route: 'warnings', icon: 'pi-exclamation-triangle' },
			{ label: 'Statistik', route: 'statistics', icon: 'pi-chart-bar' },
			{ label: 'Dateien', route: 'files', icon: 'pi-folder' },
			...(canManagePlatform ? [{ label: 'Kontaktpostfach', route: 'contact-messages', icon: 'pi-envelope' }] : []),
		],
	},
	{
		label: 'Verwaltung',
		items: [
			{ label: 'Alle Einträge', route: 'entries', icon: 'pi-list' },
			{ label: canManagePlatform ? 'Einstellungen' : 'Mein Profil', route: 'settings', icon: 'pi-cog' },
		],
	},
]

const router = useRouter()
const route = useRoute()
const categories = ref([])
const categoriesLoading = ref(false)
const categoriesFailed = ref(false)

async function loadCategories() {
    categoriesLoading.value = true
    categoriesFailed.value = false
    try {
        categories.value = await listCategories()
    } catch {
        categoriesFailed.value = true
    } finally {
        categoriesLoading.value = false
    }
}

function isCategoryActive(slug) {
    return route.name === 'entries' && route.query.category === slug
}
const activeTopic = computed(() => categories.value.find(({ slug }) => isCategoryActive(slug)))
const mobileQuery = window.matchMedia('(max-width: 800px)')
const isMobile = ref(mobileQuery.matches)
const menuOpen = ref(false)
const menuButton = ref(null)
const loggingOut = ref(false)
const logoutError = ref('')

const drawerOptions = {
	position: 'left',
	blockScroll: true,
	showCloseIcon: false,
	pt: {
		root: { id: 'admin-navigation-drawer', 'aria-label': 'Hauptnavigation', style: { width: 'min(18rem, 90vw)' } },
		header: { style: { display: 'none' } },
		content: { style: { display: 'flex', padding: '0' } },
	},
}

function closeMenu() {
	menuOpen.value = false
}

function updateViewport(event) {
	isMobile.value = event.matches
	closeMenu()
}

function restoreMenuFocus() {
	menuButton.value?.focus()
}

async function handleLogout() {
    loggingOut.value = true
    logoutError.value = ''
    try {
        await logout()
        closeMenu()
        await router.replace({ name: 'login' })
    } catch {
        logoutError.value = 'Abmelden fehlgeschlagen. Bitte erneut versuchen.'
    } finally {
        loggingOut.value = false
    }
}

onMounted(() => {
    mobileQuery.addEventListener('change', updateViewport)
    loadCategories()
})
onUnmounted(() => mobileQuery.removeEventListener('change', updateViewport))
</script>

<template>
	<header v-if="isMobile" class="mobile-header">
		<button ref="menuButton" class="icon-button" type="button" aria-label="Navigation öffnen"
			aria-haspopup="dialog" :aria-expanded="menuOpen"
			:aria-controls="menuOpen ? 'admin-navigation-drawer' : undefined" @click="menuOpen = true">
			<i class="pi pi-bars" aria-hidden="true"></i>
		</button>
		<span>{{ title }}</span>
	</header>

	<component :is="isMobile ? Drawer : 'aside'"
		v-bind="isMobile ? { ...drawerOptions, visible: menuOpen } : { class: 'desktop-sidebar' }"
		v-on="isMobile ? { 'update:visible': closeMenu, 'after-hide': restoreMenuFocus } : {}">
		<div class="sidebar">
			<div class="sidebar__header">
				<RouterLink class="brand" :to="{ name: 'entries' }" :aria-label="`${title} – Alle Einträge`"
					@click="closeMenu">
					<img v-if="logoSrc" :src="logoSrc" alt="" @error="hideUnavailableLogo" />
					<span class="brand__text"><strong>{{ title }}</strong></span>
				</RouterLink>
				<button v-if="isMobile" class="icon-button" type="button" aria-label="Navigation schließen"
					autofocus @click="closeMenu">
					<i class="pi pi-times" aria-hidden="true"></i>
				</button>
			</div>

			<nav class="sidebar__nav" aria-label="Hauptnavigation">
				<details class="nav-section nav-topics">
					<summary class="nav-link nav-topics__toggle">
						<span class="nav-topics__caption">
							<span>Stadtthemen</span>
							<small v-if="activeTopic">{{ activeTopic.labels.de }}</small>
						</span>
						<i class="pi pi-chevron-down nav-topics__chevron" aria-hidden="true"></i>
					</summary>
					<ul class="nav-topics__links" aria-label="Stadtthemen">
						<li v-for="{ slug, labels } in categories" :key="slug">
							<RouterLink :to="{ name: 'entries', query: { category: slug } }" custom v-slot="{ href, navigate }">
								<a class="nav-link" :href="href" :aria-current="isCategoryActive(slug) ? 'page' : undefined"
									@click="navigate($event); closeMenu()">{{ labels.de }}</a>
							</RouterLink>
						</li>
						<li v-if="categoriesLoading" class="nav-category-status" role="status">Kategorien werden geladen …</li>
						<li v-if="categoriesFailed">
							<button class="nav-link" type="button" @click="loadCategories">Kategorien erneut laden</button>
						</li>
					</ul>
				</details>
				<div v-for="section in sections" :key="section.label" class="nav-section">
					<p class="nav-section__label">{{ section.label }}</p>
					<ul>
						<li v-for="item in section.items" :key="item.label">
							<RouterLink v-if="item.route === 'entries'" :to="{ name: 'entries', query: item.query }" custom v-slot="{ href, navigate }">
								<a class="nav-link" :href="href"
									:aria-current="route.name === 'entries' && !route.query.category && route.query.section === item.query?.section ? 'page' : undefined"
									@click="navigate($event); closeMenu()">
									<i :class="['pi', item.icon]" aria-hidden="true"></i>
									<span>{{ item.label }}</span>
								</a>
							</RouterLink>
							<RouterLink v-else class="nav-link" :to="{ name: item.route }" @click="closeMenu">
								<i :class="['pi', item.icon]" aria-hidden="true"></i>
								<span>{{ item.label }}</span>
							</RouterLink>
						</li>
					</ul>
				</div>
			</nav>

			<div class="sidebar__footer">
				<p v-if="logoutError" class="nav-category-status" role="alert">{{ logoutError }}</p>
				<button class="nav-link" type="button" :disabled="loggingOut" @click="handleLogout">
					<i class="pi pi-sign-out" aria-hidden="true"></i>
					<span>Abmelden</span>
				</button>
			</div>
		</div>
	</component>
</template>

<style scoped>
.desktop-sidebar {
	position: fixed;
	inset: 0 auto 0 0;
	z-index: 10;
	width: var(--admin-sidebar-width);
	box-sizing: border-box;
	border-inline-end: 1px solid var(--p-content-border-color);
}

.sidebar,
.mobile-header {
	color: var(--p-text-color);
	background: var(--p-content-background);
}

.sidebar {
	display: flex;
	flex: 1 1 auto;
	flex-direction: column;
	min-width: 0;
	height: 100%;
}

.sidebar__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
	padding: 1.25rem 1rem;
	border-bottom: 1px solid var(--p-content-border-color);
}

.brand {
	display: flex;
	align-items: center;
	gap: 0.625rem;
	padding: 0.25rem;
	border-radius: 0.5rem;
	color: var(--p-text-hover-color);
}

.brand img {
	width: 3.25rem;
	height: 3.25rem;
	object-fit: contain;
}

.brand__text {
	display: grid;
	font-size: 0.8125rem;
	line-height: 1.4;
}

.brand__text strong {
	font-size: 1rem;
}

.sidebar__nav {
	flex: 1;
	overflow-y: auto;
	padding: 1.25rem 0.75rem;
}

.nav-section + .nav-section {
	margin-top: 1.5rem;
}

.nav-section__label {
	margin: 0 0 0.375rem;
	padding: 0 0.75rem;
	color: var(--p-text-muted-color);
	font-size: 0.75rem;
	font-weight: 700;
}

.nav-section ul {
	display: grid;
	gap: 0.25rem;
	margin: 0;
	padding: 0;
	list-style: none;
}

.nav-topics__toggle {
	justify-content: space-between;
	list-style: none;
}

.nav-topics__toggle::-webkit-details-marker {
	display: none;
}

.nav-topics__caption {
	display: grid;
	gap: 0.125rem;
}

.nav-topics__caption small {
	color: var(--p-text-muted-color);
}

.nav-topics[open] .nav-topics__chevron {
	transform: rotate(180deg);
}

.nav-section .nav-topics__links {
	padding-inline-start: 0.75rem;
}

.nav-category-status {
	padding: 0.5rem;
	color: var(--p-text-muted-color);
}

.nav-link,
.icon-button {
	border: 0;
	border-radius: 0.5rem;
	background: transparent;
	color: inherit;
	font: inherit;
	cursor: pointer;
}

.nav-link {
	box-sizing: border-box;
	display: flex;
	align-items: center;
	gap: 0.75rem;
	width: 100%;
	min-height: 2.75rem;
	padding: 0.5rem 0.75rem;
	font-size: 0.875rem;
	font-weight: 600;
	text-align: start;
}

.nav-link .pi {
	width: 1.25rem;
	flex-shrink: 0;
	font-size: 1rem;
	text-align: center;
}

.nav-link:hover,
.icon-button:hover {
	background: var(--p-content-hover-background);
	color: var(--p-text-hover-color);
}

.nav-link[aria-current="page"] {
	background: var(--p-highlight-focus-background);
	color: var(--p-highlight-focus-color);
	box-shadow: inset 3px 0 var(--p-primary-color);
}

.sidebar__footer {
	padding: 0.875rem 0.75rem;
	border-top: 1px solid var(--p-content-border-color);
}

.mobile-header {
	position: sticky;
	top: 0;
	z-index: 10;
	display: flex;
	align-items: center;
	gap: 0.5rem;
	padding: 0.375rem 0.75rem;
	border-bottom: 1px solid var(--p-content-border-color);
	color: var(--p-text-hover-color);
	font-weight: 700;
}

.icon-button {
	display: grid;
	place-items: center;
	flex: 0 0 2.75rem;
	width: 2.75rem;
	height: 2.75rem;
}

.brand:focus-visible,
.nav-link:focus-visible,
.icon-button:focus-visible {
	outline: 2px solid var(--p-primary-color);
	outline-offset: -2px;
}
</style>
