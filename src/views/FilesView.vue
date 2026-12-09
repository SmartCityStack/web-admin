<script setup>
import { computed, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Message from 'primevue/message';
import Tag from 'primevue/tag';
import Toast from 'primevue/toast';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { classifyMedia } from '@/constants/mediaTypes.js';
import {
    deleteFile, downloadFile, listFiles, MAX_FILE_SIZE, updateFileVisibility, uploadFile,
} from '@/services/filesApi.js';

const confirm = useConfirm();
const toast = useToast();
const files = ref([]);
const nextCursor = ref(null);
const listError = ref('');
const loaded = ref(false);
const loading = ref(false);
const actionPending = ref(false);
const selectedFile = ref(null);
const isPublic = ref(false);
const uploadForm = ref(null);
const busy = computed(() => loading.value || actionPending.value);
const numberFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });

function formatSize(bytes) {
    if (bytes >= 1024 ** 2) return numberFormat.format(bytes / 1024 ** 2) + ' MB';
    if (bytes >= 1024) return numberFormat.format(bytes / 1024) + ' KB';
    return numberFormat.format(bytes) + ' B';
}

function errorDetail(error) {
    if (error.status === 403) return 'Die Dateiverwaltung erfordert Administratorrechte.';
    if (error.status === 401) return 'Bitte melde dich erneut an.';
    if (error.status === 0) return 'Die Datei-API ist derzeit nicht erreichbar.';
    return error.message;
}

async function loadFiles(cursor = null) {
    if (busy.value) return;
    loading.value = true;
    listError.value = '';
    try {
        const page = await listFiles(cursor);
        files.value = cursor ? [...files.value, ...page.files] : page.files;
        nextCursor.value = page.nextCursor;
        loaded.value = true;
    } catch (error) {
        listError.value = errorDetail(error);
    } finally {
        loading.value = false;
    }
}

onMounted(() => loadFiles());

async function runAction(action, failureMessage, successMessage) {
    if (busy.value) return;
    actionPending.value = true;
    try {
        await action();
        if (successMessage) toast.add({ severity: 'success', summary: successMessage, life: 2500 });
    } catch (error) {
        toast.add({ severity: 'error', summary: failureMessage, detail: errorDetail(error), life: 4500 });
    } finally {
        actionPending.value = false;
    }
}

function handleUpload() {
    const file = selectedFile.value;
    if (!file || busy.value) return;
    if (file.size > MAX_FILE_SIZE) {
        toast.add({ severity: 'error', summary: 'Dateien dürfen höchstens 10 MB groß sein.', life: 4000 });
        return;
    }
    return runAction(async () => {
        const uploaded = await uploadFile(file, isPublic.value);
        files.value = [uploaded, ...files.value];
        uploadForm.value?.reset();
        selectedFile.value = null;
        isPublic.value = false;
    }, 'Upload fehlgeschlagen.', 'Datei hochgeladen.');
}

function changeVisibility(file) {
    const makePublic = !file.is_public;
    confirm.require({
        header: makePublic ? 'Datei öffentlich machen?' : 'Datei privat machen?',
        message: makePublic
            ? `„${file.name}“ kann anschließend über den Download-Link ohne Anmeldung heruntergeladen werden.`
            : `„${file.name}“ kann anschließend nur noch von Administratoren heruntergeladen werden.`,
        icon: makePublic ? 'pi pi-globe' : 'pi pi-lock',
        acceptProps: { label: makePublic ? 'Öffentlich machen' : 'Privat machen' },
        rejectProps: { label: 'Abbrechen', severity: 'secondary' },
        accept: () => runAction(async () => {
            const updated = await updateFileVisibility(file.id, makePublic);
            files.value = files.value.map((item) => item.id === updated.id ? updated : item);
        }, 'Sichtbarkeit konnte nicht geändert werden.', 'Sichtbarkeit geändert.'),
    });
}

function removeFile(file) {
    confirm.require({
        header: 'Datei löschen?',
        message: `„${file.name}“ wird aus der Dateiverwaltung entfernt. Der Download-Link funktioniert anschließend nicht mehr.`,
        icon: 'pi pi-exclamation-triangle',
        acceptProps: { label: 'Löschen', severity: 'danger' },
        rejectProps: { label: 'Abbrechen', severity: 'secondary' },
        accept: () => runAction(async () => {
            await deleteFile(file.id);
            files.value = files.value.filter((item) => item.id !== file.id);
        }, 'Datei konnte nicht gelöscht werden.', 'Datei gelöscht.'),
    });
}

function saveDownload(file) {
    return runAction(async () => {
        const blob = await downloadFile(file.id);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'Download fehlgeschlagen.');
}
</script>

<template>
    <main class="files-view">
        <TileEditorContainer header="Dateien" icon="pi pi-folder">
            <template #top-left>
                <Button label="Aktualisieren" icon="pi pi-refresh" severity="secondary" outlined
                    :disabled="busy" @click="loadFiles()" />
            </template>
            <template v-if="loaded" #primary>
                <Button type="submit" form="files-upload-form" label="Hochladen" icon="pi pi-upload"
                    :disabled="busy || !selectedFile" />
            </template>
            <Toast />

            <form v-if="loaded" id="files-upload-form" ref="uploadForm" class="files-view__upload" @submit.prevent="handleUpload">
                <label class="files-view__input">
                    <span>Datei auswählen <small>(max. 10 MB)</small></span>
                    <input type="file" required :disabled="busy"
                        @change="selectedFile = $event.target.files[0] ?? null" />
                </label>
                <div class="files-view__visibility">
                    <Checkbox v-model="isPublic" binary inputId="file-upload-public" :disabled="busy" />
                    <label for="file-upload-public">Öffentlich</label>
                </div>
            </form>

            <Message v-if="listError" severity="error" :closable="false">{{ listError }}</Message>

            <DataTable v-if="loaded || loading" :value="files" :loading="loading" dataKey="id"
                tableStyle="min-width: 34rem" stripedRows>
                <template #empty>Keine Dateien vorhanden.</template>
                <Column header="Dateiname">
                    <template #body="{ data }">
                        <span class="files-view__name">
                            <i :class="classifyMedia({ name: data.name, mime: data.mime_type }).icon" aria-hidden="true"></i>
                            {{ data.name }}
                        </span>
                    </template>
                </Column>
                <Column header="Größe">
                    <template #body="{ data }">{{ formatSize(data.size) }}</template>
                </Column>
                <Column header="Sichtbarkeit">
                    <template #body="{ data }">
                        <Tag :value="data.is_public ? 'Öffentlich' : 'Privat'"
                            :severity="data.is_public ? 'info' : 'secondary'" />
                    </template>
                </Column>
                <Column header="Aktionen">
                    <template #body="{ data }">
                        <div class="admin-row-actions">
                            <Button icon="pi pi-download" text rounded :disabled="busy"
                                aria-label="Herunterladen" v-tooltip.bottom="'Herunterladen'"
                                @click="saveDownload(data)" />
                            <Button :icon="data.is_public ? 'pi pi-lock' : 'pi pi-globe'" text rounded :disabled="busy"
                                :aria-label="data.is_public ? 'Privat machen' : 'Öffentlich machen'"
                                v-tooltip.bottom="data.is_public ? 'Privat machen' : 'Öffentlich machen'"
                                @click="changeVisibility(data)" />
                            <Button icon="pi pi-trash" text rounded severity="danger" :disabled="busy"
                                aria-label="Löschen" v-tooltip.bottom="'Löschen'" @click="removeFile(data)" />
                        </div>
                    </template>
                </Column>
            </DataTable>

            <div v-if="nextCursor" class="files-view__more">
                <Button label="Weitere Dateien laden" icon="pi pi-angle-down" severity="secondary" outlined
                    :disabled="busy" @click="loadFiles(nextCursor)" />
            </div>
        </TileEditorContainer>
    </main>
</template>

<style scoped>
.files-view__upload,
.files-view__more {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 1rem;
    margin-bottom: 1rem;
}

.files-view__input {
    display: grid;
    gap: 0.25rem;
    min-width: 0;
}

.files-view__input input {
    max-width: 100%;
    font: inherit;
}

.files-view__input small {
    color: var(--p-text-muted-color);
}

.files-view__visibility {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.files-view__visibility {
    align-self: center;
}

.files-view__name {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    overflow-wrap: anywhere;
}

.files-view__name i {
    color: var(--p-text-muted-color);
}

.files-view__more {
    margin: 1rem 0 0;
}
</style>
