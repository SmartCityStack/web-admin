<script setup>
import { ref } from 'vue';
import { useToast } from 'primevue/usetoast';

import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';
import TileInfoEditor from '../EditorTypes/TileInfoEditor.vue';
import { saveInfo, loadInfo } from '../../services/tileinfoApi.js';

const HEADER = 'Einwohnerzahl';

const TEXTS = {
    titleRequired: 'Bitte einen Titel angeben.',
    saveSuccessTitle: 'Gespeichert',
    saveSuccessDetail: 'Daten erfolgreich übertragen.',
    saveErrorTitle: 'Speichern fehlgeschlagen',
    resetSuccessTitle: 'Zurückgesetzt',
    resetSuccessDetail: 'Aktuelle Daten vom Server geladen.',
    resetErrorTitle: 'Zurücksetzen fehlgeschlagen',
};

const formRef = ref(null);
const category = ref(null);
const toast = useToast();

const handleSave = async () => {
    const data = formRef.value?.getData();

    if (!data?.title.trim()) {
        toast.add({
            severity: 'warn',
            summary: TEXTS.saveErrorTitle,
            detail: TEXTS.titleRequired,
            life: 3000,
        });
        throw new Error(TEXTS.titleRequired);
    }

    try {
        await saveInfo({ header: HEADER, ...data, category: category.value });
        toast.add({
            severity: 'success',
            summary: TEXTS.saveSuccessTitle,
            detail: TEXTS.saveSuccessDetail,
            life: 2500,
        });
    } catch (err) {
        toast.add({
            severity: 'error',
            summary: TEXTS.saveErrorTitle,
            detail: err?.message ?? String(err),
            life: 3500,
        });
        throw err;
    }
};

const handleReset = async () => {
    try {
        const data = await loadInfo({ header: HEADER });
        formRef.value?.setData(data ?? {});
        category.value = data?.category ?? null;
        toast.add({
            severity: 'success',
            summary: TEXTS.resetSuccessTitle,
            detail: TEXTS.resetSuccessDetail,
            life: 2500,
        });
    } catch (err) {
        toast.add({
            severity: 'error',
            summary: TEXTS.resetErrorTitle,
            detail: err?.message ?? String(err),
            life: 3500,
        });
        throw err;
    }
};
</script>

<template>
    <TileEditorContainer
        :header="HEADER"
        v-model:category="category"
        :onSave="handleSave"
        :onReset="handleReset"
    >
        <TileInfoEditor ref="formRef" />
    </TileEditorContainer>
</template>
