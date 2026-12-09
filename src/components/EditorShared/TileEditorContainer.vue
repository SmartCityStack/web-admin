<template>
  <section class="tile-editor-container">
    <Panel :header="icon ? undefined : header">

      <template v-if="icon" #header>
        <span class="tile-editor-container__header">
          <i :class="['tile-editor-container__icon', icon]" aria-hidden="true"></i>
          <span class="p-panel-title">{{ header }}</span>
        </span>
      </template>

      <div v-if="$slots['top-left'] || $slots.search || $slots.primary" class="tile-editor-container__toolbar">
        <div v-if="$slots['top-left']" class="tile-editor-container__top">
          <slot name="top-left" />
        </div>
        <div v-if="$slots.search || $slots.primary" class="tile-editor-container__middle">
          <div v-if="$slots.search" class="tile-editor-container__search">
            <slot name="search" />
          </div>
          <div v-if="$slots.primary" class="tile-editor-container__primary">
            <slot name="primary" />
          </div>
        </div>
      </div>

      <div>
        <slot />
      </div>

      <div v-if="hasSave || hasReset" class="tile-editor-container__actions">
        <Button
          v-if="hasReset"
          label="Zurücksetzen"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          :loading="resetting"
          @click="confirmReset"
        />
        <Button
          v-if="hasSave"
          label="Speichern"
          icon="pi pi-save"
          :loading="saving"
          @click="runSave"
        />
      </div>
    </Panel>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import Panel from 'primevue/panel';
import Button from 'primevue/button';
import { useConfirm } from 'primevue/useconfirm';

const props = defineProps({
  header: { type: String, default: '' },
  // Optional PrimeIcons class rendered before the header title.
  icon: { type: String, default: null },
  // Selected category slug.
  category: { type: String, default: null },
  // Editors pass a saveHandler / resetHandler to opt in to the matching
  // button. The container manages loading state and the Reset confirmation
  // dialog so every editor gets the same UX for free.
  onSave: { type: Function, default: null },
  onReset: { type: Function, default: null },
});

const emit = defineEmits(['update:category']);

const hasSave = computed(() => typeof props.onSave === 'function');
const hasReset = computed(() => typeof props.onReset === 'function');

const saving = ref(false);
const runSave = async () => {
  if (!hasSave.value) return;
  saving.value = true;
  try {
    await props.onSave();
  } catch {
    // The handler is responsible for surfacing its own error UI.
  } finally {
    saving.value = false;
  }
};

const resetting = ref(false);
const confirmReset = () => {
  if (!hasReset.value) return;
  
  useConfirm().require({
    message: 'Ungespeicherte Änderungen gehen verloren. Daten neu vom Server laden?',
    header: 'Zurücksetzen?',
    icon: 'pi pi-exclamation-triangle',
    rejectProps: { label: 'Abbrechen', severity: 'secondary', outlined: true },
    acceptProps: { label: 'Zurücksetzen' },
    accept: async () => {
      resetting.value = true;
      try {
        await props.onReset();
      } catch {
        // Handler surfaces its own error.
      } finally {
        resetting.value = false;
      }
    },
  });
};
</script>

<style scoped lang="scss">
.tile-editor-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1161px;
  min-width: 0;
  margin: 0 auto;

  & + & {
    margin-top: 1rem;
  }

  &__toolbar {
    display: grid;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
  }

  &__top,
  &__middle,
  &__primary {
    display: flex;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 0.5rem;
    min-width: 0;
  }

  &__search {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.5rem;
    flex: 1 1 12rem;
    min-width: 0;
  }

  &__search > :deep(.p-iconfield) {
    flex: 1 1 12rem;
    min-width: 0;
    max-width: min(100%, 20rem);
  }

  &__search > :deep(.admin-toolbar-filter) {
    flex: 1 1 10rem;
    min-width: 0;
    max-width: min(100%, 14rem);
  }

  &__search > :deep(.admin-toolbar-filter :is(.p-select, .p-multiselect)) {
    min-width: 0;
    width: 100%;
  }

  &__primary {
    justify-content: flex-end;
    margin-inline-start: auto;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 1rem;
  }


  &__header {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }

  &__icon {
    font-size: 1.1rem;
  }
}
</style>
