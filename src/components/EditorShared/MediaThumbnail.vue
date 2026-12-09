<script setup>
import Image from 'primevue/image';
import { ref, watch } from 'vue';
import { downloadFile } from '@/services/filesApi.js';
import { mediaUrl } from '@/utils/mediaUrl.js';

const props = defineProps({ item: { type: Object, required: true }, zoom: Boolean, imageClass: String });
const preview = ref('');

watch(() => [props.item.id, props.item.url, props.item.mime], async ([id, url, mime], _, onCleanup) => {
    preview.value = '';
    if (!url?.startsWith('/v1/files/')) {
        preview.value = mediaUrl(url);
        return;
    }
    const controller = new AbortController();
    let objectUrl;
    onCleanup(() => {
        controller.abort();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
    try {
        const file = await downloadFile(id, { signal: controller.signal });
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([file], { type: mime }));
        preview.value = objectUrl;
    } catch {
        // Leave the image placeholder visible if a file has been removed.
    }
}, { immediate: true });
</script>

<template>
    <Image v-if="preview && zoom" :src="preview" :alt="item.name" :imageClass="imageClass" preview />
    <img v-else-if="preview" :src="preview" :alt="item.name" />
    <i v-else class="pi pi-image" aria-hidden="true" />
</template>
