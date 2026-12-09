<script setup>
import { computed, ref, watch } from 'vue';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { useConfirm } from 'primevue/useconfirm';
import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';
import { getCurrentUser } from '@/services/authApi.js';
import {
    deleteEvStation, getEvStation, importEvStations, listEvStations, listEvStationSources, saveEvStation,
} from '@/services/evStationApi.js';

defineProps({ header: { type: String, default: 'Ladestationen' } });

const fields = [
    ['display_name_card', 'Anzeigename'], ['operator_name', 'Betreiber'], ['street', 'Straße'],
    ['house_number', 'Hausnummer', 50], ['address_addition', 'Adresszusatz'], ['postal_code', 'PLZ', 20],
    ['city', 'Ort'], ['district_city', 'Stadtteil'], ['state', 'Bundesland'],
    ['latitude', 'Breitengrad', 255, 'number'], ['longitude', 'Längengrad', 255, 'number'],
    ['commissioning_date', 'Inbetriebnahme', 255, 'date'], ['nominal_power_kw', 'Nennleistung (kW)', 255, 'number'],
    ['charging_station_type', 'Ladeeinrichtungstyp'], ['operational_status', 'Betriebsstatus'],
    ['location_description', 'Standortbeschreibung'], ['access_restriction', 'Zugangsbeschränkung'],
    ['opening_hours_specification', 'Hinweise zu Öffnungszeiten'],
];

const confirm = useConfirm();
const isAdmin = getCurrentUser()?.is_admin === true;
const sources = ref({});
const sourceFilter = ref('');
const importSource = ref('');
const cityInput = ref('');
const city = ref('');
const page = ref(1);
const pageSize = ref(25);
const revision = ref(0);
const rows = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref('');
const importError = ref('');
const notice = ref('');
const visible = ref(false);
const selected = ref(null);
const model = ref(null);
const detailError = ref('');
const canEdit = computed(() => isAdmin && (!selected.value || model.value?.source === 'manual'));
const sourceLabels = computed(() => ({ manual: 'Manuell', csv: 'CSV', ...sources.value }));
const optionsFrom = (entries) => Object.entries(entries).map(([value, label]) => ({ value, label }));
const filterOptions = computed(() => optionsFrom({ '': 'Alle Quellen', ...sourceLabels.value }));
const importOptions = computed(() => optionsFrom(sources.value));
const keyOptions = [{ label: 'Ja', value: true }, { label: 'Nein', value: false }];
const clean = value => String(value ?? '').trim() || null;
const point = () => ({ evse_id: null, public_key_available: null, public_key: null, connectors: [] });

watch([sourceFilter, city, page, pageSize, revision], async (_, __, onCleanup) => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    loading.value = true;
    error.value = '';
    try {
        const filters = { page: page.value, per_page: pageSize.value };
        if (sourceFilter.value) filters.source = sourceFilter.value;
        if (city.value) filters.city = city.value;
        const result = await listEvStations(filters, controller.signal);
        if (!controller.signal.aborted) {
            rows.value = result;
            if (page.value > result.last_page) page.value = result.last_page;
        }
    } catch (failure) {
        if (!controller.signal.aborted) error.value = failure.message;
    } finally {
        if (!controller.signal.aborted) loading.value = false;
    }
}, { immediate: true });

if (isAdmin) {
    listEvStationSources().then(value => {
        sources.value = value;
        importSource.value = Object.keys(value)[0] ?? '';
    }).catch(failure => { importError.value = failure.message; });
}

watch([visible, selected], async ([open, id], _, onCleanup) => {
    if (!open) return;
    model.value = null;
    detailError.value = '';
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
        const station = id ? await getEvStation(id, controller.signal) : {};
        if (controller.signal.aborted) return;
        model.value = {
            ...station,
            evses: station.evses ?? [],
            opening_days: station.opening_days ?? [],
            paymentText: station.payment_systems?.join('\n') ?? '',
        };
    } catch (failure) {
        if (!controller.signal.aborted) detailError.value = failure.message;
    }
});

function openStation(id = null) {
    selected.value = id;
    visible.value = true;
}

async function save() {
    if (!canEdit.value || !model.value || busy.value) return;
    busy.value = true;
    detailError.value = '';
    try {
        const { evses, opening_days, paymentText } = model.value;
        const body = Object.fromEntries(fields.map(([key]) => [key, clean(model.value[key])]));
        body.evses = evses.length ? evses.map(evse => ({
            evse_id: clean(evse.evse_id),
            public_key_available: evse.public_key_available,
            public_key: clean(evse.public_key),
            connectors: evse.connectors.map(connector => ({
                connector_type: clean(connector.connector_type),
                max_electric_power_connector: clean(connector.max_electric_power_connector),
            })),
        })) : null;
        body.payment_systems = paymentText.split('\n').map(clean).filter(Boolean);
        body.opening_days = opening_days.map(day => ({
            weekday: clean(day.weekday), open_from: clean(day.open_from), open_to: clean(day.open_to),
        }));
        await saveEvStation(selected.value, body);
        visible.value = false;
        revision.value++;
        notice.value = 'Ladestation gespeichert.';
    } catch (failure) {
        detailError.value = Object.values(failure.body?.errors ?? {}).flat().join(' ') || failure.message;
    } finally {
        busy.value = false;
    }
}

function remove(station) {
    confirm.require({
        header: 'Ladestation löschen?',
        message: station.display_name_card || station.operator_name || String(station.id),
        acceptLabel: 'Löschen',
        rejectLabel: 'Abbrechen',
        acceptProps: { severity: 'danger' },
        accept: async () => {
            busy.value = true;
            try {
                await deleteEvStation(station.id);
                revision.value++;
                notice.value = 'Ladestation gelöscht.';
            } catch (failure) {
                error.value = failure.message;
            } finally {
                busy.value = false;
            }
        },
    });
}

async function runImport() {
    if (!importSource.value || busy.value) return;
    busy.value = true;
    notice.value = '';
    importError.value = '';
    try {
        const result = await importEvStations(importSource.value);
        notice.value = `${result.records} Ladestationen aus ${sourceLabels.value[result.source]} importiert.`;
        revision.value++;
    } catch (failure) {
        importError.value = failure.status === 409
            ? 'Für diese Quelle läuft bereits ein Import.'
            : 'Der Import konnte nicht abgeschlossen werden.';
    } finally {
        busy.value = false;
    }
}

function changePage(event) {
    pageSize.value = event.rows;
    page.value = event.page + 1;
}
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-bolt">
        <template #primary>
            <Button v-if="isAdmin" label="Ladestation hinzufügen" icon="pi pi-plus" :disabled="busy" @click="openStation()" />
        </template>
        <div class="station-panel">
            <form class="station-actions" @submit.prevent="page = 1; city = cityInput.trim()">
                <div class="admin-field">
                    <label for="station-source">Quelle</label>
                    <Select inputId="station-source" v-model="sourceFilter" :options="filterOptions"
                        optionLabel="label" optionValue="value" @change="page = 1" />
                </div>
                <label>Ort <InputText v-model="cityInput" maxlength="255" /></label>
                <Button type="submit" label="Filtern" outlined />
                <Button label="Aktualisieren" outlined :disabled="loading" @click="revision++" />
            </form>
            <form v-if="isAdmin && Object.keys(sources).length" class="station-actions" @submit.prevent="runImport">
                <div class="admin-field">
                    <label for="station-import-source">Importquelle</label>
                    <Select inputId="station-import-source" v-model="importSource" :options="importOptions"
                        optionLabel="label" optionValue="value" :disabled="busy" />
                </div>
                <Button type="submit" label="Import starten" icon="pi pi-download" :loading="busy" />
            </form>
            <Message v-if="importError || error" severity="error" :closable="false">{{ importError || error }}</Message>
            <Message v-if="notice" severity="success" :closable="false">{{ notice }}</Message>
            <DataTable :value="rows?.data ?? []" :loading="loading" dataKey="id" lazy paginator
                :first="(page - 1) * pageSize" :rows="pageSize" :totalRecords="rows?.total ?? 0"
                :rowsPerPageOptions="[25, 50, 100]" @page="changePage">
                <template #empty>Keine Ladestationen gefunden.</template>
                <Column header="Name">
                    <template #body="{ data }">{{ data.display_name_card || data.operator_name || 'Ladestation' }}</template>
                </Column>
                <Column field="operator_name" header="Betreiber" />
                <Column header="Adresse">
                    <template #body="{ data }">{{ [data.street, data.house_number, data.postal_code, data.city].filter(Boolean).join(' ') }}</template>
                </Column>
                <Column field="num_charging_points" header="Ladepunkte" />
                <Column header="Quelle">
                    <template #body="{ data }">{{ sourceLabels[data.source] ?? data.source }}</template>
                </Column>
                <Column header="Aktionen">
                    <template #body="{ data }">
                        <Button :label="isAdmin && data.source === 'manual' ? 'Bearbeiten' : 'Details'" text :disabled="busy" @click="openStation(data.id)" />
                        <Button v-if="isAdmin && data.source === 'manual'" label="Löschen" text severity="danger" :disabled="busy" @click="remove(data)" />
                    </template>
                </Column>
            </DataTable>
        </div>

        <Dialog v-model:visible="visible" :header="selected ? 'Ladestation' : 'Neue Ladestation'"
            modal maximizable class="admin-dialog admin-dialog--wide" :closable="!busy" :closeOnEscape="!busy">
            <Message v-if="detailError" severity="error" :closable="false">{{ detailError }}</Message>
            <p v-if="!model && !detailError" role="status">Ladestation wird geladen …</p>
            <form v-if="model" class="station-panel" @submit.prevent="save">
                <p v-if="selected">Quelle: {{ sourceLabels[model.source] ?? model.source }}
                    <template v-if="model.external_id"> · Externe ID {{ model.external_id }}</template>
                    <template v-if="model.imported_at"> · Importiert am {{ new Date(model.imported_at).toLocaleString('de-DE') }}</template>
                </p>
                <p v-if="model.attribution">{{ model.attribution.name }} (CC BY 4.0)</p>
                <fieldset class="station-grid" :disabled="!canEdit || busy">
                    <legend>Standort und Betrieb</legend>
                    <label v-for="[key, label, max = 255, type = 'text'] in fields" :key="key">{{ label }}
                        <InputText v-model="model[key]" :type="type" :maxlength="max"
                            :step="type === 'number' ? 'any' : undefined" :required="key === 'display_name_card'" />
                    </label>
                    <label>Zahlungsarten (eine pro Zeile)<Textarea v-model="model.paymentText" rows="3" /></label>
                </fieldset>
                <fieldset class="station-panel" :disabled="!canEdit || busy">
                    <legend>Öffnungszeiten</legend>
                    <div v-for="(day, index) in model.opening_days" :key="index" class="station-actions">
                        <label>Tag <InputText v-model="day.weekday" required maxlength="30" /></label>
                        <label>Von <InputText v-model="day.open_from" type="time" /></label>
                        <label>Bis <InputText v-model="day.open_to" type="time" /></label>
                        <Button v-if="canEdit" type="button" label="Entfernen" text @click="model.opening_days.splice(index, 1)" />
                    </div>
                    <Button v-if="canEdit" type="button" label="Tag hinzufügen" outlined :disabled="model.opening_days.length >= 50" @click="model.opening_days.push({ weekday: '', open_from: null, open_to: null })" />
                </fieldset>
                <fieldset class="station-panel" :disabled="!canEdit || busy">
                    <legend>Ladepunkte und Anschlüsse</legend>
                    <p v-if="!model.evses.length">Keine Ladepunkte hinterlegt.</p>
                    <fieldset v-for="(evse, index) in model.evses" :key="index" class="station-panel">
                        <legend>Ladepunkt {{ index + 1 }}</legend>
                        <div class="station-grid">
                            <label>EVSE-ID <InputText v-model="evse.evse_id" maxlength="100" /></label>
                            <div class="admin-field">
                                <label :for="`station-key-${index}`">Öffentlicher Schlüssel vorhanden</label>
                                <Select :inputId="`station-key-${index}`" v-model="evse.public_key_available" :options="keyOptions"
                                    optionLabel="label" optionValue="value" placeholder="Unbekannt" showClear :disabled="!canEdit || busy" fluid />
                            </div>
                            <label>Öffentlicher Schlüssel <Textarea v-model="evse.public_key" maxlength="10000" rows="2" /></label>
                        </div>
                        <div v-for="(connector, number) in evse.connectors" :key="number" class="station-actions">
                            <label>Steckertyp <InputText v-model="connector.connector_type" maxlength="150" required /></label>
                            <label>Max. Leistung (kW) <InputText v-model="connector.max_electric_power_connector" type="number" min="0" max="99999999.99" step="any" /></label>
                            <Button v-if="canEdit" type="button" label="Anschluss entfernen" text @click="evse.connectors.splice(number, 1)" />
                        </div>
                        <div v-if="canEdit" class="station-actions">
                            <Button type="button" label="Anschluss hinzufügen" outlined :disabled="evse.connectors.length >= 30"
                                @click="evse.connectors.push({ connector_type: '', max_electric_power_connector: null })" />
                            <Button type="button" label="Ladepunkt entfernen" text @click="model.evses.splice(index, 1)" />
                        </div>
                    </fieldset>
                    <Button v-if="canEdit" type="button" label="Ladepunkt hinzufügen" outlined :disabled="model.evses.length >= 100" @click="model.evses.push(point())" />
                </fieldset>
                <div class="station-actions">
                    <Button v-if="canEdit" type="submit" label="Speichern" :loading="busy" />
                    <Button type="button" label="Schließen" severity="secondary" :disabled="busy" @click="visible = false" />
                </div>
            </form>
        </Dialog>
    </TileEditorContainer>
</template>

<style scoped>
.station-panel { display: grid; gap: 1rem; }
.station-actions { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.station-grid { display: grid; gap: .75rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); }
fieldset { border: 1px solid var(--p-content-border-color); border-radius: .5rem; padding: 1rem; min-width: 0; }
</style>
