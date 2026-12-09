<script setup lang="ts">
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import GenericsEditor from '@/components/EditorTypes/GenericsEditor.vue';

import { getCurrentUser } from '@/services/authApi.js';

const canManageSurveys = getCurrentUser()?.is_admin === true;
const route = useRoute();
const modules = [
    { key: 'telemetry', route: 'telemetry', label: 'Telemetrie' },
    { key: 'surveys', route: 'surveys', label: 'Umfragen', admin: true },
    { key: 'parking', route: 'parking', label: 'Parkplätze' },
    { key: 'ev_stations', route: 'ev-stations', label: 'Ladesäulen' },
    { key: 'passers', route: 'passers', label: 'Passantenfrequenz' },
];

function modulesFor(links?: Record<string, string>) {
    return modules.filter(module => Boolean(links?.[module.key]) && (!('admin' in module) || canManageSurveys));
}

function moduleTarget(key: string, name: string, links?: Record<string, string>) {
    const category = route.query.category;
    if (key === 'telemetry') {
        const query = new URLSearchParams(links?.[key]?.split('?')[1]);
        return { name, query: { category: query.get('category') ?? category } };
    }
    return { name, query: key === 'surveys' ? { category } : {} };
}
</script>

<template>
    <main>
        <GenericsEditor header="Alle Einträge">
            <template v-if="typeof route.query.category === 'string'" #top-left="{ categoryLinks }">
                <nav class="entries__sections" aria-label="Fachmodule für dieses Thema">
                    <Button label="Statistik" as="router-link"
                        :to="{ name: 'statistics', query: { category: route.query.category } }" outlined />
                    <Button v-for="module in modulesFor(categoryLinks)" :key="module.key" :label="module.label"
                        as="router-link" :to="moduleTarget(module.key, module.route, categoryLinks)" outlined />
                </nav>
            </template>
        </GenericsEditor>
    </main>
</template>

<style scoped>
.entries__sections {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}
</style>
