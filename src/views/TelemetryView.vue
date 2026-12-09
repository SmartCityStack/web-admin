<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { listLatestTelemetry, listTelemetryObservations } from '@/services/telemetryApi.js';

const route = useRoute();
const category = computed(() => typeof route.query.category === 'string' ? route.query.category : null);
const latest = ref([]);
const observations = ref([]);
const selected = ref(null);
const from = ref('');
const until = ref('');
const loading = ref(false);
const historyLoading = ref(false);
const error = ref('');
const historyError = ref('');
let historyRequest;
const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'medium' });
const formatDate = (value) => dateFormat.format(new Date(value));

watch(category, async (slug, _, onCleanup) => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    latest.value = [];
    selected.value = null;
    error.value = '';
    loading.value = true;
    try {
        latest.value = (await listLatestTelemetry(slug, controller.signal)).map((row) => ({
            ...row, label: `${row.source} / ${row.station} / ${row.metric}`,
        }));
    } catch (failure) {
        if (!controller.signal.aborted) error.value = failure.message;
    } finally {
        if (!controller.signal.aborted) loading.value = false;
    }
}, { immediate: true });

async function loadHistory() {
    historyRequest?.abort();
    observations.value = [];
    historyError.value = '';
    historyLoading.value = false;
    if (!selected.value) return;

    const start = from.value ? new Date(from.value) : null;
    const end = until.value ? new Date(until.value) : null;
    if ((start && !Number.isFinite(start.getTime())) || (end && !Number.isFinite(end.getTime()))
        || (start && end && start >= end)) {
        historyError.value = 'Bitte einen gültigen Zeitraum mit Ende nach dem Beginn wählen.';
        return;
    }

    const controller = new AbortController();
    historyRequest = controller;
    historyLoading.value = true;
    try {
        const filters = { limit: 100, ...(start ? { from: start.toISOString() } : {}), ...(end ? { until: end.toISOString() } : {}) };
        observations.value = await listTelemetryObservations(selected.value, filters, controller.signal);
    } catch (failure) {
        if (!controller.signal.aborted) historyError.value = failure.message;
    } finally {
        if (!controller.signal.aborted) historyLoading.value = false;
    }
}

watch(selected, (_, __, onCleanup) => {
    loadHistory();
    onCleanup(() => historyRequest?.abort());
});
</script>

<template>
    <main>
        <TileEditorContainer header="Telemetrie" icon="pi pi-chart-line">
            <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
            <DataTable :value="latest" :loading="loading" stripedRows>
                <template #empty>Keine Telemetriedaten vorhanden.</template>
                <Column field="source" header="Quelle" />
                <Column field="station" header="Station" />
                <Column field="metric" header="Messgröße" />
                <Column field="value" header="Wert" />
                <Column field="unit" header="Einheit" />
                <Column header="Messzeit"><template #body="{ data }">{{ formatDate(data.observed_at) }}</template></Column>
                <Column header="Importiert"><template #body="{ data }">{{ formatDate(data.received_at) }}</template></Column>
            </DataTable>
            <h2>Messverlauf</h2>
            <form class="telemetry-filters" @submit.prevent="loadHistory">
                <div class="admin-field">
                    <label for="telemetry-series">Messreihe</label>
                    <Select inputId="telemetry-series" v-model="selected" :options="latest" optionLabel="label" placeholder="Messreihe wählen" />
                </div>
                <label>Von <InputText v-model="from" type="datetime-local" /></label>
                <label>Bis (exklusiv) <InputText v-model="until" type="datetime-local" /></label>
                <Button type="submit" label="Zeitraum anwenden" :disabled="!selected" :loading="historyLoading" />
            </form>
            <Message v-if="historyError" severity="error" :closable="false">{{ historyError }}</Message>
            <DataTable v-if="selected" :value="observations" :loading="historyLoading" paginator :rows="15">
                <template #empty>Keine Messwerte im gewählten Zeitraum.</template>
                <Column header="Messzeit"><template #body="{ data }">{{ formatDate(data.observed_at) }}</template></Column>
                <Column field="value" header="Wert" />
                <Column field="unit" header="Einheit" />
            </DataTable>
        </TileEditorContainer>
    </main>
</template>

<style scoped>
.telemetry-filters { display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem; margin-block: 1rem; }
.telemetry-filters label { display: grid; gap: 0.25rem; }
</style>
