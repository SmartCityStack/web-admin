<script setup>
import { ref, reactive, computed, watch } from 'vue';

import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import FileUpload from 'primevue/fileupload';
import DataView from 'primevue/dataview';
import Tag from 'primevue/tag';
import Skeleton from 'primevue/skeleton';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import { useToast } from 'primevue/usetoast';

import { listMedia, uploadMedia } from '@/services/mediaLibraryApi.js';
import MediaThumbnail from '@/components/EditorShared/MediaThumbnail.vue';
import { classifyMedia, MEDIA_ACCEPT } from '@/constants/mediaTypes.js';

const props = defineProps({
    // Attachments already chosen on the host form, used to pre-select cards.
    selected: { type: Array, default: () => [] },
});

const emit = defineEmits(['apply']);

const visible = defineModel('visible', { type: Boolean, default: false });

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB — mirrors the Medienbibliothek limit.
const ACCEPT = MEDIA_ACCEPT;

const TEXTS = {
    header: 'Aus Medienbibliothek wählen',
    searchPlaceholder: 'Medien durchsuchen…',
    chooseLabel: 'Datei wählen',
    uploadLabel: 'Veröffentlichen',
    cancelLabel: 'Verwerfen',
    dragHint: 'Neue Dateien hierher ziehen',
    dragSubtitle: 'oder „Datei wählen“ · Bilder, PDF, Word, Excel, ODF …',
    empty: 'Noch keine Medien in der Bibliothek.',
    emptyFiltered: 'Keine Medien passen zur Suche.',
    loadError: 'Bibliothek konnte nicht geladen werden.',
    uploadError: 'Upload fehlgeschlagen.',
    uploadSuccess: (n) => (n === 1 ? 'Datei hochgeladen.' : `${n} Dateien hochgeladen.`),
    cancel: 'Abbrechen',
    apply: 'Übernehmen',
};

const toast = useToast();

const media = ref([]);
const loading = ref(false);
const uploading = ref(false);
const search = ref('');
const uploadRef = ref(null);

// id -> { id, url, name, mime }. Holds the picker's working selection so a
// chosen item survives a list refresh / search filtering.
const selectedMap = reactive({});

const selectedCount = computed(() => Object.keys(selectedMap).length);

const kindOf = (item) => classifyMedia(item);

const badgeSeverity = (item) => {
    const { isImage, kind } = kindOf(item);
    if (!isImage) return 'secondary';
    return kind === 'svg' ? 'info' : 'success';
};

const toAttachment = (item) => ({
    id: item.id,
    url: item.url,
    name: item.name,
    mime: item.mime,
});

const filteredMedia = computed(() => {
    const term = search.value.trim().toLowerCase();
    if (!term) return media.value;
    return media.value.filter(
        (item) =>
            item.name?.toLowerCase().includes(term)
    );
});

const isSelected = (item) => Object.prototype.hasOwnProperty.call(selectedMap, item.id);

const toggle = (item) => {
    if (isSelected(item)) {
        delete selectedMap[item.id];
    } else {
        selectedMap[item.id] = toAttachment(item);
    }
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

// customUpload: FileUpload only collects/validates; transfer goes through the
// shared API service. Freshly uploaded files are auto-selected so the user
// doesn't have to hunt for them in the grid afterwards.
const onUpload = async (event) => {
    const files = event.files ?? [];
    if (files.length === 0) return;
    uploading.value = true;
    try {
        const uploaded = await uploadMedia(files);
        for (const item of uploaded) selectedMap[item.id] = toAttachment(item);
        toast.add({ severity: 'success', summary: TEXTS.uploadSuccess(uploaded.length), life: 2500 });
        uploadRef.value?.clear();
        await loadMedia();
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.uploadError, detail: err?.message, life: 4000 });
    } finally {
        uploading.value = false;
    }
};

const apply = () => {
    emit('apply', Object.values(selectedMap));
    visible.value = false;
};

watch(visible, (isVisible) => {
    if (!isVisible) return;
    for (const key of Object.keys(selectedMap)) delete selectedMap[key];
    for (const a of props.selected ?? []) {
        if (a?.id != null) selectedMap[a.id] = { id: a.id, url: a.url, name: a.name, mime: a.mime };
    }
    search.value = '';
    loadMedia();
});
</script>

<template>
    <Dialog
        v-model:visible="visible"
        :header="TEXTS.header"
        modal
        maximizable
        class="admin-dialog admin-dialog--media"
    >
        <div class="media-picker">
            <FileUpload
                ref="uploadRef"
                customUpload
                :multiple="true"
                :accept="ACCEPT"
                :maxFileSize="MAX_FILE_SIZE"
                :chooseLabel="TEXTS.chooseLabel"
                :uploadLabel="TEXTS.uploadLabel"
                :cancelLabel="TEXTS.cancelLabel"
                :showUploadButton="true"
                :showCancelButton="true"
                :disabled="uploading"
                class="media-picker__upload"
                @uploader="onUpload"
            >
                <template #empty>
                    <div class="media-picker__dropzone">
                        <i class="pi pi-cloud-upload"></i>
                        <strong>{{ TEXTS.dragHint }}</strong>
                        <span>{{ TEXTS.dragSubtitle }}</span>
                    </div>
                </template>
            </FileUpload>

            <IconField class="media-picker__search">
                <InputIcon class="pi pi-search" />
                <InputText v-model="search" :placeholder="TEXTS.searchPlaceholder" fluid />
            </IconField>

            <div v-if="loading" class="media-picker__grid">
                <Skeleton v-for="n in 8" :key="n" height="11rem" borderRadius="12px" />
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
                    <div class="media-picker__placeholder">
                        <i class="pi pi-images"></i>
                        <span>{{ search ? TEXTS.emptyFiltered : TEXTS.empty }}</span>
                    </div>
                </template>

                <template #grid="{ items }">
                    <div class="media-picker__grid">
                        <button
                            v-for="item in items"
                            :key="item.id"
                            type="button"
                            class="media-tile"
                            :class="{ 'media-tile--selected': isSelected(item) }"
                            :aria-pressed="isSelected(item)"
                            @click="toggle(item)"
                        >
                            <span class="media-tile__check" aria-hidden="true">
                                <i class="pi pi-check"></i>
                            </span>
                            <span class="media-tile__thumb">
                                <MediaThumbnail v-if="kindOf(item).isImage" :item="item" />
                                <i v-else class="media-tile__file" :class="kindOf(item).icon" aria-hidden="true"></i>
                                <Tag
                                    :value="kindOf(item).label"
                                    :severity="badgeSeverity(item)"
                                    class="media-tile__badge"
                                />
                            </span>
                            <span class="media-tile__name" :title="item.name">{{ item.name }}</span>
                        </button>
                    </div>
                </template>
            </DataView>
        </div>

        <template #footer>
            <small class="media-picker__count">{{ selectedCount }} ausgewählt</small>
            <Button :label="TEXTS.cancel" severity="secondary" @click="visible = false" />
            <Button :label="`${TEXTS.apply} (${selectedCount})`" icon="pi pi-check" @click="apply" />
        </template>
    </Dialog>
</template>

<style lang="scss" scoped>
.media-picker {
    display: flex;
    flex-direction: column;
    gap: 1rem;

    &__upload {
        :deep(.p-fileupload-content) {
            padding: 0;
        }
    }

    &__dropzone {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        padding: 1.5rem 1rem;
        text-align: center;
        color: var(--p-text-muted-color);

        .pi {
            font-size: 1.7rem;
            margin-bottom: 0.25rem;
        }

        strong {
            color: var(--p-text-color);
        }

        span {
            font-size: 0.8rem;
        }
    }

    &__search {
        width: 100%;
    }

    &__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 0.85rem;
        width: 100%;
    }

    &__placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 2.5rem 1rem;
        color: var(--p-text-muted-color);

        .pi {
            font-size: 2rem;
            opacity: 0.6;
        }
    }

    &__count {
        margin-right: auto;
        color: var(--p-text-muted-color);
    }
}

.media-tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.4rem;
    margin: 0;
    border-radius: 12px;
    border: 2px solid var(--p-content-border-color);
    background: var(--p-content-background);
    cursor: pointer;
    text-align: left;
    transition: border-color 140ms ease, box-shadow 140ms ease;

    &:hover {
        border-color: var(--p-primary-color);
    }

    &--selected {
        border-color: var(--p-primary-color);
        box-shadow: 0 0 0 1px var(--p-primary-color);
    }

    &__thumb {
        position: relative;
        aspect-ratio: 4 / 3;
        display: flex;
        align-items: center;
        justify-content: center;
        background: repeating-conic-gradient(var(--p-content-hover-background) 0 25%, var(--p-content-background) 0 50%) 50% / 16px 16px;
        border-radius: 8px;
        overflow: hidden;

        img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }
    }

    &__file {
        font-size: 2.6rem;
        color: var(--p-text-muted-color);
    }

    &__badge {
        position: absolute;
        top: 0.3rem;
        left: 0.3rem;
    }

    &__check {
        position: absolute;
        top: 0.55rem;
        right: 0.55rem;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 1.4rem;
        height: 1.4rem;
        border-radius: 999px;
        background: var(--p-content-background);
        border: 2px solid var(--p-content-border-color);
        color: transparent;
        font-size: 0.7rem;
    }

    &--selected &__check {
        background: var(--p-primary-color);
        border-color: var(--p-primary-color);
        color: var(--p-primary-contrast-color);
    }

    &__name {
        font-size: 0.78rem;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}
</style>
