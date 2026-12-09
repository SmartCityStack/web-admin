<script setup>
import { ref } from 'vue';

import Editor from 'primevue/editor';
import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import InputText from 'primevue/inputtext';

import IconUpload from '../IconUpload.vue';

// Editor height scales with viewport so it stays usable on small screens
// without dominating large ones.
const editorStyleValue = 'height: clamp(220px, 40vh, 360px)';

const title = ref('');
const content = ref('');
const icon = ref(null);

// Wrappers (e.g. EinwohnerzahlEditor) read and write the form state
// through this exposed handle: getData() feeds the save method,
// setData() repopulates the form on reset.
defineExpose({
    getData: () => ({
        title: title.value,
        content: content.value,
        icon: icon.value?.file ?? null,
    }),
    setData: (data = {}) => {
        title.value = data.title ?? '';
        content.value = data.content ?? '';
        icon.value = data.icon ?? null;
    },
});
</script>


<template>
    <div class="tile-info-editor">
        <IconUpload class="icon-upload" v-model="icon" />

        <div class="content">
            <div class="title admin-field">
                <label for="on_label">Titel</label>
                <InputGroup>
                    <InputGroupAddon><i class="pi pi-hashtag"></i></InputGroupAddon>
                    <InputText id="on_label" v-model="title" />
                </InputGroup>
            </div>

            <Editor class="text" v-model="content" :editorStyle="editorStyleValue">
                <template v-slot:toolbar>
                    <span class="ql-formats">
                        <button v-tooltip.bottom="'Bold'" class="ql-bold"></button>
                    </span>
                </template>
            </Editor>
        </div>
    </div>
</template>

<style lang="scss">
.tile-info-editor {
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 1rem;

    .content {
        flex: 1 1 320px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    @media (max-width: 640px) {
        flex-direction: column;
        align-items: stretch;

        .icon-upload {
            align-self: center;
        }
    }
}
</style>
