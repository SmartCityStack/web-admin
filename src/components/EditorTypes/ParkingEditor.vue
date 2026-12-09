<script setup>
import { computed, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';
import { getCurrentUser } from '@/services/authApi.js';
import { importParking, listParking, listParkingImportSources, saveParking } from '@/services/parkingApi.js';

defineProps({ header: { type: String, default: 'Parkplätze' } });

const isAdmin = getCurrentUser()?.is_admin === true;
const facilities = ref([]);
const sources = ref([]);
const importSource = ref(null);
const filter = ref('');
const loading = ref(false);
const busy = ref(false);
const visible = ref(false);
const selected = ref(null);
const form = ref({});
const error = ref('');
const detailError = ref('');
const importNotice = ref('');
const importFailed = ref(false);
const editable = computed(() => isAdmin && (!selected.value || !selected.value.dataProvider || selected.value.dataProvider.value === 'manual'));
const filtered = computed(() => {
    const term = filter.value.trim().toLocaleLowerCase('de');
    return facilities.value.filter(facility =>
        [facility.name?.value, ...Object.values(facility.address?.value ?? {}), facility.dataProvider?.value]
            .some(value => String(value ?? '').toLocaleLowerCase('de').includes(term)));
});
const fields = [
    { key: 'name', label: 'Name', required: true },
    { key: 'street', label: 'Straße' },
    { key: 'postcode', label: 'Postleitzahl' },
    { key: 'city', label: 'Ort' },
    { key: 'latitude', label: 'Breitengrad', type: 'number', required: true, min: -90, max: 90, step: 'any' },
    { key: 'longitude', label: 'Längengrad', type: 'number', required: true, min: -180, max: 180, step: 'any' },
    { key: 'parking_total', label: 'Stellplätze gesamt', type: 'number', min: 0 },
];
const optionalFields = [
    { key: 'parking_total_handicapped', label: 'Barrierefreie Stellplätze', type: 'number', min: 0 },
    { key: 'type_id', label: 'Typ-ID', type: 'number', min: 1 },
    { key: 'url_info', label: 'Informationslink', type: 'url' },
];

async function load() {
    loading.value = true;
    error.value = '';
    try {
        facilities.value = await listParking();
    } catch (failure) {
        error.value = failure.message;
    } finally {
        loading.value = false;
    }
}

onMounted(() => {
    load();
    if (isAdmin) {
        listParkingImportSources().then(value => {
            sources.value = value;
            importSource.value = value[0]?.slug ?? null;
        }).catch(failure => {
            importFailed.value = true;
            importNotice.value = failure.message;
        });
    }
});

function open(facility = null) {
    selected.value = facility;
    const address = facility?.address?.value;
    const [longitude, latitude] = facility?.location?.value?.coordinates ?? [];
    form.value = {
        name: facility?.name?.value, street: address?.streetAddress, postcode: address?.postalCode,
        city: address?.addressLocality, longitude, latitude, parking_total: facility?.totalSpotNumber?.value,
    };
    detailError.value = '';
    visible.value = true;
}

async function save() {
    if (!editable.value || busy.value) return;
    busy.value = true;
    detailError.value = '';
    try {
        const uuid = selected.value?.id.split(':').at(-1);
        const body = Object.fromEntries([...fields, ...optionalFields]
            .filter(field => fields.includes(field) || form.value[field.key] != null && form.value[field.key] !== '')
            .map(({ key }) => [key, String(form.value[key] ?? '').trim() || null]));
        await saveParking(uuid, body);
        visible.value = false;
        await load();
    } catch (failure) {
        detailError.value = Object.values(failure.body?.errors ?? {}).flat().join(' ') || failure.message;
    } finally {
        busy.value = false;
    }
}

function availability(facility) {
    const exact = facility.availableSpotNumber?.value;
    if (exact != null) return String(exact);
    const range = facility.availableSpotRange?.value;
    if (!range) return 'Unbekannt';
    if (range.minimum == null) return 'Bis ' + range.maximum;
    if (range.maximum == null) return 'Ab ' + range.minimum;
    return range.minimum + ' – ' + range.maximum;
}

async function runImport() {
    if (!importSource.value || busy.value) return;
    busy.value = true;
    importNotice.value = '';
    importFailed.value = false;
    try {
        const results = await importParking(importSource.value);
        const result = results[importSource.value];
        importFailed.value = result.status !== 'ok';
        importNotice.value = importFailed.value ? 'Die Importquelle ist nicht konfiguriert.'
            : `${result.facilities} Anlagen und ${result.readings} Belegungswerte importiert.`;
        await load();
    } catch (failure) {
        importFailed.value = true;
        importNotice.value = failure.status === 409 ? 'Für diese Quelle läuft bereits ein Import.' : failure.message;
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-car">
        <template #search>
            <InputText v-model="filter" aria-label="Parkplätze suchen" placeholder="Parkplätze suchen" />
        </template>
        <template #primary>
            <Button v-if="isAdmin" label="Parkanlage hinzufügen" icon="pi pi-plus" :disabled="busy" @click="open()" />
        </template>
        <form v-if="sources.length" class="parking-actions" @submit.prevent="runImport">
            <div class="admin-field">
                <label id="parking-source-label" for="parking-source">Importquelle</label>
                <Select inputId="parking-source" aria-labelledby="parking-source-label" v-model="importSource"
                    :options="sources" optionLabel="name" optionValue="slug" :disabled="busy" />
            </div>
            <Button type="submit" label="Import starten" :disabled="!importSource || busy" />
        </form>
        <Message v-if="importNotice" :severity="importFailed ? 'warn' : 'success'" :closable="false">{{ importNotice }}</Message>
        <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
        <DataTable :value="filtered" :loading="loading" dataKey="id" paginator :rows="25" :rowsPerPageOptions="[25, 50, 100]">
            <template #empty>Keine Parkanlagen gefunden.</template>
            <Column field="name.value" header="Name" />
            <Column field="address.value.streetAddress" header="Straße" />
            <Column field="address.value.addressLocality" header="Ort" />
            <Column field="totalSpotNumber.value" header="Stellplätze" />
            <Column header="Frei"><template #body="{ data }">{{ availability(data) }}</template></Column>
            <Column header="Quelle"><template #body="{ data }">{{ data.dataProvider?.value ?? 'Manuell' }}</template></Column>
            <Column header="Aktionen">
                <template #body="{ data }">
                    <Button :label="isAdmin && (!data.dataProvider || data.dataProvider.value === 'manual') ? 'Bearbeiten' : 'Details'"
                        text :disabled="busy" @click="open(data)" />
                </template>
            </Column>
        </DataTable>
        <Dialog v-model:visible="visible" :header="selected ? 'Parkanlage' : 'Neue Parkanlage'"
            modal class="admin-dialog admin-dialog--wide" :closable="!busy" :closeOnEscape="!busy">
            <Message v-if="detailError" severity="error" :closable="false">{{ detailError }}</Message>
            <form class="parking-form" @submit.prevent="save">
                <label v-for="field in editable ? [...fields, ...optionalFields] : fields" :key="field.key">{{ field.label }}
                    <InputText v-model="form[field.key]" :type="field.type" :min="field.min" :max="field.max"
                        :step="field.step" :required="field.required" :readonly="!editable" :disabled="busy" />
                </label>
                <small v-if="selected && editable">Ergänzende Angaben werden beim Speichern nur aktualisiert, wenn ein Wert eingetragen ist.</small>
                <div class="parking-actions">
                    <Button v-if="editable" type="submit" label="Speichern" :loading="busy" />
                    <Button type="button" label="Schließen" severity="secondary" :disabled="busy" @click="visible = false" />
                </div>
            </form>
        </Dialog>
    </TileEditorContainer>
</template>

<style scoped>
.parking-actions { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.parking-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .75rem; }
.parking-form > :is(small, .parking-actions) { grid-column: 1 / -1; }
</style>
