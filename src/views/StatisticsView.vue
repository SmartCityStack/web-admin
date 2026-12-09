<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import Toast from 'primevue/toast';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { deleteStatistics, listStatistics, saveStatistics } from '@/services/statisticsApi.js';
import { listCategories } from '@/services/genericsApi.js';

const sharedFields = [
    { key: 'title', label: 'Titel', required: true, max: 255 },
    { key: 'slug', label: 'Kurzkennung (Slug)', required: true, max: 255 },
    { key: 'description', label: 'Beschreibung', type: 'textarea' },
];
const resources = {
    dataset: {
        label: 'Datensätze',
        singular: 'Datensatz',
        fields: [
            ...sharedFields,
            { key: 'category', label: 'Kategorie', type: 'category' },
            { key: 'source', label: 'Quelle', required: true, max: 255 },
            { key: 'source_url', label: 'Quellen-URL', type: 'url' },
        ],
        columns: [['title', 'Titel'], ['category', 'Kategorie'], ['slug', 'Kurzkennung'], ['source', 'Quelle']],
    },
    indicator: {
        label: 'Indikatoren',
        singular: 'Indikator',
        fields: [
            { key: 'dataset_id', label: 'Datensatz', type: 'dataset', required: true },
            ...sharedFields,
            { key: 'unit', label: 'Einheit', required: true, max: 255 },
        ],
        columns: [['title', 'Titel'], ['slug', 'Kurzkennung'], ['unit', 'Einheit']],
    },
    observation: {
        label: 'Messwerte',
        singular: 'Messwert',
        fields: [
            { key: 'indicator_id', label: 'Indikator', type: 'indicator', required: true },
            { key: 'value', label: 'Messwert', required: true, inputmode: 'decimal' },
            { key: 'period_start', label: 'Zeitraum von', type: 'date' },
            { key: 'period_end', label: 'Zeitraum bis (exklusiv)', type: 'date' },
            { key: 'dimensions', label: 'Dimensionen (JSON-Objekt)', type: 'textarea' },
        ],
        columns: [['value', 'Messwert'], ['period_start', 'Von'], ['period_end', 'Bis (exklusiv)'], ['dimensions', 'Dimensionen']],
    },
};

const confirm = useConfirm();
const toast = useToast();
const route = useRoute();
const router = useRouter();
const categories = ref([]);
const category = computed({
    get: () => typeof route.query.category === 'string' ? route.query.category : null,
    set: (slug) => router.push({ name: 'statistics', query: slug ? { category: slug } : {} }),
});
const categoryOptions = computed(() => categories.value.map(({ slug, labels }) => ({ slug, label: labels.de })));
const resource = ref('dataset');
const datasets = ref([]);
const indicators = ref([]);
const observations = ref([]);
const datasetSelection = ref(null);
const indicatorSelection = ref(null);
const catalogLoading = ref(false);
const observationsLoading = ref(false);
const catalogError = ref('');
const observationError = ref('');
const revision = ref(0);
const busy = ref(false);
const dialogVisible = ref(false);
const editing = ref(null);
const form = ref({});
const formError = ref('');

const config = computed(() => resources[resource.value]);
const visibleDatasets = computed(() => category.value
    ? datasets.value.filter((row) => row.category === category.value)
    : datasets.value);
const datasetId = computed(() => visibleDatasets.value.some((row) => row.id === datasetSelection.value)
    ? datasetSelection.value : visibleDatasets.value[0]?.id ?? null);
const datasetIndicators = computed(() => indicators.value.filter((row) => row.dataset_id === datasetId.value));
const indicatorId = computed(() => datasetIndicators.value.some((row) => row.id === indicatorSelection.value)
    ? indicatorSelection.value : datasetIndicators.value[0]?.id ?? null);
const rows = computed(() => ({
    dataset: visibleDatasets.value,
    indicator: datasetIndicators.value,
    observation: observations.value,
})[resource.value]);
const errorMessage = computed(() => catalogError.value || (resource.value === 'observation' ? observationError.value : ''));
const loading = computed(() => catalogLoading.value || (resource.value === 'observation' && observationsLoading.value));
const canCreate = computed(() => resource.value === 'dataset'
    || (resource.value === 'indicator' ? datasetId.value != null : indicatorId.value != null));
const indicatorOptions = computed(() => {
    const datasetTitles = new Map(datasets.value.map((row) => [row.id, row.title]));
    return indicators.value.map((row) => ({
        ...row,
        label: `${datasetTitles.get(row.dataset_id) ?? row.dataset_id} / ${row.title}`,
    }));
});

async function refresh() {
    catalogLoading.value = true;
    catalogError.value = '';
    try {
        const [nextDatasets, nextIndicators, nextCategories] = await Promise.all([
            listStatistics('dataset'),
            listStatistics('indicator'),
            listCategories(),
        ]);
        datasets.value = nextDatasets;
        indicators.value = nextIndicators;
        categories.value = nextCategories;
        revision.value++;
    } catch (error) {
        catalogError.value = error.message;
    } finally {
        catalogLoading.value = false;
    }
}

onMounted(refresh);

watch([resource, indicatorId, revision], async ([currentResource, id], _, onCleanup) => {
    observations.value = [];
    observationError.value = '';
    observationsLoading.value = currentResource === 'observation' && id != null;
    if (!observationsLoading.value) return;

    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
        const result = await listStatistics('observation', {
            filters: { indicator_id: id },
            signal: controller.signal,
        });
        if (!controller.signal.aborted) observations.value = result;
    } catch (error) {
        if (!controller.signal.aborted) observationError.value = error.message;
    } finally {
        if (!controller.signal.aborted) observationsLoading.value = false;
    }
});

function openEditor(row = null) {
    editing.value = row;
    formError.value = '';
    const defaults = { dataset_id: datasetId.value, indicator_id: indicatorId.value, category: category.value };
    form.value = Object.fromEntries(config.value.fields.map(({ key }) => [
        key,
        key === 'dimensions'
            ? JSON.stringify(row?.dimensions ?? {}, null, 2)
            : row ? row[key] ?? null : defaults[key] ?? null,
    ]));
    dialogVisible.value = true;
}

function buildPayload() {
    const payload = {};
    for (const field of config.value.fields) {
        const value = form.value[field.key];
        payload[field.key] = typeof value === 'string' ? value.trim() || null : value;
        if (field.required && payload[field.key] == null) {
            throw new Error(`Bitte „${field.label}“ ausfüllen.`);
        }
    }
    if (payload.slug && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(payload.slug)) {
        throw new Error('Die Kurzkennung darf nur Buchstaben, Zahlen, Unterstriche und Bindestriche enthalten.');
    }
    if (resource.value === 'observation') {
        const { period_start: start, period_end: end } = payload;
        if ((start || end) && (!start || !end || start >= end)) {
            throw new Error('Bitte beide Datumsfelder leer lassen oder ein Enddatum nach dem Startdatum wählen.');
        }
        const value = String(payload.value).replace(',', '.');
        if (!/^[+-]?(?:\d+(?:\.\d{0,8})?|\.\d{1,8})$/.test(value)) {
            throw new Error('Bitte eine Zahl mit höchstens acht Nachkommastellen eingeben.');
        }
        payload.value = value;
        let dimensions;
        try {
            dimensions = JSON.parse(payload.dimensions ?? '{}');
        } catch {
            throw new Error('Bitte gültiges JSON für die Dimensionen eingeben.');
        }
        if (!dimensions || typeof dimensions !== 'object' || Array.isArray(dimensions)) {
            throw new Error('Die Dimensionen müssen ein JSON-Objekt sein, zum Beispiel {"Stadtteil":"Mitte"}.');
        }
        payload.dimensions = dimensions;
    }
    return editing.value ? { ...payload, id: editing.value.id } : payload;
}

async function save() {
    if (busy.value) return;
    formError.value = '';
    busy.value = true;
    try {
        await saveStatistics(resource.value, buildPayload());
        dialogVisible.value = false;
        toast.add({ severity: 'success', summary: 'Gespeichert', life: 2500 });
        await refresh();
    } catch (error) {
        formError.value = error.message;
    } finally {
        busy.value = false;
    }
}

function remove(row) {
    const currentResource = resource.value;
    const title = row.title ?? row.value;
    confirm.require({
        header: `${config.value.singular} löschen?`,
        message: `„${title}“ dauerhaft löschen?`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: 'Abbrechen', severity: 'secondary' },
        acceptProps: { label: 'Löschen', severity: 'danger' },
        accept: async () => {
            busy.value = true;
            try {
                await deleteStatistics(currentResource, row.id);
                toast.add({ severity: 'success', summary: 'Gelöscht', life: 2500 });
                await refresh();
            } catch (error) {
                toast.add({ severity: 'error', summary: 'Löschen fehlgeschlagen', detail: error.message, life: 5000 });
            } finally {
                busy.value = false;
            }
        },
    });
}

function displayValue(row, field) {
    if (field === 'category') return categoryOptions.value.find(({ slug }) => slug === row.category)?.label ?? row.category ?? 'Ohne Kategorie';
    if (field === 'dimensions') return Object.keys(row.dimensions ?? {}).length ? JSON.stringify(row.dimensions) : '–';
    return row[field] ?? '–';
}
</script>

<template>
    <main class="statistics">
        <TileEditorContainer header="Statistik" icon="pi pi-chart-bar">
            <Toast />
            <template #top-left>
                <div class="statistics__actions" role="group" aria-label="Statistikbereich">
                    <Button v-for="(section, key) in resources" :key="key" :label="section.label"
                        :outlined="resource !== key" :severity="resource === key ? undefined : 'secondary'"
                        :aria-pressed="resource === key" :disabled="busy" @click="resource = key" />
                </div>
                <Button label="Aktualisieren" icon="pi pi-refresh" severity="secondary" outlined
                    :disabled="busy || loading" @click="refresh()" />
            </template>
            <template #search>
                <div class="statistics__field admin-toolbar-filter">
                    <label for="statistics-category-filter">Kategorie</label>
                    <Select inputId="statistics-category-filter" v-model="category" :options="categoryOptions"
                        optionLabel="label" optionValue="slug" placeholder="Alle Kategorien" showClear
                        :disabled="catalogLoading || busy" />
                </div>
                <div v-if="resource !== 'dataset'" class="statistics__field admin-toolbar-filter">
                    <label for="statistics-dataset-filter">Datensatz</label>
                    <Select inputId="statistics-dataset-filter" :modelValue="datasetId"
                        :options="visibleDatasets" optionLabel="title" optionValue="id"
                        placeholder="Kein Datensatz vorhanden" :disabled="catalogLoading || busy"
                        @update:modelValue="datasetSelection = $event; indicatorSelection = null" />
                </div>
                <div v-if="resource === 'observation'" class="statistics__field admin-toolbar-filter">
                    <label for="statistics-indicator-filter">Indikator</label>
                    <Select inputId="statistics-indicator-filter" :modelValue="indicatorId"
                        :options="datasetIndicators" optionLabel="title" optionValue="id"
                        placeholder="Kein Indikator vorhanden" :disabled="catalogLoading || busy"
                        @update:modelValue="indicatorSelection = $event" />
                </div>
            </template>
            <template #primary>
                <Button :label="config.singular + ' hinzufügen'" icon="pi pi-plus"
                    :disabled="!canCreate || busy || loading || !!catalogError" @click="openEditor()" />
            </template>

            <Message v-if="errorMessage" severity="error" :closable="false">{{ errorMessage }}</Message>
            <DataTable :key="resource" :value="rows" :loading="loading" dataKey="id" stripedRows
                paginator :rows="15" :rowsPerPageOptions="[15, 30, 60]" tableStyle="min-width: 36rem">
                <template #empty>
                    {{ errorMessage ? 'Die Liste konnte nicht geladen werden.' : 'Keine Einträge vorhanden.' }}
                </template>
                <Column v-for="[field, label] in config.columns" :key="field" :field="field" :header="label">
                    <template #body="{ data }">
                        <span class="statistics__cell">{{ displayValue(data, field) }}</span>
                    </template>
                </Column>
                <Column header="Aktionen">
                    <template #body="{ data }">
                        <div class="admin-row-actions">
                            <Button icon="pi pi-pencil" text rounded aria-label="Bearbeiten"
                                :disabled="busy || loading" @click="openEditor(data)" />
                            <Button icon="pi pi-trash" text rounded severity="danger" aria-label="Löschen"
                                :disabled="busy || loading" @click="remove(data)" />
                        </div>
                    </template>
                </Column>
            </DataTable>

            <Dialog v-model:visible="dialogVisible" modal :closable="!busy" :closeOnEscape="!busy"
                :header="config.singular + (editing ? ' bearbeiten' : ' hinzufügen')"
                class="admin-dialog admin-dialog--wide">
                <form id="statistics-form" class="statistics__form" @submit.prevent="save">
                    <Message v-if="formError" severity="error" :closable="false">{{ formError }}</Message>
                    <div v-for="field in config.fields" :key="field.key" class="statistics__field">
                        <label :for="'statistics-' + field.key">{{ field.label }}{{ field.required ? ' *' : '' }}</label>
                        <Textarea v-if="field.type === 'textarea'" :id="'statistics-' + field.key"
                            v-model="form[field.key]" :rows="3" :disabled="busy" />
                        <Select v-else-if="field.type === 'category'" :inputId="'statistics-' + field.key"
                            v-model="form[field.key]" :options="categoryOptions" optionLabel="label" optionValue="slug"
                            placeholder="Ohne Kategorie" showClear :disabled="busy" />
                        <Select v-else-if="field.type === 'dataset' || field.type === 'indicator'"
                            :inputId="'statistics-' + field.key" v-model="form[field.key]"
                            :options="field.type === 'dataset' ? datasets : indicatorOptions"
                            :optionLabel="field.type === 'dataset' ? 'title' : 'label'" optionValue="id"
                            :disabled="busy" />
                        <InputText v-else :id="'statistics-' + field.key" v-model="form[field.key]"
                            :type="field.type ?? 'text'" :inputmode="field.inputmode" :maxlength="field.max"
                            :required="field.required" :disabled="busy" />
                    </div>
                </form>
                <template #footer>
                    <Button label="Abbrechen" severity="secondary" :disabled="busy" @click="dialogVisible = false" />
                    <Button type="submit" form="statistics-form" label="Speichern" icon="pi pi-save" :loading="busy" />
                </template>
            </Dialog>
        </TileEditorContainer>
    </main>
</template>

<style scoped>
.statistics__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.statistics__form,
.statistics__field {
    display: grid;
    gap: 0.375rem;
    min-width: 0;
}

.statistics__form {
    gap: 0.875rem;
}

.statistics__cell {
    overflow-wrap: anywhere;
}
</style>
