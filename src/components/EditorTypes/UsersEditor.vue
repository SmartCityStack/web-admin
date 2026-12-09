<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';

import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import Toast from 'primevue/toast';
import Tag from 'primevue/tag';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import {
    getUser,
    listUsers,
    createUser,
    updateUser,
    deleteUser,
} from '@/services/usersApi.js';

import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';

defineProps({
    header: { type: String, default: 'Benutzerverwaltung' },
});

const TEXTS = {
    addLabel: 'Benutzer hinzufügen',
    editLabel: 'Bearbeiten',
    cancelLabel: 'Abbrechen',
    saveLabel: 'Speichern',
    removeLabel: 'Entfernen',
    deleteConfirmHeader: 'Benutzer löschen?',
    deleteConfirmMessage: 'Möchtest du diesen Benutzer wirklich löschen?',
    loadError: 'Benutzer konnten nicht geladen werden.',
    saveError: 'Speichern fehlgeschlagen.',
    deleteError: 'Löschen fehlgeschlagen.',
    deleteSuccess: 'Gelöscht.',
    saveSuccess: 'Gespeichert.',
    emptyTable: 'Keine Benutzer gefunden.',
    searchPlaceholder: 'Suchen…',
    dialogAddHeader: 'Neuer Benutzer',
    dialogEditHeader: 'Benutzer bearbeiten',
    validationError: 'Bitte Vor- und Nachname sowie eine gültige E-Mail angeben.',
    passwordRequired: 'Bitte ein Passwort vergeben.',
    nameTooShort: 'Geänderte Vor- und Nachnamen müssen jeweils mindestens 3 Zeichen haben.',
    passwordTooShort: 'Das neue Passwort muss mindestens 7 Zeichen haben.',
    adminStatus: 'Administratorrechte',
    columns: {
        forename: 'Vorname',
        name: 'Name',
        email: 'E-Mail',
    },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const category = ref(null);
const items = ref([]);
const loading = ref(false);

const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
});
const globalFilterFields = ['forename', 'name', 'email'];

const dialogVisible = ref(false);
const editingUser = ref(null);
const saving = ref(false);
const isEdit = computed(() => editingUser.value != null);
const currentUser = ref(null);
const canSetAdmin = computed(() => currentUser.value?.is_admin === true);
const canManageUser = (user) => canSetAdmin.value || currentUser.value?.id === user.id;

const emptyForm = () => ({ forename: '', name: '', email: '', password: '', isAdmin: false });
const form = reactive(emptyForm());

const toast = useToast();
const confirm = useConfirm();

const loadData = async () => {
    loading.value = true;
    try {
        const profile = await getUser();
        currentUser.value = profile;
        items.value = [profile];
        if (profile.is_admin === true) items.value = await listUsers();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.loadError, detail: err?.message, life: 4000 });
    } finally {
        loading.value = false;
    }
};

onMounted(loadData);

const openAddDialog = () => {
    editingUser.value = null;
    dialogVisible.value = true;
};

const openEditDialog = (row) => {
    editingUser.value = row;
    dialogVisible.value = true;
};

watch(dialogVisible, (isVisible) => {
    if (!isVisible) return;
    const u = editingUser.value;
    if (u) {
        form.forename = u.forename ?? '';
        form.name = u.name ?? '';
        form.email = u.email ?? '';
        form.password = '';
        form.isAdmin = u.is_admin === true;
    } else {
        Object.assign(form, emptyForm());
    }
});

const save = async () => {
    const name = form.name?.trim();
    const forename = form.forename?.trim();
    const email = form.email?.trim();
    if (!forename || !name || !email || !EMAIL_RE.test(email)) {
        toast.add({ severity: 'warn', summary: TEXTS.validationError, life: 3000 });
        return;
    }
    if (!isEdit.value && !form.password) {
        toast.add({ severity: 'warn', summary: TEXTS.passwordRequired, life: 3000 });
        return;
    }
    const payload = { forename, name, email };
    const user = editingUser.value;
    if (user) {
        for (const field of Object.keys(payload)) {
            if (payload[field] === user[field]?.trim()) delete payload[field];
        }
        if ([payload.forename, payload.name].some((value) => value != null && [...value].length < 3)) {
            toast.add({ severity: 'warn', summary: TEXTS.nameTooShort, life: 3000 });
            return;
        }
        if (form.password && [...form.password].length < 7) {
            toast.add({ severity: 'warn', summary: TEXTS.passwordTooShort, life: 3000 });
            return;
        }
    }
    if (form.password) payload.password = form.password;
    if (canSetAdmin.value && (user ? form.isAdmin !== (user.is_admin === true) : form.isAdmin)) {
        payload.is_admin = form.isAdmin;
    }
    if (user && Object.keys(payload).length === 0) {
        dialogVisible.value = false;
        return;
    }

    saving.value = true;
    try {
        if (user) {
            await updateUser({ id: user.id, ...payload });
        } else {
            await createUser(payload);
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

const handleRemove = (row) => {
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: `${TEXTS.deleteConfirmMessage}\n\n${formatName(row)} (${row.email})`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.removeLabel,
        rejectLabel: TEXTS.cancelLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            try {
                await deleteUser(row.id);
                toast.add({ severity: 'success', summary: TEXTS.deleteSuccess, life: 2000 });
                await loadData();
            } catch (err) {
                toast.add({ severity: 'error', summary: TEXTS.deleteError, detail: err?.message, life: 4000 });
            }
        },
    });
};

const formatName = (g) => [
    [g.forename, g.name].filter(Boolean).join(' '),
].filter((part) => part && part.trim().length > 0).join(', ');
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-users" v-model:category="category">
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
        <div class="user-editor">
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
                class="user-editor__table"
            >
                <template #empty>{{ TEXTS.emptyTable }}</template>
                <Column :header="TEXTS.columns.name">
                    <template #body="{ data }">{{ formatName(data) }}</template>
                </Column>
                <Column field="email" :header="TEXTS.columns.email" />
                <Column field="is_admin" :header="TEXTS.adminStatus" sortable>
                    <template #body="{ data }">
                        <Tag :value="data.is_admin ? 'Ja' : 'Nein'"
                            :severity="data.is_admin ? 'info' : 'secondary'" />
                    </template>
                </Column>
                <Column header="" class="actions-col">
                    <template #body="{ data }">
                        <div v-if="canManageUser(data)" class="admin-row-actions">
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
            <div class="user-editor__form">
                <div v-if="canSetAdmin" class="user-editor__admin">
                    <Checkbox v-model="form.isAdmin" binary inputId="user_is_admin" :disabled="saving" />
                    <label for="user_is_admin">{{ TEXTS.adminStatus }}</label>
                </div>
                <p v-else-if="editingUser">
                    {{ TEXTS.adminStatus }} · {{ editingUser.is_admin ? 'Ja' : 'Nein' }}
                </p>
                <div class="user-editor__section">
                    <i class="pi pi--group pi-user" aria-hidden="true"></i>
                    <div class="user-editor__field-group">
                        <div class="admin-field">
                            <label for="user_name">Name*</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-id-card" aria-hidden="true"></i></InputGroupAddon>
                                <InputText id="user_name" v-model="form.name" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="fore_name">Vorname*</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-id-card" aria-hidden="true"></i></InputGroupAddon>
                                <InputText id="fore_name" v-model="form.forename" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="user_email">E-Mail*</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-envelope" aria-hidden="true"></i></InputGroupAddon>
                                <InputText id="user_email" v-model="form.email" type="email" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="user_password">{{ isEdit ? 'Passwort (leer = unverändert)' : 'Passwort*' }}</label>
                            <InputGroup>
                                <InputGroupAddon><i class="pi pi-key" aria-hidden="true"></i></InputGroupAddon>
                                <Password
                                    inputId="user_password"
                                    v-model="form.password"
                                    :feedback="false"
                                    toggleMask
                                    autocomplete="new-password"
                                    fluid
                                />
                            </InputGroup>
                        </div>
                    </div>
                </div>
            </div>

            <template #footer>
                <small class="user-editor__footer-hint">* Pflichtfelder</small>
                <Button :label="TEXTS.cancelLabel" severity="secondary" :disabled="saving" @click="dialogVisible = false" />
                <Button :label="TEXTS.saveLabel" :loading="saving" @click="save" />
            </template>
        </Dialog>
    </TileEditorContainer>
</template>

<style lang="scss">
.user-editor {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;

    &__admin {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }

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

    &__section {
        display: flex;
        align-items: flex-start;
        gap: 0.25rem;
        padding-top: .5rem;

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

        .p-floatlabel,
        .p-password,
        .p-password-input,
        .p-select {
            width: 100%;
        }
    }

    &__footer-hint {
        margin-right: auto;
        color: var(--p-text-muted-color);
        font-size: 0.75rem;
    }
}

.p-dialog-footer:has(.user-editor__footer-hint) {
    display: flex;
    align-items: center;
}
</style>
