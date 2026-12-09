<template>
    <div class="generic-type-select admin-field">
        <label :id="id + '-label'" :for="id">{{ label }}</label>
        <InputGroup>
            <InputGroupAddon><i class="pi pi-filter"></i></InputGroupAddon>
            <Select
                :inputId="id"
                :aria-labelledby="id + '-label'"
                :modelValue="modelValue"
                :options="types"
                optionLabel="name"
                optionValue="slug"
                :placeholder="placeholder"
                :showClear="showClear"
                :disabled="disabled || loading"
                :loading="loading"
                class="generic-type-select__input"
                @update:modelValue="(val) => emit('update:modelValue', val)"
            />
        </InputGroup>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';
import Select from 'primevue/select';
import { useToast } from 'primevue/usetoast';

import { listGenericTypes } from '@/services/genericsApi.js';

defineProps({
    modelValue: { type: [Number, String, null], default: null },
    id: { type: String, default: 'generic-type-select' },
    label: { type: String, default: 'Typ' },
    placeholder: { type: String, default: '' },
    showClear: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue', 'loaded']);

const types = ref([]);
const loading = ref(false);
const toast = useToast();

onMounted(async () => {
    loading.value = true;
    try {
        const result = await listGenericTypes();
        types.value = result;
        emit('loaded', result);
    } catch (err) {
        toast.add({
            severity: 'error',
            summary: 'Typen konnten nicht geladen werden.',
            detail: err?.message,
            life: 4000,
        });
    } finally {
        loading.value = false;
    }
});
</script>

<style scoped lang="scss">
.generic-type-select {
    width: auto;
    
    &__input {
        width: 100%;
    }
}
</style>
