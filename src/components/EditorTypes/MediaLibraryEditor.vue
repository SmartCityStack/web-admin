<script setup>
import { ref, computed, onMounted } from 'vue';

import Button from 'primevue/button';
import FileUpload from 'primevue/fileupload';
import DataView from 'primevue/dataview';
import MediaThumbnail from '@/components/EditorShared/MediaThumbnail.vue';
import Tag from 'primevue/tag';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import Skeleton from 'primevue/skeleton';
import Toast from 'primevue/toast';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';

import { listMedia, uploadMedia, deleteMedia } from '@/services/mediaLibraryApi.js';
import { mediaUrl } from '@/utils/mediaUrl.js';
import { classifyMedia, MEDIA_ACCEPT } from '@/constants/mediaTypes.js';

defineProps({
    header: { type: String, default: 'Medienbibliothek' },
});

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB — documents (PDF/DOCX) run larger than icons.
const ACCEPT = MEDIA_ACCEPT;

const TEXTS = {
    searchPlaceholder: 'Medien durchsuchen…',
    chooseLabel: 'Auswählen',
    uploadLabel: 'Veröffentlichen',
    cancelLabel: 'Verwerfen',
    dragHint: 'Dateien hierher ziehen',
    dragSubtitle: 'oder „Auswählen“ klicken · Bilder, PDF, Word, Excel, ODF …',
    empty: 'Noch keine Dateien in der Bibliothek.',
    emptyFiltered: 'Keine Dateien passen zur Suche.',
    loadError: 'Bibliothek konnte nicht geladen werden.',
    uploadError: 'Upload fehlgeschlagen.',
    uploadSuccess: (n) => (n === 1 ? 'Datei hochgeladen.' : `${n} Dateien hochgeladen.`),
    deleteConfirmHeader: 'Datei löschen?',
    deleteConfirmMessage: 'Diese Datei wird dauerhaft aus der Bibliothek entfernt.',
    deleteLabel: 'Löschen',
    cancelDeleteLabel: 'Abbrechen',
    deleteSuccess: 'Datei gelöscht.',
    deleteError: 'Löschen fehlgeschlagen.',
    copyAction: 'Datei-URL kopieren',
    copySuccess: 'URL in die Zwischenablage kopiert.',
    copyError: 'URL konnte nicht kopiert werden.',
    invalidSize: '{0}: Datei zu groß — maximal {1}.',
    invalidType: '{0}: nicht unterstütztes Format. Bitte ein Bild oder Dokument wählen.',
};

const toast = useToast();
const confirm = useConfirm();

const media = ref([]);
const loading = ref(false);
const uploading = ref(false);
const search = ref('');
const uploadRef = ref(null);

const filteredMedia = computed(() => {
    const term = search.value.trim().toLowerCase();
    if (!term) return media.value;
    return media.value.filter(
        (item) =>
            item.name?.toLowerCase().includes(term)
    );
});

const kindOf = (item) => classifyMedia(item);

const badgeSeverity = (item) => {
    const { isImage, kind } = kindOf(item);
    if (!isImage) return 'secondary';
    return kind === 'svg' ? 'info' : 'success';
};

const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let value = bytes;
    while (value >= 1024 && i < units.length - 1) {
        value /= 1024;
        i++;
    }
    return `${value.toFixed(value < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
};

const loadMedia = async () => {
    loading.value = true;
    try {
        media.value = await listMedia();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.loadError, detail: err?.message, life: 4000 });
    } finally {
        loading.value = false;
    }
};

onMounted(loadMedia);

// customUpload handler: the FileUpload only collects/validates files; we own
// the actual transfer so it goes through the shared API service.
const onUpload = async (event) => {
    const files = event.files ?? [];
    if (files.length === 0) return;
    uploading.value = true;
    try {
        await uploadMedia(files);
        toast.add({ severity: 'success', summary: TEXTS.uploadSuccess(files.length), life: 2500 });
        uploadRef.value?.clear();
        await loadMedia();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.uploadError, detail: err?.message, life: 4000 });
    } finally {
        uploading.value = false;
    }
};

const handleRemove = (item) => {
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: `${TEXTS.deleteConfirmMessage}\n\n${item.name}`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.deleteLabel,
        rejectLabel: TEXTS.cancelDeleteLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            try {
                await deleteMedia(item.id);
                media.value = media.value.filter((m) => m.id !== item.id);
                toast.add({ severity: 'success', summary: TEXTS.deleteSuccess, life: 2000 });
            } catch (err) {
                toast.add({ severity: 'error', summary: TEXTS.deleteError, detail: err?.message, life: 4000 });
            }
        },
    });
};

const copyUrl = async (item) => {
    try {
        await navigator.clipboard.writeText(mediaUrl(item.url));
        toast.add({ severity: 'success', summary: TEXTS.copySuccess, life: 2000 });
    } catch {
        toast.add({ severity: 'error', summary: TEXTS.copyError, life: 3000 });
    }
};
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-images">
        <template #top-left>
            <Button
                icon="pi pi-refresh"
                severity="secondary"
                outlined
                :loading="loading"
                aria-label="Aktualisieren"
                @click="loadMedia"
            />
        </template>
        <template #search>
            <IconField>
                <InputIcon class="pi pi-search" />
                <InputText v-model="search" :placeholder="TEXTS.searchPlaceholder" fluid />
            </IconField>
        </template>
        <Toast />

        <div class="media-library">
            <FileUpload
                ref="uploadRef"
                customUpload
                :multiple="true"
                :accept="ACCEPT"
                :maxFileSize="MAX_FILE_SIZE"
                :invalidFileSizeMessage="TEXTS.invalidSize"
                :invalidFileTypeMessage="TEXTS.invalidType"
                :chooseLabel="TEXTS.chooseLabel"
                :uploadLabel="TEXTS.uploadLabel"
                :cancelLabel="TEXTS.cancelLabel"
                :showUploadButton="true"
                :showCancelButton="true"
                :disabled="uploading"
                class="media-library__upload"
                @uploader="onUpload"
            >
                <template #empty>
                    <div class="media-library__dropzone">
                        <i class="pi pi-cloud-upload"></i>
                        <strong>{{ TEXTS.dragHint }}</strong>
                        <span>{{ TEXTS.dragSubtitle }}</span>
                    </div>
                </template>
            </FileUpload>

            <div v-if="loading" class="media-library__grid">
                <Skeleton v-for="n in 8" :key="n" height="13rem" borderRadius="12px" />
            </div>

            <DataView
                v-else
                :value="filteredMedia"
                layout="grid"
                dataKey="id"
                paginator
                :rows="12"
                :rowsPerPageOptions="[12, 24, 48]"
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                currentPageReportTemplate="{first}–{last} von {totalRecords}"
            >
                <template #empty>
                    <div class="media-library__placeholder">
                        <i class="pi pi-images"></i>
                        <span>{{ search ? TEXTS.emptyFiltered : TEXTS.empty }}</span>
                    </div>
                </template>

                <template #grid="{ items }">
                    <div class="media-library__grid">
                        <figure v-for="item in items" :key="item.id" class="media-card">
                            <div class="media-card__thumb">
                                <MediaThumbnail v-if="kindOf(item).isImage" :item="item" zoom imageClass="media-card__img" />
                                <a
                                    v-else
                                    class="media-card__file"
                                    :href="mediaUrl(item.url)"
                                    target="_blank"
                                    rel="noopener"
                                    :aria-label="item.name"
                                    v-tooltip.bottom="'Öffnen'"
                                >
                                    <i :class="kindOf(item).icon" aria-hidden="true"></i>
                                </a>
                                <Tag
                                    :value="kindOf(item).label"
                                    :severity="badgeSeverity(item)"
                                    class="media-card__badge"
                                />
                            </div>
                            <figcaption class="media-card__meta">
                                <span class="media-card__name" :title="item.name">{{ item.name }}</span>
                                <small class="media-card__size">{{ formatSize(item.size) }}</small>
                            </figcaption>
                            <div class="media-card__actions">
                                <Button
                                    text
                                    rounded
                                    icon="pi pi-copy"
                                    :aria-label="TEXTS.copyAction"
                                    v-tooltip.bottom="TEXTS.copyAction"
                                    @click="copyUrl(item)"
                                />
                                <Button
                                    text
                                    rounded
                                    severity="danger"
                                    icon="pi pi-trash"
                                    :aria-label="TEXTS.deleteLabel"
                                    v-tooltip.bottom="TEXTS.deleteLabel"
                                    @click="handleRemove(item)"
                                />
                            </div>
                        </figure>
                    </div>
                </template>
            </DataView>
        </div>
    </TileEditorContainer>
</template>

<style lang="scss">
.media-library {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;

    &__upload {
        .p-fileupload-content {
            padding: 0;
        }
    }

    &__dropzone {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        padding: 2rem 1rem;
        text-align: center;
        color: var(--p-text-muted-color);

        .pi {
            font-size: 1.9rem;
            margin-bottom: 0.25rem;
        }

        strong {
            color: var(--p-text-color);
        }

        span {
            font-size: 0.8rem;
        }
    }

    &__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 1rem;
        width: 100%;
    }

    &__placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 3rem 1rem;
        color: var(--p-text-muted-color);

        .pi {
            font-size: 2.25rem;
            opacity: 0.6;
        }
    }
}

.media-card {
    position: relative;
    margin: 0;
    display: flex;
    flex-direction: column;
    border-radius: 12px;
    border: 1px solid var(--p-content-border-color);
    background: var(--p-content-background);
    overflow: hidden;
    transition: box-shadow 160ms ease, border-color 160ms ease;

    &:hover {
        border-color: var(--p-primary-color);
        box-shadow: 0 4px 16px var(--app-shadow);
    }

    &__thumb {
        position: relative;
        aspect-ratio: 4 / 3;
        display: flex;
        align-items: center;
        justify-content: center;
        background:
            repeating-conic-gradient(var(--p-content-hover-background) 0 25%, var(--p-content-background) 0 50%) 50% / 20px 20px;
        padding: 0.75rem;

        .p-image {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
    }

    &__img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
    }

    &__file {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        color: var(--p-text-muted-color);
        text-decoration: none;
        transition: color 140ms ease;

        .pi {
            font-size: 3rem;
        }

        &:hover {
            color: var(--p-primary-color);
        }
    }

    &__badge {
        position: absolute;
        top: 0.5rem;
        left: 0.5rem;
    }

    &__meta {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        padding: 0.6rem 0.75rem 0.5rem;
        min-width: 0;
    }

    &__name {
        font-size: 0.85rem;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    &__size {
        color: var(--p-text-muted-color);
        font-size: 0.72rem;
    }

    &__actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.15rem;
        padding: 0 0.4rem 0.4rem;
        margin-top: auto;
    }
}
</style>
