<template>
    <div class="icon-upload" :class="{ 'has-icon': !!preview, 'is-dragging': isDragging, 'is-invalid': !!error }">
        <Toast />

        <input
            ref="fileInput"
            type="file"
            class="icon-upload__input"
            :accept="accept"
            @change="onFileChange"
        />

        <div
            class="icon-upload__dropzone"
            role="button"
            tabindex="0"
            :aria-label="preview ? TEXTS.ariaChange : TEXTS.ariaUpload"
            @click="openPicker"
            @keydown.enter.prevent="openPicker"
            @keydown.space.prevent="openPicker"
            @dragenter.prevent="onDragEnter"
            @dragover.prevent="onDragOver"
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDrop"
        >
            <template v-if="preview">
                <div class="icon-upload__preview">
                    <img :src="preview.previewSrc" :alt="preview.name" />
                </div>

                <div class="icon-upload__overlay">
                    <button type="button" class="icon-upload__action" @click.stop="openPicker" :aria-label="TEXTS.ariaReplace" :title="TEXTS.actionReplaceTitle">
                        <i class="pi pi-sync"></i>
                    </button>
                    <button type="button" class="icon-upload__action icon-upload__action--danger" @click.stop="clear" :aria-label="TEXTS.ariaRemove" :title="TEXTS.actionRemoveTitle">
                        <i class="pi pi-trash"></i>
                    </button>
                </div>

                <div class="icon-upload__meta" :title="preview.name">
                    <span class="icon-upload__name">{{ preview.name }}</span>
                    <span class="icon-upload__size">{{ formatSize(preview.size) }}</span>
                </div>
            </template>

            <template v-else>
                <div class="icon-upload__placeholder">
                    <i class="pi pi-cloud-upload icon-upload__cloud"></i>
                    <div class="icon-upload__hint">
                        <strong>{{ TEXTS.placeholderTitle }}</strong>
                        <span>{{ TEXTS.placeholderSubtitle }}</span>
                    </div>
                    <small class="icon-upload__formats">{{ TEXTS.formatsLabel(formatSize(maxFileSize)) }}</small>
                </div>
            </template>
        </div>

        <p v-if="error" class="icon-upload__error">
            <i class="pi pi-exclamation-triangle"></i>
            {{ error }}
        </p>
    </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import Toast from 'primevue/toast';
import { useToast } from 'primevue/usetoast';

// All user-facing strings live here so they can be tweaked or translated in one place.
const TEXTS = {
    ariaUpload: 'Icon hochladen',
    ariaChange: 'Icon ändern',
    ariaReplace: 'Icon ersetzen',
    ariaRemove: 'Icon entfernen',
    actionReplaceTitle: 'Ersetzen',
    actionRemoveTitle: 'Entfernen',
    placeholderTitle: 'Icon hierher ziehen',
    placeholderSubtitle: 'oder klicken zum Auswählen',
    formatsLabel: (maxSize) => `SVG, PNG, JPG, WEBP · max. ${maxSize}`,
    errorUnsupported: 'Nicht unterstütztes Dateiformat. Bitte SVG oder Bild verwenden.',
    errorTooLarge: (maxSize) => `Datei zu groß. Maximal ${maxSize}.`,
    errorReadFailed: 'Datei konnte nicht gelesen werden.',
    toastSuccessTitle: 'Icon hochgeladen',
    toastErrorTitle: 'Upload fehlgeschlagen',
};

const props = defineProps({
    modelValue: { type: Object, default: null },
    accept: { type: String, default: 'image/svg+xml,image/png,image/jpeg,image/webp,image/gif' },
    maxFileSize: { type: Number, default: 10_000_000 },
});

const emit = defineEmits(['update:modelValue', 'upload', 'error']);

const toast = useToast();
const fileInput = ref(null);
const preview = ref(props.modelValue);
const isDragging = ref(0);
const error = ref('');

watch(
    () => props.modelValue,
    (val) => {
        preview.value = val;
    }
);

const openPicker = () => {
    fileInput.value?.click();
};

const onFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) handleFile(file);
    event.target.value = '';
};

const onDragEnter = () => {
    isDragging.value++;
};

const onDragOver = () => {
    if (!isDragging.value) isDragging.value = 1;
};

const onDragLeave = () => {
    isDragging.value = Math.max(0, isDragging.value - 1);
};

const onDrop = (event) => {
    isDragging.value = 0;
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
};

const handleFile = (file) => {
    error.value = '';

    const accepted = props.accept.split(',').map((s) => s.trim());
    const isAccepted = accepted.some((pattern) => {
        if (pattern.endsWith('/*')) return file.type.startsWith(pattern.slice(0, -1));
        return file.type === pattern;
    });

    if (!isAccepted) {
        showError(TEXTS.errorUnsupported);
        return;
    }

    if (file.size > props.maxFileSize) {
        showError(TEXTS.errorTooLarge(formatSize(props.maxFileSize)));
        return;
    }

    const reader = new FileReader();
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    reader.onload = () => {
        const dataUrl = reader.result;
        const result = {
            kind: isSvg ? 'svg' : 'image',
            src: dataUrl,
            previewSrc: dataUrl,
            name: file.name,
            size: file.size,
            type: file.type || (isSvg ? 'image/svg+xml' : ''),
            file,
        };
        preview.value = result;
        emit('update:modelValue', result);
        emit('upload', result);
        toast.add({ severity: 'success', summary: TEXTS.toastSuccessTitle, detail: file.name, life: 2500 });
    };
    reader.onerror = () => showError(TEXTS.errorReadFailed);

    reader.readAsDataURL(file);
};

const clear = () => {
    preview.value = null;
    error.value = '';
    emit('update:modelValue', null);
};

const showError = (message) => {
    error.value = message;
    emit('error', message);
    toast.add({ severity: 'error', summary: TEXTS.toastErrorTitle, detail: message, life: 3500 });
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
</script>

<style lang="scss" scoped>
.icon-upload {
    display: inline-flex;
    flex-direction: column;
    gap: 0.5rem;

    &__input {
        display: none;
    }

    &__dropzone {
        position: relative;
        width: clamp(160px, 24vw, 260px);
        height: clamp(140px, 18vw, 240px);
        border-radius: 12px;
        border: 2px dashed var(--p-content-border-color);
        background: var(--p-content-background);
        color: var(--p-text-muted-color);
        cursor: pointer;
        overflow: hidden;
        transition: border-color 160ms ease, background-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
        outline: none;

        &:hover,
        &:focus-visible {
            border-color: var(--p-primary-color);
            color: var(--p-primary-color);
            box-shadow: 0 4px 14px var(--app-shadow);
        }

        &:focus-visible {
            outline: 2px solid var(--p-primary-color);
            outline-offset: 2px;
        }
    }

    &.is-dragging &__dropzone {
        border-style: solid;
        border-color: var(--p-primary-color);
        background: color-mix(in srgb, var(--p-primary-color) 8%, transparent);
        transform: scale(1.02);
    }

    &.is-invalid &__dropzone {
        border-color: var(--p-red-500);
        color: var(--p-red-500);
    }

    &.has-icon &__dropzone {
        border-style: solid;
        background: var(--p-content-background);
        cursor: default;
    }

    &__placeholder {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 0.75rem;
        text-align: center;
        pointer-events: none;
    }

    &__cloud {
        font-size: 1.75rem;
    }

    &__hint {
        display: flex;
        flex-direction: column;
        line-height: 1.2;
        font-size: 0.8rem;

        strong {
            color: var(--p-text-color);
            font-weight: 600;
        }
    }

    &__formats {
        font-size: 0.7rem;
        opacity: 0.8;
    }

    &__preview {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;

        img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }
    }

    &__overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        background: var(--app-media-scrim);
        opacity: 0;
        transition: opacity 160ms ease;
    }

    &__dropzone:hover &__overlay,
    &__dropzone:focus-visible &__overlay {
        opacity: 1;
    }

    &__action {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: none;
        background: var(--p-surface-0);
        color: var(--p-surface-900);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.9rem;
        transition: background-color 120ms ease, transform 120ms ease;

        &:hover {
            background: var(--p-surface-100);
            transform: scale(1.06);
        }

        &--danger:hover {
            background: var(--p-red-700);
            color: var(--p-surface-0);
        }
    }

    &__meta {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 0.35rem 0.5rem;
        background: linear-gradient(transparent, var(--app-media-scrim));
        color: var(--p-surface-0);
        font-size: 0.7rem;
        display: flex;
        justify-content: space-between;
        gap: 0.5rem;
        opacity: 0;
        transition: opacity 160ms ease;
    }

    &__dropzone:hover &__meta,
    &__dropzone:focus-visible &__meta {
        opacity: 1;
    }

    &__name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        flex: 1;
    }

    &__size {
        opacity: 0.85;
    }

    &__error {
        margin: 0;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        font-size: 0.75rem;
        color: var(--p-red-500);
    }
}
</style>
