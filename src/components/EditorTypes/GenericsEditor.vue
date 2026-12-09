<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Toast from 'primevue/toast';
import InputText from 'primevue/inputtext';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import MultiSelect from 'primevue/multiselect';
import Select from 'primevue/select';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import {
    listGenerics,
    listCategories,
    deleteGeneric,
} from '@/services/genericsApi.js';

import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';
import GenericTypeSelect from '../EditorShared/GenericTypeSelect.vue';
import GenericsEditorDialog from './GenericsEditorDialog.vue';

defineProps({
    header: { type: String, default: '' },
});

const TEXTS = {
    addLabel: 'Hinzufügen',
    editLabel: 'Bearbeiten',
    cancelLabel: 'Abbrechen',
    removeLabel: 'Entfernen',
    deleteConfirmHeader: 'Eintrag löschen?',
    deleteConfirmMessage: 'Möchtest du diesen Eintrag wirklich löschen?',
    loadError: 'Daten konnten nicht geladen werden.',
    deleteError: 'Löschen fehlgeschlagen.',
    deleteSuccess: 'Gelöscht.',
    emptyTable: 'Keine Einträge gefunden.',
    searchPlaceholder: 'Suchen…',
    columnToggleLabel: 'Spalten',
    columns: {
        title: 'Titel',
        type: 'Typ',
        address: 'Adresse',
        coordinates: 'Koordinaten',
        email: 'E-Mail',
        phone: 'Telefon',
        website: 'Webseite',
        actions: '',
    },
    labels: {
        type: 'Typ',
    },
};

const ALL_COLUMNS = [
    { key: 'title', header: TEXTS.columns.title, locked: true },
    { key: 'type', header: TEXTS.columns.type },
    { key: 'address', header: TEXTS.columns.address },
    { key: 'coordinates', header: TEXTS.columns.coordinates },
    { key: 'email', header: TEXTS.columns.email },
    { key: 'phone', header: TEXTS.columns.phone },
    { key: 'website', header: TEXTS.columns.website },
];

const DEFAULT_VISIBLE_COLUMNS = ['title', 'type', 'address', 'coordinates'];

const route = useRoute();
const router = useRouter();
const category = computed({
    get: () => typeof route.query.category === 'string' ? route.query.category : null,
    set: (slug) => router.push({ name: 'entries', query: slug ? { category: slug } : {} }),
});
const items = ref([]);
const types = ref([]);
const selectedType = ref(null);
const categoryOptions = ref([]);
const loading = ref(false);
const dialogVisible = ref(false);
const editingEntry = ref(null);

const visibleColumnKeys = ref([...DEFAULT_VISIBLE_COLUMNS]);
const isColumnVisible = (key) => visibleColumnKeys.value.includes(key);

const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
});
const globalFilterFields = [
    'title', 'street', 'street_info', 'plz', 'city', 'country',
    'latitude', 'longitude', 'email', 'phone', 'website',
];

const toast = useToast();
const confirm = useConfirm();

const typeNameById = computed(() => {
    const map = new Map();
    for (const t of types.value) map.set(t.slug, t.name);
    return map;
});

const formatAddress = (g) => [
    [g.street, g.street_info].filter(Boolean).join(' '),
    [g.plz, g.city].filter(Boolean).join(' '),
    g.country,
].filter((part) => part && part.trim().length > 0).join(', ');

const formatCoordinates = (g) => [g.latitude, g.longitude].filter(Boolean).join(', ');

let loadVersion = 0;
const loadData = async () => {
    const version = ++loadVersion;
    loading.value = true;
    try {
        const result = await listGenerics({ type: selectedType.value, category: category.value });
        if (version === loadVersion) items.value = result;
    } catch (err) {
        if (version !== loadVersion) return;
        toast.add({ severity: 'error', summary: TEXTS.loadError, detail: err?.message, life: 4000 });
    } finally {
        if (version === loadVersion) loading.value = false;
    }
};

watch([selectedType, category], loadData, { immediate: true });
listCategories().then((categories) => {
    categoryOptions.value = categories.map(({ slug, labels, links }) => ({ slug, label: labels.de, links }));
}).catch((err) => {
    toast.add({ severity: 'error', summary: 'Kategorien konnten nicht geladen werden.', detail: err.message, life: 4000 });
});

const onTypesLoaded = (loadedTypes) => {
    types.value = loadedTypes;
};

const openAddDialog = () => {
    editingEntry.value = null;
    dialogVisible.value = true;
};

const openEditDialog = (row) => {
    editingEntry.value = row;
    dialogVisible.value = true;
};

const onSaved = () => {
    loadData();
};

const handleRemove = (row) => {
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: `${TEXTS.deleteConfirmMessage}\n\n${row.title}`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.removeLabel,
        rejectLabel: TEXTS.cancelLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            try {
                await deleteGeneric(row.id);
                toast.add({ severity: 'success', summary: TEXTS.deleteSuccess, life: 2000 });
                await loadData();
            } catch (err) {
                toast.add({ severity: 'error', summary: TEXTS.deleteError, detail: err?.message, life: 4000 });
            }
        },
    });
};

</script>

<template>
    <TileEditorContainer :header="categoryOptions.find(({ slug }) => slug === category)?.label ?? header" icon="pi pi-th-large" v-model:category="category">
        <template v-if="$slots['top-left']" #top-left><slot name="top-left" :category-links="categoryOptions.find(({ slug }) => slug === category)?.links" /></template>
        <template #search>
            <IconField>
                <InputIcon class="pi pi-search" />
                <InputText
                    v-model="filters.global.value"
                    :placeholder="TEXTS.searchPlaceholder"
                    fluid
                />
            </IconField>
            <Select v-model="category" :options="categoryOptions" optionLabel="label" optionValue="slug"
                placeholder="Alle Kategorien" aria-label="Nach Kategorie filtern" showClear />
            <GenericTypeSelect
                id="map-editor-type"
                v-model="selectedType"
                :label="TEXTS.labels.type"
                :showClear="true"
                class="admin-toolbar-filter"
                @loaded="onTypesLoaded"
            />
            <div class="admin-toolbar-filter admin-field">
                <label for="map-editor-columns">{{ TEXTS.columnToggleLabel }}</label>
                <InputGroup>
                    <InputGroupAddon>
                        <i class="pi pi-eye" aria-hidden="true"></i>
                    </InputGroupAddon>
                    <MultiSelect
                        inputId="map-editor-columns"
                        v-model="visibleColumnKeys"
                        :options="ALL_COLUMNS"
                        optionLabel="header"
                        optionValue="key"
                        optionDisabled="locked"
                        :showToggleAll="true"
                        :maxSelectedLabels="0"
                        :selectedItemsLabel="`${visibleColumnKeys.length} / ${ALL_COLUMNS.length}`"
                    />
                </InputGroup>
            </div>
        </template>
        <template #primary>
            <Button
                :label="TEXTS.addLabel"
                icon="pi pi-plus"
                @click="openAddDialog"
            />
        </template>
        <Toast />
        <div class="map-editor">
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
                class="map-editor__table"
            >
                <template #empty>{{ TEXTS.emptyTable }}</template>
                <Column field="title" :header="TEXTS.columns.title" />
                <Column v-if="isColumnVisible('type')" :header="TEXTS.columns.type">
                    <template #body="{ data }">{{ typeNameById.get(data.type) ?? data.type }}</template>
                </Column>
                <Column v-if="isColumnVisible('address')" :header="TEXTS.columns.address">
                    <template #body="{ data }">{{ formatAddress(data) }}</template>
                </Column>
                <Column v-if="isColumnVisible('coordinates')" :header="TEXTS.columns.coordinates">
                    <template #body="{ data }">{{ formatCoordinates(data) }}</template>
                </Column>
                <Column v-if="isColumnVisible('email')" field="email" :header="TEXTS.columns.email" />
                <Column v-if="isColumnVisible('phone')" field="phone" :header="TEXTS.columns.phone" />
                <Column v-if="isColumnVisible('website')" field="website" :header="TEXTS.columns.website" />
                <Column :header="TEXTS.columns.actions" class="actions-col">
                    <template #body="{ data }">
                        <div class="admin-row-actions">
                            <Button
                                text
                                rounded
                                icon="pi pi-pencil"
                                :aria-label="TEXTS.editLabel"
                                @click="openEditDialog(data)"
                            />
                            <Button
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

            <GenericsEditorDialog
                v-model:visible="dialogVisible"
                :entry="editingEntry"
                :default-category="category"
                @saved="onSaved"
            />
        </div>
    </TileEditorContainer>
</template>

<style lang="scss">
.map-editor {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;

    &__table {
        .actions-col {
            width: 128px;
            text-align: right;
            white-space: nowrap;
        }
    }
}
</style>
