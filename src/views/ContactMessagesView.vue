<script setup>
import { ref, watch } from 'vue';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import Message from 'primevue/message';
import Tag from 'primevue/tag';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { getContactMessage, listContactMessages } from '@/services/contactApi.js';

const labels = {
    pending: { text: 'Ausstehend', severity: 'warn' },
    forwarded: { text: 'Weitergeleitet', severity: 'success' },
    failed: { text: 'Weiterleitung fehlgeschlagen', severity: 'danger' },
    not_configured: { text: 'Kein Ziel konfiguriert', severity: 'secondary' },
};
const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
const displayDate = (value) => value ? dateFormat.format(new Date(value)) : '–';
const page = ref(1);
const revision = ref(0);
const messages = ref(null);
const loading = ref(false);
const error = ref('');
const selectedId = ref(null);
const detail = ref(null);
const detailLoading = ref(false);
const detailError = ref('');

watch([page, revision], async ([number], _, onCleanup) => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    loading.value = true;
    error.value = '';
    try {
        const result = await listContactMessages(number, controller.signal);
        if (!controller.signal.aborted) messages.value = result;
    } catch (failure) {
        if (!controller.signal.aborted) error.value = failure.message;
    } finally {
        if (!controller.signal.aborted) loading.value = false;
    }
}, { immediate: true });

watch(selectedId, async (id, _, onCleanup) => {
    detail.value = null;
    detailError.value = '';
    detailLoading.value = id != null;
    if (id == null) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
        const result = await getContactMessage(id, controller.signal);
        if (!controller.signal.aborted) detail.value = result;
    } catch (failure) {
        if (!controller.signal.aborted) detailError.value = failure.message;
    } finally {
        if (!controller.signal.aborted) detailLoading.value = false;
    }
});
</script>

<template>
    <main>
        <TileEditorContainer header="Kontaktpostfach" icon="pi pi-envelope">
            <template #primary>
                <Button label="Aktualisieren" icon="pi pi-refresh" outlined :disabled="loading" @click="revision++" />
            </template>
            <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
            <DataTable :value="messages?.data ?? []" :loading="loading" dataKey="id" lazy paginator
                :first="(page - 1) * (messages?.per_page ?? 50)" :rows="messages?.per_page ?? 50"
                :totalRecords="messages?.total ?? 0" @page="page = $event.page + 1">
                <template #empty>{{ error ? 'Postfach konnte nicht geladen werden.' : 'Keine Nachrichten vorhanden.' }}</template>
                <Column header="Absender">
                    <template #body="{ data }">{{ data.name || data.email }}</template>
                </Column>
                <Column header="Betreff">
                    <template #body="{ data }">{{ data.subject || 'Ohne Betreff' }}</template>
                </Column>
                <Column header="Eingegangen">
                    <template #body="{ data }">{{ displayDate(data.created_at) }}</template>
                </Column>
                <Column header="Weiterleitung">
                    <template #body="{ data }">
                        <Tag :value="labels[data.delivery_status]?.text ?? data.delivery_status"
                            :severity="labels[data.delivery_status]?.severity" />
                    </template>
                </Column>
                <Column header="Aktionen">
                    <template #body="{ data }"><Button label="Lesen" text @click="selectedId = data.id" /></template>
                </Column>
            </DataTable>

            <Dialog :visible="selectedId != null" modal :header="detail?.subject || 'Kontaktnachricht'"
                class="admin-dialog admin-dialog--wide" @update:visible="(visible) => { if (!visible) selectedId = null }">
                <p v-if="detailLoading" role="status">Nachricht wird geladen …</p>
                <Message v-else-if="detailError" severity="error" :closable="false">{{ detailError }}</Message>
                <template v-else-if="detail">
                    <dl>
                        <dt>Absender</dt><dd>{{ detail.name || '–' }} · {{ detail.email }}</dd>
                        <dt v-if="detail.tel">Telefon</dt><dd v-if="detail.tel">{{ detail.tel }}</dd>
                        <dt>Eingegangen</dt><dd>{{ displayDate(detail.created_at) }}</dd>
                        <dt>Weiterleitung</dt>
                        <dd>{{ labels[detail.delivery_status]?.text ?? detail.delivery_status }}
                            <span v-if="detail.forwarded_at"> · {{ displayDate(detail.forwarded_at) }}</span>
                        </dd>
                    </dl>
                    <p class="contact-message-text">{{ detail.text }}</p>
                </template>
            </Dialog>
        </TileEditorContainer>
    </main>
</template>

<style scoped>
.contact-message-text { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
