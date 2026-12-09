<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';

import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import Select from 'primevue/select';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import Toast from 'primevue/toast';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import {
    listGenericTypes,
    listCategories,
    publishGenericTypeSchema,
    createGenericType,
    updateGenericType,
    deleteGenericType,
} from '@/services/genericsApi.js';

import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';

defineProps({
    header: { type: String, default: 'Typen' },
});

const TEXTS = {
    addLabel: 'Typ hinzufügen',
    editLabel: 'Bearbeiten',
    cancelLabel: 'Abbrechen',
    saveLabel: 'Speichern',
    removeLabel: 'Entfernen',
    deleteConfirmHeader: 'Typ löschen?',
    deleteConfirmMessage: 'Möchtest du diesen Typ wirklich löschen?',
    loadError: 'Typen konnten nicht geladen werden.',
    saveError: 'Speichern fehlgeschlagen.',
    deleteError: 'Löschen fehlgeschlagen.',
    deleteSuccess: 'Gelöscht.',
    saveSuccess: 'Gespeichert.',
    emptyTable: 'Keine Typen gefunden.',
    searchPlaceholder: 'Suchen…',
    dialogAddHeader: 'Neuer Typ',
    dialogEditHeader: 'Typ bearbeiten',
    validationError: 'Bitte Name und Kennung angeben.',
    columns: {
        name: 'Name',
        slug: 'Kennung',
        description: 'Beschreibung',
        actions: '',
    },
};

const category = ref(null);
const items = ref([]);
const loading = ref(false);

const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
});
const globalFilterFields = ['name', 'slug', 'description'];

const dialogVisible = ref(false);
const editingType = ref(null);
const saving = ref(false);
const isEdit = computed(() => editingType.value != null);

const categories = ref([]);
const emptyForm = () => ({
    name: '', slug: '', description: '', default_category: null, schema: JSON.stringify({ type: 'object' }, null, 2),
});
const form = reactive(emptyForm());

const toast = useToast();
const confirm = useConfirm();

const loadData = async () => {
    loading.value = true;
    try {
        items.value = await listGenericTypes();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.loadError, detail: err?.message, life: 4000 });
    } finally {
        loading.value = false;
    }
};

onMounted(async () => {
    await Promise.all([loadData(), listCategories().then((items) => {
        categories.value = items.map(({ slug, labels }) => ({ slug, label: labels.de }));
    }).catch((err) => {
        toast.add({ severity: 'error', summary: 'Kategorien konnten nicht geladen werden.', detail: err.message, life: 4000 });
    })]);
});

const openAddDialog = () => {
    editingType.value = null;
    dialogVisible.value = true;
};

const openEditDialog = (row) => {
    editingType.value = row;
    dialogVisible.value = true;
};

watch(dialogVisible, (isVisible) => {
    if (!isVisible) return;
    const t = editingType.value;
    if (t) {
        form.name = t.name ?? '';
        form.slug = t.slug ?? '';
        form.description = t.description ?? '';
        form.default_category = t.default_category ?? null;
        form.schema = JSON.stringify(t.schema, null, 2);
    } else {
        Object.assign(form, emptyForm());
    }
});

const save = async () => {
    if (!form.name?.trim() || !form.slug?.trim()) {
        toast.add({ severity: 'warn', summary: TEXTS.validationError, life: 2500 });
        return;
    }
    saving.value = true;
    try {
        const payload = {
            name: form.name.trim(),
            description: form.description?.trim() || null,
            default_category: form.default_category,
        };
        if (isEdit.value) {
            await updateGenericType(editingType.value.slug, payload);
        } else {
            await createGenericType({ ...payload, slug: form.slug.trim(), schema: JSON.parse(form.schema) });
        }
        toast.add({ severity: 'success', summary: TEXTS.saveSuccess, life: 2000 });
        dialogVisible.value = false;
        await loadData();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.saveError, detail: err?.message, life: 4000 });
    } finally {
        saving.value = false;
    }
};

const publishSchema = async () => {
    saving.value = true;
    try {
        editingType.value = await publishGenericTypeSchema(editingType.value.slug, JSON.parse(form.schema));
        form.schema = JSON.stringify(editingType.value.schema, null, 2);
        toast.add({ severity: 'success', summary: 'Neue Schemaversion veröffentlicht.', life: 2000 });
        await loadData();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.saveError, detail: err.message, life: 4000 });
    } finally {
        saving.value = false;
    }
};

const handleRemove = (row) => {
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: `${TEXTS.deleteConfirmMessage}\n\n${row.name}`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.removeLabel,
        rejectLabel: TEXTS.cancelLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            try {
                await deleteGenericType(row.slug);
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
    <TileEditorContainer :header="header" icon="pi pi-th-large" v-model:category="category">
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
                :label="TEXTS.addLabel"
                icon="pi pi-plus"
                @click="openAddDialog"
            />
        </template>
        <Toast />
        <div class="type-editor">
            <DataTable
                :value="items"
                :loading="loading"
                dataKey="id"
                responsiveLayout="scroll"
                stripedRows
                paginator
                :rows="5"
                :rowsPerPageOptions="[5, 10, 25, 50]"
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                currentPageReportTemplate="{first}–{last} von {totalRecords}"
                v-model:filters="filters"
                :globalFilterFields="globalFilterFields"
                class="type-editor__table"
            >
                <template #empty>{{ TEXTS.emptyTable }}</template>
                <Column field="name" :header="TEXTS.columns.name" />
                <Column field="slug" :header="TEXTS.columns.slug" />
                <Column field="description" :header="TEXTS.columns.description" />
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
        </div>

        <Dialog
            v-model:visible="dialogVisible"
            :header="isEdit ? TEXTS.dialogEditHeader : TEXTS.dialogAddHeader"
            modal
            maximizable
            class="admin-dialog"
        >
            <div class="type-editor__form">
                <div class="type-editor__section">
                    <i class="pi pi--group pi-folder-open" aria-hidden="true"></i>
                    <div class="type-editor__field-group">
                        <div class="admin-field">
                            <label for="type_name">Name*</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-tag" aria-hidden="true"></i></InputGroupAddon>
                                <InputText id="type_name" v-model="form.name" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="type_slug">Kennung*</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-hashtag" aria-hidden="true"></i></InputGroupAddon>
                                <InputText id="type_slug" v-model="form.slug" :disabled="isEdit" />
                            </InputGroup>
                        </div>
                    </div>
                </div>

                <hr class="type-editor__divider" />

                <div class="type-editor__section">
                    <i class="pi pi--group pi-align-left" aria-hidden="true"></i>
                    <div class="type-editor__field-group">
                        <InputGroup class="type-editor__description">
                            <div class="admin-field">
                                <label for="type_description">Beschreibung</label>
                                <Textarea id="type_description" v-model="form.description" :rows="3" autoResize />
                            </div>
                        </InputGroup>
                    </div>
                </div>
            </div>

            <div class="type-editor__field-group">
                <label for="type_default_category">Standardkategorie</label>
                <Select inputId="type_default_category" v-model="form.default_category" :options="categories"
                    optionLabel="label" optionValue="slug" placeholder="Keine Standardkategorie" showClear />
                <label for="type_schema">Metadatenschema<span v-if="isEdit"> (Version {{ editingType.schema_version }})</span></label>
                <Textarea id="type_schema" v-model="form.schema" :rows="6" spellcheck="false" />
                <Button v-if="isEdit" label="Neue Schemaversion veröffentlichen" outlined :disabled="saving"
                    @click="publishSchema" />
            </div>

            <template #footer>
                <Button :label="TEXTS.cancelLabel" severity="secondary" :disabled="saving" @click="dialogVisible = false" />
                <Button :label="TEXTS.saveLabel" :loading="saving" @click="save" />
            </template>
        </Dialog>
    </TileEditorContainer>
</template>

<style lang="scss">
.type-editor {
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

    &__form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        max-width: 680px;
    }

    &__divider {
        display: block;
        height: 1px;
        border: 0;
        border-top: 1px solid var(--p-content-border-color);
        margin: 0;
        padding: 0;
    }

    &__section {
        display: flex;
        align-items: flex-start;
        gap: 0.25rem;

        .pi--group {
            margin: 0 0.5rem;
            align-self: flex-start;
            padding-top: 0.57rem;
            font-size: 1.1rem;
            color: var(--p-text-muted-color);
        }
    }

    &__field-group {
        width: 100%;
        margin-left: 0.5rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    &__description {
        align-items: stretch;

        .p-inputgroupaddon {
            align-items: flex-start;
            padding-top: 0.65rem;
        }

        .p-floatlabel,
        .p-textarea {
            width: 100%;
        }
    }
}
</style>
