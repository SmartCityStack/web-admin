<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';

import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Fieldset from 'primevue/fieldset';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import Toast from 'primevue/toast';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import {
    listPasserLocations,
    getPasserLocation,
    importPasserData,
    listPasserImportSources,
    formatPasserImport,
    deletePasserLocation,
    restorePasserLocation,
} from '@/services/passersApi.js';

import { getCurrentUser } from '@/services/authApi.js';
import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';

defineProps({
    header: { type: String, default: 'Messorte' },
});

const isAdmin = getCurrentUser()?.is_admin === true;
const sources = ref([]);
const configuredSources = computed(() => sources.value.filter(source => source.configured));
const TEXTS = {
    viewLabel: 'Ansehen',
    cancelLabel: 'Abbrechen',
    closeLabel: 'Schließen',
    removeLabel: 'Entfernen',
    restoreLabel: 'Wiederherstellen',
    deleteConfirmHeader: 'Messort temporär entfernen?',
    deleteConfirmMessage:
        'Möchtest du diesen Messort wirklich entfernen?\n'
        + 'Du kannst den Messort nach dem Entfernen wiederherstellen.',
    loadError: 'Messorte konnten nicht geladen werden.',
    addError: 'Hinzufügen fehlgeschlagen.',
    deleteError: 'Löschen fehlgeschlagen.',
    deleteSuccess: 'Gelöscht.',
    restoreError: 'Wiederherstellen fehlgeschlagen.',
    restoreSuccess: 'Wiederhergestellt.',
    emptyTable: 'Noch keine Messorte.',
    searchPlaceholder: 'Suchen…',
    dialogViewHeader: 'Messort',
    viewTechnicalSection: 'Technische Details',
    viewProviderHint: 'Diese Daten werden vom Anbieter geladen und können nicht bearbeitet werden.',
    validationError: 'Bitte eine Importquelle für die externe ID auswählen.',
    columns: {
        name: 'Name',
        city: 'Stadt',
        population: 'Einwohner',
        idExternal: 'Externe ID',
        apiType: 'Importquelle',
        actions: '',
    },
};

const category = ref(null);
const items = ref([]);
const loading = ref(false);

const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
});
const globalFilterFields = ['name', 'city', 'id_external', 'api_type'];

// View dialog: read-only inspection of an existing location.
const viewVisible = ref(false);
const viewEntry = ref(null);
const viewForm = reactive({
    id_external: '',
    api_type: '',
    name: '',
    city: '',
    state: '',
    population: null,
});

// Add dialog: the user supplies an external id + api type, the backend
// fetches and persists the actual location data from that provider.
const addVisible = ref(false);
const adding = ref(false);
const addForm = reactive({
    id_external: '',
    api_type: null,
});

const apiTypeLabel = (value) => sources.value.find((source) => source.source === value)?.name ?? value;

// German number formatting: 181982 -> "181.982".
const populationFormatter = new Intl.NumberFormat('de-DE');
const formatPopulation = (value) =>
    value == null || value === '' ? '' : populationFormatter.format(value);

const toast = useToast();
const confirm = useConfirm();

const loadData = async () => {
    loading.value = true;
    try {
        items.value = await listPasserLocations({ withDeleted: isAdmin });
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.loadError, detail: err?.message, life: 4000 });
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    loadData();
    if (isAdmin) listPasserImportSources().then(value => { sources.value = value; }).catch(error => {
        toast.add({ severity: 'error', summary: 'Importquellen konnten nicht geladen werden.', detail: error.message, life: 4000 });
    });
});

const openViewDialog = (row) => {
    Object.assign(viewForm, row);
    viewEntry.value = row;
    viewVisible.value = true;
};

watch(viewVisible, async (isVisible, _, onCleanup) => {
    if (!isVisible || !viewEntry.value) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    let entry = viewEntry.value;
    if (!entry.deleted_at) {
        try {
            entry = await getPasserLocation(entry.id, controller.signal);
        } catch (error) {
            if (controller.signal.aborted) return;
            toast.add({ severity: 'error', summary: TEXTS.loadError, detail: error.message, life: 4000 });
        }
    }
    if (controller.signal.aborted) return;
    viewForm.id_external = entry.id_external ?? '';
    viewForm.api_type = entry.api_type ?? '';
    viewForm.name = entry.name ?? '';
    viewForm.city = entry.city ?? '';
    viewForm.state = entry.state ?? '';
    viewForm.population = entry.population ?? null;
});

const openAddDialog = () => {
    addForm.id_external = '';
    addForm.api_type = null;
    addVisible.value = true;
};

const add = async () => {
    if (!isAdmin || adding.value || !configuredSources.value.length) return;
    if (addForm.id_external?.trim() && !addForm.api_type) {
        toast.add({ severity: 'warn', summary: TEXTS.validationError, life: 2500 });
        return;
    }
    adding.value = true;
    try {
        const body = { mode: 'locations' };
        if (addForm.api_type) body.source = addForm.api_type;
        if (addForm.id_external.trim()) body.external_id = addForm.id_external.trim();
        const results = await importPasserData(body);
        const severity = Object.values(results).some(result => result.status !== 'ok') ? 'warn' : 'success';
        toast.add({ severity, summary: 'Messortimport abgeschlossen.', detail: formatPasserImport(results), life: 5000 });
        addVisible.value = false;
        await loadData();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.addError, detail: formatPasserImport(err.body?.sources) || err.message, life: 5000 });
        await loadData();
    } finally {
        adding.value = false;
    }
};

const handleRemove = (row) => {
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: `${TEXTS.deleteConfirmMessage}\n\n${row.name ?? row.id_external ?? ''}`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.removeLabel,
        rejectLabel: TEXTS.cancelLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            try {
                await deletePasserLocation(row.id);
                toast.add({ severity: 'success', summary: TEXTS.deleteSuccess, life: 2000 });
                await loadData();
            } catch (err) {
                toast.add({ severity: 'error', summary: TEXTS.deleteError, detail: err?.message, life: 4000 });
            }
        },
    });
};

const isDeleted = (row) => Boolean(row?.deleted_at);

const rowClass = (row) => (isDeleted(row) ? 'passers-location-editor__deleted-row' : '');

const handleRestore = async (row) => {
    try {
        await restorePasserLocation(row.id);
        toast.add({ severity: 'success', summary: TEXTS.restoreSuccess, life: 2000 });
        await loadData();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.restoreError, detail: err?.message, life: 4000 });
    }
};
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-chart-bar" v-model:category="category">
        <template v-if="$slots['top-left']" #top-left><slot name="top-left" /></template>
        <template #search>
            <IconField>
                <InputIcon class="pi pi-search" />
                <InputText
                    v-model="filters.global.value"
                    :placeholder="TEXTS.searchPlaceholder"
                    fluid
                />
            </IconField>
        </template>
        <template #primary>
            <Button
                v-if="isAdmin"
                :disabled="!configuredSources.length"
                label="Messorte importieren"
                icon="pi pi-plus"
                @click="openAddDialog"
            />
        </template>
        <Toast />
        <div class="passers-location-editor">
            <DataTable
                :value="items"
                :loading="loading"
                dataKey="id"
                responsiveLayout="scroll"
                stripedRows
                paginator
                :rows="10"
                :rowsPerPageOptions="[10, 25, 50]"
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                currentPageReportTemplate="{first}–{last} von {totalRecords}"
                v-model:filters="filters"
                :globalFilterFields="globalFilterFields"
                :rowClass="rowClass"
                class="passers-location-editor__table"
            >
                <template #empty>{{ TEXTS.emptyTable }}</template>
                <Column field="name" :header="TEXTS.columns.name" />
                <Column field="city" :header="TEXTS.columns.city" />
                <Column field="id_external" :header="TEXTS.columns.idExternal" />
                <Column :header="TEXTS.columns.apiType">
                    <template #body="{ data }">{{ apiTypeLabel(data.api_type) }}</template>
                </Column>
                <Column :header="TEXTS.columns.actions" class="actions-col">
                    <template #body="{ data }">
                        <div class="admin-row-actions">
                            <Button
                                text
                                rounded
                                icon="pi pi-eye"
                                :aria-label="TEXTS.viewLabel"
                                @click="openViewDialog(data)"
                            />
                            <Button
                                v-if="isAdmin && isDeleted(data)"
                                severity="secondary"
                                text
                                rounded
                                icon="pi pi-refresh"
                                :aria-label="TEXTS.restoreLabel"
                                @click="handleRestore(data)"
                            />
                            <Button
                                v-else-if="isAdmin"
                                severity="danger"
                                text
                                rounded
                                icon="pi pi-trash"
                                :aria-label="TEXTS.removeLabel"
                                @click="handleRemove(data)"
                            />
                        </div>
                    </template>
                </Column>
            </DataTable>
        </div>

        <!-- View dialog: data comes from the API, so every field is disabled. -->
        <Dialog
            v-model:visible="viewVisible"
            :header="TEXTS.dialogViewHeader"
            modal
            maximizable
            class="admin-dialog admin-dialog--wide"
        >
            <div class="passers-location-editor__form">
                <div class="admin-field">
                    <label for="passer_loc_name">Name</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-tag" aria-hidden="true"></i></InputGroupAddon>
                        <InputText disabled id="passer_loc_name" v-model="viewForm.name" />
                    </InputGroup>
                </div>

                <div class="passers-location-editor__row passers-location-editor__row--two">
                    <div class="admin-field">
                        <label for="passer_loc_city">Stadt</label>
                        <InputGroup>
                            <InputGroupAddon><i class="pi pi-building" aria-hidden="true"></i></InputGroupAddon>
                            <InputText disabled id="passer_loc_city" v-model="viewForm.city" />
                        </InputGroup>
                    </div>
                    <div class="admin-field">
                        <label for="passer_loc_state">Bundesland</label>
                        <InputGroup>
                            <InputGroupAddon><i class="pi pi-flag" aria-hidden="true"></i></InputGroupAddon>
                            <InputText disabled id="passer_loc_state" v-model="viewForm.state" />
                        </InputGroup>
                    </div>
                </div>

                <div class="admin-field">
                    <label for="passer_loc_population">Einwohnerzahl</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-users" aria-hidden="true"></i></InputGroupAddon>
                        <InputNumber disabled id="passer_loc_population" v-model="viewForm.population" :useGrouping="true" locale="de-DE" fluid />
                    </InputGroup>
                </div>

                <small class="passers-location-editor__section-hint">
                    {{ TEXTS.viewProviderHint }}
                </small>

                <hr class="passers-location-editor__divider" />

                <Fieldset
                    :legend="TEXTS.viewTechnicalSection"
                    :toggleable="true"
                    :collapsed="true"
                    class="passers-location-editor__technical"
                >
                    <div class="passers-location-editor__form">
                        <div class="passers-location-editor__row passers-location-editor__row--two">
                            <div class="admin-field">
                                <label for="passer_loc_id_external">Externe ID</label>
                                <InputGroup>
                                    <InputGroupAddon><i class="pi pi-hashtag" aria-hidden="true"></i></InputGroupAddon>
                                    <InputText disabled id="passer_loc_id_external" v-model="viewForm.id_external" />
                                </InputGroup>
                            </div>
                            <div class="admin-field">
                                <label for="passer_loc_api_type">API-Typ</label>
                                <InputGroup>
                                    <InputGroupAddon><i class="pi pi-sitemap" aria-hidden="true"></i></InputGroupAddon>
                                    <InputText disabled id="passer_loc_api_type" :modelValue="apiTypeLabel(viewForm.api_type)" />
                                </InputGroup>
                            </div>
                        </div>
                    </div>
                </Fieldset>
            </div>

            <template #footer>
                <Button :label="TEXTS.closeLabel" severity="secondary" @click="viewVisible = false" />
            </template>
        </Dialog>

        <!-- Add dialog: only the external id + provider are user input; the
             backend fetches and stores the rest. -->
        <Dialog
            v-model:visible="addVisible"
            header="Messorte importieren"
            modal
            class="admin-dialog"
        >
            <div class="passers-location-editor__form">
                <div class="admin-field">
                    <label for="passer_loc_add_api_type">Importquelle</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-sitemap" aria-hidden="true"></i></InputGroupAddon>
                        <Select
                            inputId="passer_loc_add_api_type"
                            v-model="addForm.api_type"
                            :options="configuredSources"
                            optionLabel="name"
                            optionValue="source"
                            placeholder="Alle konfigurierten Quellen" showClear :disabled="adding"
                            fluid
                        />
                    </InputGroup>
                </div>

                <div class="admin-field">
                    <label for="passer_loc_add_id_external">Externe ID (optional)</label>
                    <InputGroup>
                        <InputGroupAddon><i class="pi pi-hashtag" aria-hidden="true"></i></InputGroupAddon>
                        <InputText id="passer_loc_add_id_external" v-model="addForm.id_external" maxlength="255" :disabled="adding" @keyup.enter="add" />
                    </InputGroup>
                </div>

                <small class="passers-location-editor__section-hint">
                    Mit Quelle und externer ID wird ein einzelner Messort importiert. Ohne ID werden alle Messorte der gewählten Quellen importiert.
                </small>
            </div>

            <template #footer>
                <Button :label="TEXTS.cancelLabel" severity="secondary" :disabled="adding" @click="addVisible = false" />
                <Button label="Import starten" :loading="adding" @click="add" />
            </template>
        </Dialog>
    </TileEditorContainer>
</template>

<style lang="scss">
.passers-location-editor {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;

    &__table {
        :deep(tr.passers-location-editor__deleted-row > td),
        :deep(tr:has(.pi-refresh) > td) {
            color: var(--p-text-muted-color) !important;
            background: var(--p-content-hover-background) !important;
            opacity: 1;
        }

        .passers-location-editor__deleted-row td {
            color: var(--p-text-muted-color) !important;
        }

        .actions-col {
            width: 128px;
            text-align: right;
            white-space: nowrap;
        }
    }

    &__form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        // Headroom so the first row's floating label isn't clipped by the dialog.
        padding-top: 0.5rem;
    }

    &__row {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 0.5rem;

        @media (min-width: 36.01rem) {
            &--two {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
    }

    &__technical {
        margin-top: 0.5rem;

        .p-fieldset-content {
            padding-top: 0.25rem;
        }
    }

    &__divider {
        display: block;
        height: 1px;
        border: 0;
        border-top: 1px solid var(--p-content-border-color);
        margin: 0;
        padding: 0;
    }

    &__section-hint {
        font-size: 0.75rem;
        color: var(--p-text-muted-color);
    }

    &__footer-hint {
        align-self: anchor-center;
        margin-right: auto;
    }
}

.p-dialog-footer:has(.passers-location-editor__footer-hint) {
    display: flex;
    align-items: center;
}
</style>
