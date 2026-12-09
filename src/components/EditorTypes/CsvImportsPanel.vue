<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import Button from 'primevue/button';
import Message from 'primevue/message';
import Select from 'primevue/select';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { listCsvImportFormats, uploadCsvImport } from '@/services/csvImportsApi.js';

const formatLabels = {
    content: 'Redaktionelle Inhalte',
    'statistics-datasets': 'Statistikdatensätze',
    'statistics-indicators': 'Statistikindikatoren',
    'statistics-observations': 'Statistikmesswerte',
    'parking-facilities': 'Parkanlagen',
    'parking-readings': 'Parkraumbelegung',
    'ev-stations': 'Ladeanlagen',
    'telemetry-observations': 'Telemetriemesswerte',
    'pedestrian-locations': 'Passanten-Zählstandorte',
    'pedestrian-measurements': 'Passantenmesswerte',
    'pedestrian-zones': 'Passanten-Zählzonen',
    'manual-warnings': 'Manuelle Warnungen',
};
const delimiters = [
    { label: 'Komma (,)', value: 'comma' },
    { label: 'Semikolon (;)', value: 'semicolon' },
];
const formats = ref({});
const format = ref(null);
const delimiter = ref('comma');
const file = ref(null);
const loading = ref(false);
const pending = ref(null);
const catalogError = ref('');
const errors = ref([]);
const result = ref(null);

const options = computed(() => Object.keys(formats.value).map((value) => ({
    value, label: formatLabels[value] ?? value,
})));
const columns = computed(() => formats.value[format.value]);
const canSubmit = computed(() => !!columns.value && !!file.value && pending.value == null);
const maxSize = 5 * 1024 * 1024;

async function loadFormats() {
    loading.value = true;
    catalogError.value = '';
    try {
        formats.value = await listCsvImportFormats();
    } catch (error) {
        catalogError.value = error.status === 403
            ? 'Für den CSV-Import sind Administratorrechte erforderlich.'
            : 'Die Importformate konnten nicht geladen werden.';
    } finally {
        loading.value = false;
    }
}

onMounted(loadFormats);
watch([format, delimiter, file], () => {
    errors.value = [];
    result.value = null;
});

function selectFile(event) {
    file.value = event.target.files?.[0] ?? null;
}

function downloadHeader() {
    const separator = delimiter.value === 'semicolon' ? ';' : ',';
    const header = [...columns.value.required, ...columns.value.optional].join(separator);
    const url = URL.createObjectURL(new Blob([header + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${format.value}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function submit(dryRun) {
    if (!canSubmit.value) return;
    result.value = null;
    errors.value = [];
    if (file.value.size > maxSize) {
        errors.value = ['Die CSV-Datei darf höchstens 5 MiB groß sein.'];
        return;
    }
    pending.value = dryRun ? 'validate' : 'import';
    try {
        result.value = await uploadCsvImport(format.value, file.value, { delimiter: delimiter.value, dryRun });
    } catch (error) {
        const details = Object.values(error.body?.errors ?? {}).flat();
        errors.value = details.length ? details : [error.message || 'Die CSV-Datei konnte nicht verarbeitet werden.'];
    } finally {
        pending.value = null;
    }
}
</script>

<template>
    <TileEditorContainer header="CSV-Import" icon="pi pi-file-import">
        <Message v-if="catalogError" severity="error" :closable="false">{{ catalogError }}</Message>
        <Button v-if="catalogError" label="Erneut laden" outlined @click="loadFormats" />
        <form v-else class="csv-import" @submit.prevent="submit(true)">
            <label for="csv-format">Importformat</label>
            <Select inputId="csv-format" v-model="format" :options="options"
                optionLabel="label" optionValue="value" placeholder="Format auswählen"
                :loading="loading" :disabled="!!pending" />

            <div v-if="columns" class="csv-columns">
                <p><strong>Pflichtspalten:</strong> {{ columns.required.join(', ') }}</p>
                <p v-if="columns.optional.length"><strong>Optionale Spalten:</strong> {{ columns.optional.join(', ') }}</p>
                <Button type="button" label="CSV-Kopfzeile herunterladen" icon="pi pi-download" outlined
                    :disabled="!!pending" @click="downloadHeader" />
            </div>

            <label for="csv-delimiter">Trennzeichen</label>
            <Select inputId="csv-delimiter" v-model="delimiter" :options="delimiters"
                optionLabel="label" optionValue="value" :disabled="!!pending" />
            <label for="csv-file">CSV-Datei</label>
            <input id="csv-file" type="file" accept=".csv,text/csv" aria-describedby="csv-file-limits"
                :disabled="!!pending" @change="selectFile" />
            <small id="csv-file-limits">UTF-8 mit Kopfzeile, bis zu 5 MiB und 5.000 Datensätze.</small>

            <Message v-if="errors.length" severity="error" :closable="false">
                <ul class="csv-errors"><li v-for="(error, index) in errors" :key="index">{{ error }}</li></ul>
            </Message>
            <Message v-if="result" severity="success" :closable="false">
                {{ result.records }} Datensätze {{ result.dry_run ? 'geprüft, keine Änderungen gespeichert.' : 'importiert.' }}
            </Message>

            <div class="csv-actions">
                <Button type="submit" label="Datei prüfen" outlined :disabled="!canSubmit" :loading="pending === 'validate'" />
                <Button type="button" label="Importieren" icon="pi pi-upload" :disabled="!canSubmit"
                    :loading="pending === 'import'" @click="submit(false)" />
            </div>
        </form>
    </TileEditorContainer>
</template>

<style scoped>
.csv-import { display: grid; max-width: 46rem; gap: 0.75rem; }
.csv-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.csv-columns p { overflow-wrap: anywhere; }
.csv-errors { margin: 0; padding-inline-start: 1.25rem; }
</style>
