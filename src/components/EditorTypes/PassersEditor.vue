<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';

import Button from 'primevue/button';
import DatePicker from 'primevue/datepicker';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import MultiSelect from 'primevue/multiselect';
import Select from 'primevue/select';
import Message from 'primevue/message';
import Toast from 'primevue/toast';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';

import { importPasserData, listPasserImportSources, formatPasserImport, getPasserSum, listPasserLocations, deletePasserData } from '@/services/passersApi.js';

import { getCurrentUser } from '@/services/authApi.js';
import TileEditorContainer from '../EditorShared/TileEditorContainer.vue';

defineProps({
    header: { type: String, default: 'Passantenfrequenz' },
});

const COOLDOWN_MS = 10_000;

const TEXTS = {
    triggerLabel: 'Messwerte importieren',
    triggerLoadingLabel: 'Wird aktualisiert…',
    cooldownLabel: (s) => `Bitte warten… ${s}s`,
    fromLabel: 'Von',
    toLabel: 'Bis',
    fromPlaceholder: 'Startdatum wählen',
    toPlaceholder: 'Enddatum wählen',
    resetLabel: 'Auswahl zurücksetzen',
    locationsLabel: 'Standorte',
    locationsPlaceholder: 'Standorte filtern…',
    locationsEmpty: 'Keine Standorte verfügbar',
    locationsLoadError: 'Standorte konnten nicht geladen werden.',
    calendarHint: 'Klicke auf einen Tag im Kalender für das Start- und anschließend für das Enddatum.',
    loadingOverlay: 'Messwerte werden importiert.',
    loadSumError: 'Tageswerte konnten nicht geladen werden.',
    cachedLegend: 'Summe der gezählten Passanten an diesem Tag',
    deleteLabel: 'Daten löschen',
    deleteLoadingLabel: 'Wird gelöscht…',
    deleteConfirmHeader: 'Messdaten löschen?',
    deleteConfirmMessage: (from, to, count) => {
        const scope = count ? `für ${count} ausgewählte Messorte` : 'für alle Messorte';
        return `Messwerte von ${from} bis ${to} ${scope} dauerhaft löschen?`;
    },
    deleteCancelLabel: 'Abbrechen',
    deleteSuccess: (count) => `${count} Messwerte gelöscht.`,
    deleteError: 'Messdaten konnten nicht gelöscht werden.',
};

const toast = useToast();
const confirm = useConfirm();

const dateRange = ref(null);

const sums = ref(new Map());
const sumsLoading = ref(false);
const visibleMonth = ref({ month: new Date().getMonth(), year: new Date().getFullYear() });

const locations = ref([]);
const locationsLoading = ref(false);
const selectedLocationIds = ref([]);

const isAdmin = getCurrentUser()?.is_admin === true;
const sources = ref([]);
const source = ref(null);
const sourcesError = ref('');
const importNotice = ref('');
const importFailed = ref(false);
const configuredSources = computed(() => sources.value.filter(item => item.configured));
const triggering = ref(false);
const cooldownRemaining = ref(0);
let cooldownInterval = null;

const deletingData = ref(false);

const dateFormatter = new Intl.NumberFormat('de-DE');

const pad = (n) => String(n).padStart(2, '0');
const toIsoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isoFromParts = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;
const sumFor = (slotDate) => sums.value.get(isoFromParts(slotDate.year, slotDate.month, slotDate.day));

// First/last day of a 0-based month, including the leading/trailing days
// the calendar grid shows for the previous/next month. A simple
// padded month range keeps it predictable and cheap.
const monthRange = (year, month) => {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    // Pad one week each side so days bleeding into the visible grid
    // also get their sums.
    start.setDate(start.getDate() - 7);
    end.setDate(end.getDate() + 7);
    return { from: toIsoDate(start), to: toIsoDate(end) };
};

let sumRequest;
const fetchSumsForVisibleMonth = async () => {
    sumRequest?.abort();
    if (selectedLocationIds.value.length === 0) {
        sums.value = new Map();
        sumsLoading.value = false;
        return;
    }
    const { month, year } = visibleMonth.value;
    const { from, to } = monthRange(year, month);
    const controller = new AbortController();
    sumRequest = controller;
    sumsLoading.value = true;
    try {
        const result = await getPasserSum({ from, to, locationIds: selectedLocationIds.value, signal: controller.signal });
        if (controller.signal.aborted) return;
        // Replace, don't merge — switching the filter must drop old totals.
        const next = new Map();
        for (const day of result?.days ?? []) {
            next.set(day.date, day.sum);
        }
        sums.value = next;
    } catch (err) {
        if (controller.signal.aborted) return;
        toast.add({ severity: 'error', summary: TEXTS.loadSumError, detail: err?.message, life: 4000 });
    } finally {
        if (!controller.signal.aborted) sumsLoading.value = false;
    }
};

const loadLocations = async () => {
    locationsLoading.value = true;
    try {
        const list = await listPasserLocations();
        locations.value = list;
        // Default: every location selected, so the calendar mirrors the
        // previous hardcoded behavior on first load.
        selectedLocationIds.value = list.map((loc) => loc.id);
    } catch (err) {
        toast.add({ severity: 'error', summary: TEXTS.locationsLoadError, detail: err?.message, life: 4000 });
    } finally {
        locationsLoading.value = false;
    }
};

const onMonthChange = (event) => {
    // PrimeVue emits month as 1-based; normalize to 0-based for Date.
    visibleMonth.value = { month: event.month - 1, year: event.year };
    fetchSumsForVisibleMonth();
};

const hasStart = computed(() => Array.isArray(dateRange.value) && dateRange.value[0] instanceof Date);
const hasFullRange = computed(() =>
    hasStart.value && dateRange.value[1] instanceof Date,
);

const importRangeDays = computed(() => {
    if (!hasFullRange.value) return 0;
    const [from, to] = dateRange.value.map(date => Date.parse(toIsoDate(date)));
    return (to - from) / 86400000 + 1;
});
const canTrigger = computed(() => isAdmin && configuredSources.value.length > 0
    && (!hasStart.value || hasFullRange.value) && importRangeDays.value <= 32 && selectedLocationIds.value.length <= 100
    && !triggering.value && !deletingData.value && cooldownRemaining.value === 0);

const canDelete = computed(() => isAdmin && !locationsLoading.value && hasFullRange.value && !deletingData.value && !triggering.value);

const dateLabelFormatter = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

const fromValueLabel = computed(() => (hasStart.value ? dateLabelFormatter.format(dateRange.value[0]) : ''));
const toValueLabel = computed(() => (hasFullRange.value ? dateLabelFormatter.format(dateRange.value[1]) : ''));

const clearRange = () => {
    dateRange.value = null;
};

// The Von/Bis inputs are read-only — they only mirror the calendar selection.
// Clicking one briefly pulses the calendar so users learn where to actually
// pick the dates.
const calendarPulse = ref(false);
let pulseTimeout = null;
const pulseCalendar = () => {
    if (pulseTimeout) clearTimeout(pulseTimeout);
    calendarPulse.value = false;
    // next tick re-trigger so the animation restarts on repeat clicks
    requestAnimationFrame(() => {
        calendarPulse.value = true;
        pulseTimeout = setTimeout(() => {
            calendarPulse.value = false;
            pulseTimeout = null;
        }, 1200);
    });
};

const triggerLabel = computed(() => {
    if (triggering.value) return TEXTS.triggerLoadingLabel;
    if (cooldownRemaining.value > 0) return TEXTS.cooldownLabel(cooldownRemaining.value);
    return TEXTS.triggerLabel;
});

const startCooldown = () => {
    cooldownRemaining.value = Math.ceil(COOLDOWN_MS / 1000);
    cooldownInterval = setInterval(() => {
        cooldownRemaining.value -= 1;
        if (cooldownRemaining.value <= 0) {
            clearInterval(cooldownInterval);
            cooldownInterval = null;
            cooldownRemaining.value = 0;
        }
    }, 1000);
};

const trigger = async () => {
    if (!canTrigger.value) return;
    const body = { mode: 'counts' };
    if (source.value) body.source = source.value;
    if (selectedLocationIds.value.length) body.location_ids = [...selectedLocationIds.value];
    if (hasFullRange.value) {
        const [start, end] = dateRange.value;
        body.from = toIsoDate(start);
        body.to = toIsoDate(end);
    }

    triggering.value = true;
    importNotice.value = '';
    importFailed.value = false;
    try {
        const result = await importPasserData(body);
        importFailed.value = Object.values(result).some(item => item.status !== 'ok');
        importNotice.value = formatPasserImport(result);
        startCooldown();
    } catch (err) {
        importFailed.value = true;
        importNotice.value = formatPasserImport(err.body?.sources) || err.message;
    } finally {
        triggering.value = false;
        await fetchSumsForVisibleMonth();
    }
};

const deleteData = () => {
    if (!canDelete.value) return;
    const [start, end] = dateRange.value;
    const from = toIsoDate(start);
    const to = toIsoDate(end);

    const locationIds = [...selectedLocationIds.value];
    confirm.require({
        header: TEXTS.deleteConfirmHeader,
        message: TEXTS.deleteConfirmMessage(fromValueLabel.value, toValueLabel.value, locationIds.length),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: TEXTS.deleteLabel,
        rejectLabel: TEXTS.deleteCancelLabel,
        acceptProps: { severity: 'danger' },
        accept: async () => {
            deletingData.value = true;
            try {
                const result = await deletePasserData({ from, to, locationIds });
                toast.add({
                    severity: 'success',
                    summary: TEXTS.deleteSuccess(result?.deleted_count ?? 0),
                    life: 2500,
                });
                await fetchSumsForVisibleMonth();
            } catch (err) {
                toast.add({ severity: 'error', summary: TEXTS.deleteError, detail: err?.message, life: 4000 });
            } finally {
                deletingData.value = false;
            }
        },
    });
};

onMounted(async () => {
    if (isAdmin) {
        listPasserImportSources().then(value => { sources.value = value; }).catch(error => {
            sourcesError.value = error.message;
        });
    }
    await loadLocations();
    // Skip the initial run — the watcher below will fire when
    // selectedLocationIds gets populated by loadLocations.
    if (selectedLocationIds.value.length === 0) {
        await fetchSumsForVisibleMonth();
    }
});

watch(selectedLocationIds, () => {
    fetchSumsForVisibleMonth();
});

onUnmounted(() => {
    sumRequest?.abort();
    if (cooldownInterval) clearInterval(cooldownInterval);
    if (pulseTimeout) clearTimeout(pulseTimeout);
});
</script>

<template>
    <TileEditorContainer :header="header" icon="pi pi-chart-bar">
        <template #top-left>
            <slot name="top-left" />
            <Button
                :label="TEXTS.resetLabel"
                icon="pi pi-times"
                severity="secondary"
                text
                :disabled="triggering || !hasStart"
                @click="clearRange"
            />
            <Button
                v-if="isAdmin"
                :label="deletingData ? TEXTS.deleteLoadingLabel : TEXTS.deleteLabel"
                icon="pi pi-trash"
                severity="danger"
                outlined
                :loading="deletingData"
                :disabled="!canDelete"
                @click="deleteData"
            />
        </template>
        <template #search>
            <div class="admin-field admin-toolbar-filter">
                <label for="passers-locations">{{ TEXTS.locationsLabel }}</label>
                <MultiSelect
                    inputId="passers-locations"
                    v-model="selectedLocationIds"
                    :options="locations"
                    optionLabel="name"
                    optionValue="id"
                    filter
                    display="chip"
                    :maxSelectedLabels="2"
                    :loading="locationsLoading"
                    :disabled="triggering || locationsLoading"
                    :emptyMessage="TEXTS.locationsEmpty"
                    :placeholder="TEXTS.locationsPlaceholder"
                />
            </div>
        </template>
        <template #primary>
            <Button
                v-if="isAdmin"
                class="passers-editor__trigger"
                :label="triggerLabel"
                :icon="triggering ? 'pi pi-spin pi-spinner' : 'pi pi-refresh'"
                :loading="triggering"
                :disabled="!canTrigger"
                severity="primary"
                @click="trigger"
            />
        </template>
        <Toast />
        <div class="passers-editor" :class="{ 'passers-editor--busy': triggering }">
            <div v-if="isAdmin" class="admin-field">
                <label id="passer-import-source-label" for="passer-import-source">Importquelle</label>
                <Select inputId="passer-import-source" aria-labelledby="passer-import-source-label" v-model="source"
                    optionLabel="name" optionValue="source" optionDisabled="disabled"
                    placeholder="Alle konfigurierten Quellen" showClear :disabled="triggering"
                    :options="sources.map(item => ({ ...item, disabled: !item.configured }))" />
                <small v-if="hasStart && !hasFullRange">Bitte das Enddatum auswählen oder die Datumsauswahl zur?cksetzen.</small>
                <small v-else-if="!hasFullRange">Ohne Zeitraum werden die letzten drei vollen Stunden importiert.</small>
                <small v-if="importRangeDays > 32">Der Import umfasst bis zu 32 Tage.</small>
                <small v-if="!locationsLoading && !selectedLocationIds.length">Ohne Messortauswahl umfasst der Import alle aktiven Messorte.</small>
                <small v-if="selectedLocationIds.length > 100">Pro Import sind bis zu 100 Messorte möglich.</small>
                <small v-if="!sourcesError && sources.length && !configuredSources.length">Es ist keine Importquelle konfiguriert.</small>
            </div>
            <Message v-if="sourcesError" severity="error" :closable="false">{{ sourcesError }}</Message>
            <Message v-if="importNotice" :severity="importFailed ? 'error' : 'success'" :closable="false">{{ importNotice }}</Message>
            <div class="passers-editor__pills" role="group" :aria-label="`${TEXTS.fromLabel} / ${TEXTS.toLabel}`">
                <div
                    class="passers-editor__pill"
                    v-tooltip.top="'Bitte unten im Kalender auswählen'"
                    @click="pulseCalendar"
                >
                    <div class="admin-field">
                        <label for="passers-from">{{ TEXTS.fromLabel }}</label>
                        <IconField>
                            <InputIcon class="pi pi-calendar" />
                            <InputText
                                id="passers-from"
                                :model-value="fromValueLabel"
                                :placeholder="TEXTS.fromPlaceholder"
                                :disabled="triggering"
                                readonly
                                tabindex="-1"
                            />
                        </IconField>
                    </div>
                </div>
                <i class="pi pi-arrow-right passers-editor__pills-arrow" aria-hidden="true"></i>
                <div
                    class="passers-editor__pill"
                    v-tooltip.top="'Bitte unten im Kalender auswählen'"
                    @click="pulseCalendar"
                >
                    <div class="admin-field">
                        <label for="passers-to">{{ TEXTS.toLabel }}</label>
                        <IconField>
                            <InputIcon class="pi pi-calendar" />
                            <InputText
                                id="passers-to"
                                :model-value="toValueLabel"
                                :placeholder="TEXTS.toPlaceholder"
                                :disabled="triggering || !hasStart"
                                readonly
                                tabindex="-1"
                            />
                        </IconField>
                    </div>
                </div>
            </div>

            <div class="passers-editor__panel">
                <p class="passers-editor__hint">
                    <i class="pi pi-info-circle" aria-hidden="true"></i>
                    <span>{{ TEXTS.calendarHint }}</span>
                </p>

                <div class="passers-editor__calendar" :class="{ 'passers-editor__calendar--pulse': calendarPulse }">
                    <DatePicker
                        v-model="dateRange"
                        inline
                        selectionMode="range"
                        dateFormat="dd.mm.yy"
                        :manualInput="false"
                        :numberOfMonths="2"
                        :responsiveOptions="[{ breakpoint: '900px', numMonths: 1 }]"
                        :disabled="triggering"
                        @month-change="onMonthChange"
                    >
                        <template #date="slotProps">
                            <span class="passers-editor__day">
                                <span class="passers-editor__day-number">{{ slotProps.date.day }}</span>
                                <span
                                    v-if="sumFor(slotProps.date) === 0"
                                    class="passers-editor__day-empty"
                                    aria-label="Keine Passanten erfasst"
                                    v-tooltip.top="'Keine Passanten erfasst'"
                                ></span>
                                <span
                                    v-else-if="sumFor(slotProps.date) != null"
                                    class="passers-editor__day-row"
                                >
                                    <span class="passers-editor__day-dot" aria-hidden="true"></span>
                                    <span class="passers-editor__day-sum">
                                        {{ dateFormatter.format(sumFor(slotProps.date)) }}
                                    </span>
                                </span>
                            </span>
                        </template>
                    </DatePicker>
                </div>

                <div class="passers-editor__legend">
                    <span class="passers-editor__legend-dot" aria-hidden="true"></span>
                    <span>{{ TEXTS.cachedLegend }}</span>
                </div>
            </div>

            <hr class="passers-editor__divider" />

            <div v-if="triggering" class="passers-editor__busy-banner" role="status">
                <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
                <span>{{ TEXTS.loadingOverlay }}</span>
            </div>
        </div>
    </TileEditorContainer>
</template>

<style lang="scss">
.passers-editor {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    align-items: center;

    &--busy {
        cursor: progress;

        .passers-editor__calendar,
        .passers-editor__pills {
            pointer-events: none;
            opacity: 0.55;
        }
    }

    &__pills {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    &__pill {
        cursor: pointer;

        // The InputText itself is readonly — keep the caret away so it
        // doesn't look editable, but still let the click bubble to the
        // wrapper that pulses the calendar.
        input {
            cursor: pointer;
            caret-color: transparent;
            user-select: none;
        }
    }

    &__pills-arrow {
        color: var(--p-text-muted-color);
    }

    // Wraps calendar + legend + divider + actions so the right-aligned
    // rows below the calendar share the calendar's width.
    &__panel {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        width: fit-content;
        max-width: 100%;
    }

    &__hint {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        margin: 0;
        color: var(--p-text-muted-color);
        font-size: 0.8rem;

        i {
            font-size: 0.9rem;
            color: var(--p-primary-color);
        }
    }

    &__calendar {
        --p-datepicker-panel-padding: 0.375rem;
        --p-datepicker-header-padding: 0 0 0.25rem;
        --p-datepicker-group-gap: 0.5rem;
        --p-datepicker-day-view-margin: 0.25rem 0 0;
        --p-datepicker-week-day-padding: 0.125rem;
        --p-datepicker-date-width: 2.25rem;
        --p-datepicker-date-height: 2rem;
        --p-datepicker-date-padding: 0.0625rem;

        position: relative;
        align-self: center;
        transition: opacity 0.15s ease;
        border-radius: 6px;

        &--pulse {
            animation: passersEditorPulse 1.2s ease-out 1;
        }
    }

    @keyframes passersEditorPulse {
        0% {
            box-shadow: 0 0 0 0 color-mix(in srgb, var(--p-primary-color), transparent 45%);
        }
        70% {
            box-shadow: 0 0 0 14px transparent;
        }
        100% {
            box-shadow: 0 0 0 0 transparent;
        }
    }

    &__day {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.125rem;
        width: 100%;
        height: 100%;
        line-height: 1;
    }

    &__day-row {
        display: flex;
        align-items: center;
        gap: 0.125rem;
    }

    &__day-number {
        font-size: 0.875rem;
    }

    &__day-dot {
        flex: 0 0 0.25rem;
        height: 0.25rem;
        border-radius: 50%;
        background-color: var(--p-primary-color);
    }

    &__day-sum {
        font-size: 0.65rem;
        color: var(--p-primary-color);
        font-variant-numeric: tabular-nums;
    }

    &__day-empty {
        width: 0.4rem;
        height: 0.4rem;
        border-radius: 50%;
        background-color: var(--p-text-muted-color);
    }

    &__trigger {
        font-weight: 600;
    }

    &__busy-banner {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.55rem 0.75rem;
        border-radius: 4px;
        background-color: var(--p-highlight-background);
        color: var(--p-highlight-color);
        font-size: 0.85rem;

        i {
            font-size: 1rem;
        }
    }

    &__legend {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.5rem;
        color: var(--p-text-color);
        font-size: 0.8rem;
    }

    &__legend-dot {
        display: inline-block;
        width: 0.6rem;
        height: 0.6rem;
        border-radius: 50%;
        background-color: var(--p-primary-color);
    }
}
</style>
