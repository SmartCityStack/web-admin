<script setup lang="ts">
import { shallowRef } from 'vue';
import Button from 'primevue/button';
import PassersEditor from '@/components/EditorTypes/PassersEditor.vue';
import PassersLocationEditor from '@/components/EditorTypes/PassersLocationEditor.vue';

const sections = [
    { key: 'frequency', label: 'Passantenfrequenz', component: PassersEditor },
    { key: 'locations', label: 'Messorte', component: PassersLocationEditor },
] as const;
const activeSection = shallowRef<(typeof sections)[number]>(sections[0]);
</script>

<template>
    <main>
        <component :is="activeSection.component" header="Passantenfrequenz">
            <template #top-left>
                <div class="passers__sections" role="group" aria-label="Passantenfrequenz-Bereich">
                    <Button v-for="section in sections" :key="section.key" :label="section.label"
                        :outlined="activeSection.key !== section.key"
                        :severity="activeSection.key === section.key ? undefined : 'secondary'"
                        :aria-pressed="activeSection.key === section.key" @click="activeSection = section" />
                </div>
            </template>
        </component>
    </main>
</template>

<style scoped>
.passers__sections {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}
</style>
