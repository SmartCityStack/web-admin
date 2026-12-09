<script setup>
import { onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import DatePicker from 'primevue/datepicker';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { useConfirm } from 'primevue/useconfirm';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { getCurrentUser } from '@/services/authApi.js';
import {
    deleteManualWarning, listManualWarnings, listNinaRegions, listPublicWarnings,
    replaceNinaRegions, saveManualWarning, listWarningSources,
} from '@/services/warningsApi.js';

const levels = [
    { value: 'minor', label: 'Gering' },
    { value: 'moderate', label: 'Mäßig' },
    { value: 'severe', label: 'Schwer' },
    { value: 'extreme', label: 'Extrem' },
    { value: 'unknown', label: 'Unbekannt' },
];
const maxRegions = 20;
const districtArs = /^(?:(?:0[1-9]|1[0-6])[0-9](?!00)[0-9]{2}|02000|11000)0{7}$/;
const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' });
const confirm = useConfirm();
const canManage = Boolean(getCurrentUser()?.is_admin);
const publicWarnings = ref([]);
const unavailableRegions = ref([]);
const unavailableSources = ref([]);
const warningSources = ref({});
const sourceError = ref('');
const publicLoading = ref(false);
const publicError = ref('');
const ninaRegions = ref([]);
const regionsLoaded = ref(false);
const regionsLoading = ref(false);
const regionsError = ref('');
const regionsVisible = ref(false);
const regionDraft = ref([]);
const regionsSaving = ref(false);
const regionsFormError = ref('');
let nextRegionKey = 0;
const manual = ref({ data: [], current_page: 1, per_page: 50, total: 0 });
const manualLoading = ref(false);
const manualError = ref('');
const notice = ref('');
const editing = ref(null);
const form = ref({});
const visible = ref(false);
const busy = ref(false);
const formError = ref('');

function errorText(error, fallback) {
    if (error.status === 401) return 'Die Anmeldung ist abgelaufen.';
    if (error.status === 403) return 'Für diese Aktion fehlen die Berechtigungen.';
    const errors = error.body?.errors;
    return Object.values(errors?.validation_error ?? errors ?? {}).flat()
        .filter((value) => typeof value === 'string').join(' ') || fallback;
}

function levelLabel(type) {
    return levels.find((level) => level.value === type)?.label ?? type;
}

function regionLabel(region) {
    return ninaRegions.value.find(({ ars }) => ars === region)?.name ?? region;
}

function formatDate(value) {
    return value ? dateFormat.format(new Date(value)) : '—';
}

function safeLink(value) {
    return /^https?:\/\//i.test(value ?? '') ? value : null;
}

async function loadWarningSources() {
    sourceError.value = '';
    try {
        warningSources.value = await listWarningSources();
    } catch (error) {
        sourceError.value = errorText(error, 'Warnquellen konnten nicht geladen werden.');
    }
}

async function loadPublic() {
    publicLoading.value = true;
    publicError.value = '';
    try {
        const result = await listPublicWarnings();
        publicWarnings.value = result.warnings;
        unavailableRegions.value = result.unavailable_regions?.nina ?? [];
        unavailableSources.value = result.unavailable_sources ?? [];
    } catch (error) {
        publicError.value = errorText(error, 'Öffentliche Warnungen konnten nicht geladen werden.');
    } finally {
        publicLoading.value = false;
    }
}

async function loadManual(page = manual.value.current_page) {
    manualLoading.value = true;
    manualError.value = '';
    try {
        const result = await listManualWarnings(page);
        manual.value = page > result.last_page ? await listManualWarnings(result.last_page) : result;
    } catch (error) {
        manualError.value = errorText(error, 'Manuelle Warnungen konnten nicht geladen werden.');
    } finally {
        manualLoading.value = false;
    }
}

async function loadRegions() {
    regionsLoading.value = true;
    regionsError.value = '';
    try {
        ninaRegions.value = await listNinaRegions();
        regionsLoaded.value = true;
    } catch (error) {
        regionsError.value = errorText(error, 'Die NINA-Gebiete konnten nicht geladen werden.');
    } finally {
        regionsLoading.value = false;
    }
}

function openRegions() {
    regionDraft.value = ninaRegions.value.map((region) => ({ ...region, key: nextRegionKey++ }));
    regionsFormError.value = '';
    regionsVisible.value = true;
}

async function saveRegions() {
    if (regionsSaving.value) return;
    const regions = regionDraft.value.map(({ ars, name }) => ({ ars: ars.trim(), name: name.trim() }));
    regionsFormError.value = '';
    const invalidIndex = regions.findIndex(({ ars, name }) => !districtArs.test(ars) || !name);
    if (invalidIndex !== -1) {
        regionsFormError.value = `Gebiet ${invalidIndex + 1} benötigt einen Namen und einen gültigen zwölfstelligen Regionalschlüssel auf Kreisebene.`;
        return;
    }
    if (new Set(regions.map(({ ars }) => ars)).size !== regions.length) {
        regionsFormError.value = 'Jeder Regionalschlüssel darf nur einmal vorkommen.';
        return;
    }
    regionsSaving.value = true;
    try {
        ninaRegions.value = await replaceNinaRegions(regions);
        regionsVisible.value = false;
        await loadPublic();
    } catch (error) {
        regionsFormError.value = errorText(error, 'Die NINA-Gebiete konnten nicht gespeichert werden.');
    } finally {
        regionsSaving.value = false;
    }
}

function refresh(page) {
    return Promise.all([loadPublic(), loadRegions(), ...(canManage ? [loadManual(page), loadWarningSources()] : [])]);
}

function openEditor(warning = null) {
    editing.value = warning?.id ?? null;
    form.value = {
        title: warning?.title ?? '',
        description: warning?.description ?? '',
        type: warning?.type ?? 'unknown',
        info_link: warning?.info_link ?? '',
        starts_at: warning?.starts_at ? new Date(warning.starts_at) : null,
        ends_at: warning?.ends_at ? new Date(warning.ends_at) : null,
        enabled: warning?.enabled ?? true,
    };
    formError.value = '';
    visible.value = true;
}

async function save() {
    if (busy.value) return;
    const { starts_at, ends_at, ...values } = form.value;
    const title = values.title.trim();
    const description = values.description.trim();
    const link = values.info_link.trim();
    formError.value = '';
    if (!title || !description) {
        formError.value = 'Titel und Beschreibung sind Pflichtfelder.';
        return;
    }
    if (link && !safeLink(link)) {
        formError.value = 'Der Link muss mit https:// oder http:// beginnen.';
        return;
    }
    if (starts_at && ends_at && ends_at <= starts_at) {
        formError.value = 'Das Ende muss nach dem Beginn liegen.';
        return;
    }
    busy.value = true;
    notice.value = '';
    try {
        await saveManualWarning(editing.value, {
            ...values,
            title,
            description,
            info_link: link || null,
            starts_at: starts_at?.toISOString() ?? null,
            ends_at: ends_at?.toISOString() ?? null,
        });
        visible.value = false;
        notice.value = 'Warnung gespeichert.';
        await refresh(editing.value == null ? 1 : manual.value.current_page);
    } catch (error) {
        formError.value = errorText(error, 'Die Warnung konnte nicht gespeichert werden.');
    } finally {
        busy.value = false;
    }
}

function confirmDelete(warning) {
    confirm.require({
        header: 'Warnung löschen',
        message: `„${warning.title}“ endgültig löschen?`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: 'Abbrechen', severity: 'secondary', outlined: true },
        acceptProps: { label: 'Löschen', severity: 'danger' },
        accept: async () => {
            busy.value = true;
            manualError.value = '';
            notice.value = '';
            try {
                await deleteManualWarning(warning.id);
                notice.value = 'Warnung gelöscht.';
                await refresh();
            } catch (error) {
                manualError.value = errorText(error, 'Die Warnung konnte nicht gelöscht werden.');
            } finally {
                busy.value = false;
            }
        },
    });
}

onMounted(() => refresh());
</script>

<template>
    <main>
        <TileEditorContainer header="Warnungen" icon="pi pi-exclamation-triangle">
            <template #top-left>
                <Button label="Aktualisieren" icon="pi pi-refresh" severity="secondary" outlined
                    :loading="publicLoading || manualLoading || regionsLoading"
                    :disabled="busy || regionsSaving" @click="refresh()" />
                <Button v-if="canManage" label="NINA-Gebiete bearbeiten" icon="pi pi-cog"
                    severity="secondary" outlined :disabled="!regionsLoaded || regionsLoading || !!regionsError || busy || regionsSaving"
                    @click="openRegions" />
            </template>
            <template v-if="canManage" #primary>
                <Button label="Neue Warnung" icon="pi pi-plus" :disabled="busy || manualLoading" @click="openEditor()" />
            </template>

            <section v-if="canManage" class="warnings__section" aria-labelledby="manual-warnings-heading">
                <h2 id="manual-warnings-heading">Manuelle Warnungen</h2>
                <Message v-if="notice" severity="success">{{ notice }}</Message>
                <Message v-if="manualError" severity="error">{{ manualError }}</Message>
                <DataTable :value="manual.data" :loading="manualLoading" dataKey="id" stripedRows
                    tableStyle="min-width: 39rem">
                    <template #empty>
                        <span v-if="!manualError && !manualLoading">Keine manuellen Warnungen vorhanden.</span>
                    </template>
                    <Column field="title" header="Titel" />
                    <Column header="Warnstufe">
                        <template #body="{ data }">{{ levelLabel(data.type) }}</template>
                    </Column>
                    <Column header="Freigabe">
                        <template #body="{ data }">{{ data.enabled ? 'Aktiviert' : 'Deaktiviert' }}</template>
                    </Column>
                    <Column header="Beginn">
                        <template #body="{ data }">{{ formatDate(data.starts_at) }}</template>
                    </Column>
                    <Column header="Ende">
                        <template #body="{ data }">{{ formatDate(data.ends_at) }}</template>
                    </Column>
                    <Column header="Aktionen">
                        <template #body="{ data }">
                            <div class="admin-row-actions">
                                <Button icon="pi pi-pencil" text rounded :disabled="busy || manualLoading"
                                    :aria-label="`${data.title} bearbeiten`" @click="openEditor(data)" />
                                <Button icon="pi pi-trash" text rounded severity="danger"
                                    :disabled="busy || manualLoading" :aria-label="`${data.title} löschen`"
                                    @click="confirmDelete(data)" />
                            </div>
                        </template>
                    </Column>
                </DataTable>
                <div v-if="manual.total > manual.per_page" class="warnings__actions">
                    <Button label="Zurück" severity="secondary" outlined
                        :disabled="busy || manualLoading || manual.current_page === 1"
                        @click="loadManual(manual.current_page - 1)" />
                    <span>Seite {{ manual.current_page }} von {{ manual.last_page }}</span>
                    <Button label="Weiter" severity="secondary" outlined
                        :disabled="busy || manualLoading || manual.current_page >= manual.last_page"
                        @click="loadManual(manual.current_page + 1)" />
                </div>
            </section>

            <section class="warnings__section" aria-labelledby="public-warnings-heading" :aria-busy="publicLoading">
                <h2 id="public-warnings-heading">Öffentliche Warnungen</h2>
                <Message v-if="regionsError" severity="warn">{{ regionsError }}</Message>
                <p v-else-if="regionsLoaded">
                    {{ ninaRegions.length ? 'NINA-Gebiete: ' + ninaRegions.map(({ name }) => name).join(', ') : 'NINA ist deaktiviert.' }}
                </p>
                <Message v-if="publicError" severity="error">{{ publicError }}</Message>
                <Message v-else-if="unavailableRegions.length" severity="warn">
                    NINA konnte für {{ unavailableRegions.map(regionLabel).join(', ') }} nicht abgefragt werden.
                </Message>
                <Message v-if="sourceError" severity="warn">{{ sourceError }}</Message>
                <Message v-if="!publicError && unavailableSources.length" severity="warn">
                    Nicht erreichbare Quellen: {{ unavailableSources.map(source => warningSources[source] ?? source).join(', ') }}
                </Message>
                <p v-if="canManage && Object.keys(warningSources).length">
                    Registrierte Quellen: {{ Object.values(warningSources).join(', ') }}
                </p>
                <p v-if="publicLoading">Warnungen werden geladen …</p>
                <p v-else-if="!publicError && !publicWarnings.length">
                    {{ (unavailableRegions.length || unavailableSources.length) ? 'Keine Warnungen aus den verfügbaren Quellen.' : 'Keine öffentlichen Warnungen vorhanden.' }}
                </p>
                <details v-for="warning in publicWarnings" :key="`${warning.origin}:${warning.id}`" class="warnings__item">
                    <summary>
                        <strong>{{ warning.title }}</strong>
                        <span>{{ warning.origin === 'nina' ? 'NINA' : warning.source }} · {{ levelLabel(warning.type) }}</span>
                    </summary>
                    <p v-if="warning.regions.length">{{ warning.regions.map(regionLabel).join(', ') }}</p>
                    <p v-if="warning.starts_at || warning.ends_at">
                        {{ formatDate(warning.starts_at) }} bis {{ formatDate(warning.ends_at) }}
                    </p>
                    <p class="warnings__description">{{ warning.description }}</p>
                    <a v-if="safeLink(warning.infoLink)" :href="warning.infoLink" target="_blank" rel="noopener noreferrer">
                        Weitere Informationen
                    </a>
                </details>
            </section>
        </TileEditorContainer>

        <Dialog v-if="canManage" v-model:visible="regionsVisible" modal class="admin-dialog admin-dialog--wide"
            header="NINA-Gebiete bearbeiten" :closable="!regionsSaving" :closeOnEscape="!regionsSaving">
            <form id="nina-regions-form" class="warnings__section" @submit.prevent="saveRegions">
                <Message v-if="regionsFormError" severity="error">{{ regionsFormError }}</Message>
                <p>Bis zu {{ maxRegions }} Gebiete. Eine leere Liste deaktiviert den Abruf von NINA-Meldungen.</p>
                <div v-for="(region, index) in regionDraft" :key="region.key" class="warnings__region">
                    <div class="warnings__field">
                        <label :for="`nina-name-${region.key}`">Gebietsname</label>
                        <InputText :id="`nina-name-${region.key}`" v-model="region.name" required maxlength="255"
                            :disabled="regionsSaving" />
                    </div>
                    <div class="warnings__field">
                        <label :for="`nina-ars-${region.key}`">Regionalschlüssel (ARS)</label>
                        <InputText :id="`nina-ars-${region.key}`" v-model="region.ars" inputmode="numeric"
                            required maxlength="12" placeholder="z. B. 100410000000" :disabled="regionsSaving" />
                    </div>
                    <Button type="button" icon="pi pi-trash" text severity="danger"
                        :aria-label="`Gebiet ${index + 1} entfernen`" :disabled="regionsSaving"
                        @click="regionDraft.splice(index, 1)" />
                </div>
                <div>
                    <Button type="button" label="Gebiet hinzufügen" icon="pi pi-plus" outlined
                        :disabled="regionsSaving || regionDraft.length >= maxRegions"
                        @click="regionDraft.push({ ars: '', name: '', key: nextRegionKey++ })" />
                </div>
            </form>
            <template #footer>
                <Button label="Abbrechen" severity="secondary" :disabled="regionsSaving" @click="regionsVisible = false" />
                <Button label="Speichern" type="submit" form="nina-regions-form" :loading="regionsSaving" />
            </template>
        </Dialog>

        <Dialog v-if="canManage" v-model:visible="visible" modal class="admin-dialog admin-dialog--wide"
            :header="editing == null ? 'Neue Warnung' : 'Warnung bearbeiten'" :closable="!busy" :closeOnEscape="!busy">
            <form id="warning-form" class="warnings__section" @submit.prevent="save">
                <Message v-if="formError" severity="error">{{ formError }}</Message>
                <div class="warnings__field">
                    <label for="warning-title">Titel</label>
                    <InputText id="warning-title" v-model="form.title" required maxlength="255" :disabled="busy" />
                </div>
                <div class="warnings__field">
                    <label for="warning-description">Beschreibung</label>
                    <Textarea id="warning-description" v-model="form.description" required maxlength="10000"
                        rows="5" :disabled="busy" />
                </div>
                <div class="warnings__field">
                    <label for="warning-type">Warnstufe</label>
                    <Select inputId="warning-type" v-model="form.type" :options="levels" optionLabel="label"
                        optionValue="value" :disabled="busy" />
                </div>
                <div class="warnings__field">
                    <label for="warning-link">Informationslink (optional)</label>
                    <InputText id="warning-link" v-model="form.info_link" type="url" maxlength="2048" :disabled="busy" />
                </div>
                <div class="warnings__dates">
                    <div class="warnings__field">
                        <label for="warning-start">Beginn (optional)</label>
                        <DatePicker inputId="warning-start" v-model="form.starts_at" dateFormat="dd.mm.yy" showTime
                            hourFormat="24" showButtonBar :manualInput="false" :disabled="busy" fluid />
                    </div>
                    <div class="warnings__field">
                        <label for="warning-end">Ende (optional)</label>
                        <DatePicker inputId="warning-end" v-model="form.ends_at" dateFormat="dd.mm.yy" showTime
                            hourFormat="24" showButtonBar :manualInput="false" :disabled="busy" fluid />
                    </div>
                </div>
                <div class="warnings__actions">
                    <Checkbox inputId="warning-enabled" v-model="form.enabled" binary :disabled="busy" />
                    <label for="warning-enabled">Zur Veröffentlichung aktiviert</label>
                </div>
            </form>
            <template #footer>
                <Button label="Abbrechen" severity="secondary" :disabled="busy" @click="visible = false" />
                <Button label="Speichern" type="submit" form="warning-form" :loading="busy" />
            </template>
        </Dialog>
    </main>
</template>

<style scoped lang="scss">
.warnings__section,
.warnings__field {
    display: grid;
    gap: 0.75rem;
    min-width: 0;
}

.warnings__section {
    margin-top: 0.75rem;
}

.warnings__field {
    gap: 0.25rem;
}

.warnings__actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
}

h2 {
    font-size: 1.125rem;
    margin: 0;
}

.warnings__item {
    border: 1px solid var(--p-content-border-color);
    border-radius: var(--p-content-border-radius);
    padding: 0.5rem 0.75rem;
    overflow-wrap: anywhere;
}

.warnings__item summary {
    cursor: pointer;
}

.warnings__item summary span {
    margin-inline-start: 0.5rem;
    color: var(--p-text-muted-color);
}

.warnings__item a {
    text-decoration: underline;
}

.warnings__description {
    white-space: pre-wrap;
}

.warnings__dates {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: 0.75rem;
}

.warnings__region {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 12rem) auto;
    align-items: end;
    gap: 0.5rem;

    @media (max-width: 36rem) {
        grid-template-columns: minmax(0, 1fr) auto;

        > :first-child {
            grid-column: 1 / -1;
        }
    }
}
</style>
