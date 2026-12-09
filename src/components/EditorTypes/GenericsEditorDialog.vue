<template>
    <Dialog v-model:visible="dialogVisible" :header="headerLabel" modal maximizable
        class="admin-dialog admin-dialog--entry">
        <div>

            <!-- * TITLE -->
            <InputText v-model="data.title" name="title" class="title-input" type="text" placeholder="Titel hinzufügen*"
                fluid />
            <hr />
            <!-- * CONTENT -->
            <div class="add-field add-field--content">
                <i class="pi pi--group pi-align-left" aria-hidden="true"></i>
                <Button v-if="!showContentGroup" label="Text hinzufügen" text @click="addText" />
                <div v-else class="field-group">
                    <Editor ref="contentInputRef" v-model="data.content" placeholder="Text eingeben…">
                        <template v-slot:toolbar>
                            <span class="ql-formats">
                                <button v-tooltip.bottom="'Bold'" class="ql-bold"></button>
                            </span>
                        </template>
                    </Editor>
                    <div class="field-group__footer">
                        <Button label="Text entfernen" icon="pi pi-times" severity="secondary" text size="small"
                            @click="removeContent" />
                    </div>
                </div>
            </div>
            <hr />
            <!-- * ADDRESS/LOCATION -->
            <div class="add-field add-field--location">
                <i class="pi pi--group pi-map-marker" aria-hidden="true"></i>
                <Button v-if="!showLocationGroup" label="Ort hinzufügen" text @click="addLocation" />
                <div v-else class="field-group">
                    <div class="location-row-street-street_info">
                        <div class="location-row-street admin-field">
                            <label for="location_street_label">Straße und Nr.</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-home"></i>
                                </InputGroupAddon>
                                <InputText id="location_street_label" v-model="data.street" />
                            </InputGroup>
                        </div>
                        <div class="location-row-street admin-field">
                            <label for="location_street_info_label">Zusatz</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-address-book"></i>
                                </InputGroupAddon>
                                <InputText id="location_street_info_label" v-model="data.street_info" />
                            </InputGroup>
                        </div>
                    </div>
                    <div class="location-row-plz-city">
                        <div class="admin-field">
                            <label for="location_plz_label">PLZ</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-envelope" aria-hidden="true"></i>
                                </InputGroupAddon>
                                <InputText id="location_plz_label" v-model="data.plz" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="location_city_label">Stadt</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-building" aria-hidden="true"></i>
                                </InputGroupAddon>
                                <InputText id="location_city_label" v-model="data.city" />
                            </InputGroup>
                        </div>
                    </div>
                    <div class="admin-field">
                        <label for="location_country_label">Ländercode (ISO)</label>
                        <InputGroup>
                            <InputGroupAddon>
                                <i class="pi pi-globe" aria-hidden="true"></i>
                            </InputGroupAddon>
                            <InputText id="location_country_label" v-model="data.country" maxlength="2" />
                        </InputGroup>
                    </div>
                    <small class="location-coordinates-heading">Genaue Kartenposition</small>
                    <div class="location-row-coordinates">
                        <div class="admin-field">
                            <label for="location_latitude_label">Breite (Latitude)</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-arrow-up" aria-hidden="true"></i>
                                </InputGroupAddon>
                                <InputText id="location_latitude_label" v-model="data.latitude" />
                            </InputGroup>
                        </div>
                        <div class="admin-field">
                            <label for="location_longitude_label">Länge (Longitude)</label>
                            <InputGroup>
                                <InputGroupAddon>
                                    <i class="pi pi-arrow-right" aria-hidden="true"></i>
                                </InputGroupAddon>
                                <InputText id="location_longitude_label" v-model="data.longitude" />
                            </InputGroup>
                        </div>
                    </div>
                    <div class="field-group__footer">
                        <Button label="Ort entfernen" icon="pi pi-times" severity="secondary" text size="small"
                            @click="removeLocation" />
                    </div>
                </div>
            </div>
            <hr />
            <!-- * CONTACT -->
            <div class="add-field add-field--contact">
                <i class="pi pi--group pi-users" aria-hidden="true"></i>
                <Button v-if="!showContactGroup" label="Kontaktdaten hinzufügen" text @click="addContact" />
                <div v-else class="field-group">
                    <div class="admin-field">
                        <label for="contact_web_label">Webseite</label>
                        <InputGroup>
                            <InputGroupAddon>
                                <i class="pi pi-globe"></i>
                            </InputGroupAddon>
                            <InputText id="contact_web_label" v-model="data.website" />
                        </InputGroup>
                    </div>
                    <div class="admin-field">
                        <label for="contact_email_label">E-Mail</label>
                        <InputGroup>
                            <InputGroupAddon>
                                <i class="pi pi-envelope"></i>
                            </InputGroupAddon>
                            <InputText id="contact_email_label" v-model="data.email" type="email" />
                        </InputGroup>
                    </div>
                    <div class="admin-field">
                        <label for="contact_phone_label">Telefon</label>
                        <InputGroup>
                            <InputGroupAddon>
                                <i class="pi pi-phone"></i>
                            </InputGroupAddon>
                            <InputText id="contact_phone_label" v-model="data.phone" type="tel" />
                        </InputGroup>
                    </div>
                    <div class="field-group__footer">
                        <Button label="Kontaktdaten entfernen" icon="pi pi-times" severity="secondary" text size="small"
                            @click="removeContact" />
                    </div>
                </div>
            </div>
            <hr />
            <!-- * ATTACHMENTS -->
            <div class="add-field add-field--attachments">
                <i class="pi pi--group pi-paperclip" aria-hidden="true"></i>
                <Button v-if="!showAttachmentsGroup" label="Anhänge hinzufügen" text @click="addAttachments" />
                <div v-else class="field-group">
                    <div v-if="data.attachments.length" class="attachment-grid">
                        <div v-for="att in data.attachments" :key="att.id" class="attachment-chip">
                            <MediaThumbnail v-if="attachmentKind(att).isImage" :item="att"
                                class="attachment-chip__thumb" />
                            <span v-else class="attachment-chip__thumb attachment-chip__thumb--file">
                                <i :class="attachmentKind(att).icon" aria-hidden="true"></i>
                            </span>
                            <span class="attachment-chip__name" :title="att.name">{{ att.name }}</span>
                            <Button icon="pi pi-times" text rounded size="small" severity="danger"
                                :aria-label="`${att.name} entfernen`" class="attachment-chip__remove"
                                @click="removeAttachment(att.id)" />
                        </div>
                    </div>
                    <small v-else class="attachment-empty">Noch keine Anhänge ausgewählt.</small>
                    <Button label="Aus Medienbibliothek wählen" icon="pi pi-images" outlined
                        @click="pickerVisible = true" />
                    <div class="field-group__footer">
                        <Button label="Anhänge entfernen" icon="pi pi-times" severity="secondary" text size="small"
                            @click="removeAttachments" />
                    </div>
                </div>
            </div>
            <hr />
            <!-- * TYPE -->
            <div class="add-field add-field--type">
                <i class="pi pi--group pi-folder-open" aria-hidden="true"></i>
                <Button v-if="!showTypeGroup" label="Typ einordnen*" text @click="addType" />
                <div v-else class="field-group">
                    <GenericTypeSelect ref="typeInputRef" id="type_label" v-model="data.type" label="Typ" :disabled="isEdit" />
                </div>
            </div>
            <div class="field-group">
                <label for="entry-categories">Kategorien</label>
                <MultiSelect inputId="entry-categories" v-model="data.categories" :options="categories"
                    optionLabel="label" optionValue="slug" placeholder="Standardkategorie des Typs" />
                <label for="entry-schema-version">Schemaversion</label>
                <InputNumber inputId="entry-schema-version" v-model="data.schemaVersion" :min="1"
                    :max="2147483647" :useGrouping="false" :placeholder="isEdit ? 'Bisherige Version' : 'Neueste Version'" />
                <label for="entry-meta">Metadaten (JSON)</label>
                <Textarea id="entry-meta" v-model="data.metaJson" :rows="5" spellcheck="false" />
            </div>
        </div>

        <template #footer>
            <small class="dialog__footer-hint">* Pflichtfelder</small>
            <Button label="Abbrechen" severity="secondary" :disabled="saving" @click="cancel" />
            <Button label="Speichern" :loading="saving" @click="save" />
        </template>
    </Dialog>

    <MediaPickerDialog
        v-model:visible="pickerVisible"
        :selected="data.attachments"
        @apply="onAttachmentsApply"
    />
</template>

<script setup>
import { ref, reactive, nextTick, computed, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Editor from 'primevue/editor';
import MultiSelect from 'primevue/multiselect';
import InputNumber from 'primevue/inputnumber';
import Textarea from 'primevue/textarea';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';


import InputGroup from 'primevue/inputgroup';
import InputGroupAddon from 'primevue/inputgroupaddon';

import GenericTypeSelect from '../EditorShared/GenericTypeSelect.vue';
import MediaPickerDialog from '../EditorShared/MediaPickerDialog.vue';

import { createGeneric, updateGeneric, listCategories } from '@/services/genericsApi.js';
import MediaThumbnail from '@/components/EditorShared/MediaThumbnail.vue';
import { classifyMedia } from '@/constants/mediaTypes.js';


const props = defineProps({
    entry: { type: Object, default: null },
    defaultCategory: { type: String, default: null },
});

const emit = defineEmits(['saved']);

const visible = defineModel('visible', { type: Boolean, default: false });

const isEdit = computed(() => props.entry != null);
const headerLabel = computed(() => isEdit.value ? 'Eintrag bearbeiten' : 'Neuer Dashboard-Eintrag');

const emptyData = () => ({
    title: '',
    content: '',
    type: null,
    street: '',
    street_info: '',
    plz: '',
    city: '',
    country: 'DE',
    categories: [],
    schemaVersion: null,
    metaJson: '{}',
    latitude: '',
    longitude: '',
    website: '',
    email: '',
    phone: '',
    attachments: [],
});

const data = reactive(emptyData());
const saving = ref(false);
const toast = useToast();
const confirm = useConfirm();

let snapshot = null;
const categories = ref([]);

const stateSignature = () => JSON.stringify({
    data: { ...data },
    showContentGroup: showContentGroup.value,
    showLocationGroup: showLocationGroup.value,
    showContactGroup: showContactGroup.value,
    showAttachmentsGroup: showAttachmentsGroup.value,
    showTypeGroup: showTypeGroup.value,
});

const isDirty = () => snapshot != null && stateSignature() !== snapshot;

const dialogVisible = computed({
    get: () => visible.value,
    set: (val) => {
        if (val) {
            visible.value = true;
            return;
        }
        attemptClose();
    },
});

const attemptClose = () => {
    if (!isDirty()) {
        visible.value = false;
        return;
    }
    confirm.require({
        header: 'Änderungen verwerfen?',
        message: 'Ungespeicherte Änderungen gehen verloren.',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Verwerfen',
        rejectLabel: 'Weiter bearbeiten',
        acceptProps: { severity: 'danger' },
        accept: () => { visible.value = false; },
    });
};

const showContentGroup = ref(false);
const contentInputRef = ref(null);

const showLocationGroup = ref(false);
const streetInputRef = ref(null);

const showContactGroup = ref(false);
const webInputRef = ref(null);

const showAttachmentsGroup = ref(false);
const pickerVisible = ref(false);

const showTypeGroup = ref(false);
const typeInputRef = ref(null);

const addText = () => {
    showContentGroup.value = true;
};

const addLocation = async () => {
    showLocationGroup.value = true;
    await nextTick();
    streetInputRef.value?.$el?.focus();
};

const addContact = async () => {
    showContactGroup.value = true;
    await nextTick();
    webInputRef.value?.$el?.focus();
};

const addType = async () => {
    showTypeGroup.value = true;
    await nextTick();
    typeInputRef.value?.$el?.focus();
};

const removeContent = () => {
    showContentGroup.value = false;
    data.content = null;
};

const removeLocation = () => {
    showLocationGroup.value = false;
    data.street = null;
    data.street_info = null;
    data.plz = null;
    data.city = null;
    data.country = 'DE';
    data.latitude = null;
    data.longitude = null;
};

const removeContact = () => {
    showContactGroup.value = false;
    data.website = null;
    data.email = null;
    data.phone = null;
};

const addAttachments = () => {
    showAttachmentsGroup.value = true;
    pickerVisible.value = true;
};

const onAttachmentsApply = (list) => {
    data.attachments = list;
};

const removeAttachment = (id) => {
    data.attachments = data.attachments.filter((a) => a.id !== id);
};

const removeAttachments = () => {
    showAttachmentsGroup.value = false;
    data.attachments = [];
};

const attachmentKind = (att) => classifyMedia(att);

const normalizeAttachment = (a) => ({
    id: a.id,
    url: a.url ?? '',
    name: a.name ?? '',
    mime: a.mime ?? '',
});

const fillFromEntry = (entry) => {
    Object.assign(data, emptyData());
    if (!entry) return;
    data.title = entry.title ?? '';
    data.content = entry.content ?? '';
    data.type = entry.type ?? null;
    data.street = entry.street ?? null;
    data.street_info = entry.street_info ?? null;
    data.plz = entry.plz ?? '';
    data.city = entry.city ?? '';
    data.country = entry.country ?? '';
    data.categories = [...(entry.category_overrides ?? [])];
    data.schemaVersion = entry.schema_version ?? null;
    data.latitude = entry.latitude ?? '';
    data.longitude = entry.longitude ?? '';
    data.website = entry.website ?? '';
    data.email = entry.email ?? '';
    data.phone = entry.phone ?? '';

    const { attachments, ...meta } = entry.meta ?? {};
    data.metaJson = JSON.stringify(meta, null, 2);
    data.attachments = Array.isArray(attachments)
        ? attachments.filter((a) => a && a.id != null).map(normalizeAttachment)
        : [];
};

const buildMeta = () => {
    const meta = JSON.parse(data.metaJson);
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
        throw new Error('Metadaten müssen ein JSON-Objekt sein.');
    }
    if (data.attachments.length) meta.attachments = data.attachments;
    else if (Array.isArray(props.entry?.meta?.attachments)) meta.attachments = [];
    return meta;
};

const toPayload = () => ({
    type: data.type,
    categories: data.categories,
    ...(data.schemaVersion == null ? {} : { schema_version: data.schemaVersion }),
    title: data.title,
    content: data.content || null,
    street: data.street || null,
    street_info: data.street_info || null,
    plz: data.plz || null,
    city: data.city || null,
    country: data.country?.trim().toUpperCase() || null,
    latitude: data.latitude === '' ? null : data.latitude,
    longitude: data.longitude === '' ? null : data.longitude,
    website: data.website || null,
    email: data.email || null,
    phone: data.phone || null,
    meta: buildMeta(),
});

const cancel = () => {
    attemptClose();
};

const save = async () => {
    if (!data.title?.trim() || data.type == null) {
        toast.add({
            severity: 'warn',
            summary: 'Pflichtfelder fehlen',
            detail: 'Bitte Titel und Typ angeben.',
            life: 3000,
        });
        if (data.type == null) showTypeGroup.value = true;
        return;
    }
    saving.value = true;
    try {
        const payload = toPayload();
        const saved = isEdit.value
            ? await updateGeneric({ id: props.entry.id, ...payload })
            : await createGeneric(payload);
        toast.add({
            severity: 'success',
            summary: isEdit.value ? 'Gespeichert.' : 'Hinzugefügt.',
            life: 2000,
        });
        emit('saved', saved);
        visible.value = false;
    } catch (err) {
        toast.add({
            severity: 'error',
            summary: 'Speichern fehlgeschlagen',
            detail: err?.message,
            life: 4000,
        });
    } finally {
        saving.value = false;
    }
};

watch(visible, (isVisible) => {
    if (isVisible && !categories.value.length) {
        listCategories().then((items) => {
            categories.value = items.map(({ slug, labels }) => ({ slug, label: labels.de }));
        }).catch((err) => {
            toast.add({ severity: 'error', summary: 'Kategorien konnten nicht geladen werden.', detail: err.message, life: 4000 });
        });
    }
    if (!isVisible) {
        snapshot = null;
        return;
    }
    const entry = props.entry;
    fillFromEntry(entry);
    if (!entry && props.defaultCategory) data.categories = [props.defaultCategory];
    showContentGroup.value = !!entry?.content;
    showLocationGroup.value = !!(entry?.street || entry?.street_info || entry?.plz || entry?.city || entry?.latitude || entry?.longitude);
    showContactGroup.value = !!(entry?.website || entry?.email || entry?.phone);
    showAttachmentsGroup.value = data.attachments.length > 0;
    pickerVisible.value = false;
    showTypeGroup.value = data.type != null;
    snapshot = stateSignature();
});
</script>

<style lang="scss" scoped>
hr {
    display: block;
    height: 1px;
    border: 0;
    border-top: 1px solid var(--p-content-border-color);
    margin: 1em 0;
    padding: 0;
}


.add-field {
    display: flex;
    align-items: center;
    gap: .25rem;

    .pi--group {
        margin: 0 .5rem;

        &:has(+ .field-group) {
            align-self: flex-start;
            padding-top: .57rem;
        }

        &.pi-folder-open:has(+ .field-group) {
            padding-top: .85rem;
        }
    }

    .field-group {
        flex: 1;
        min-width: 0;
        margin-left: .5rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;

        &__footer {
            display: flex;
            justify-content: flex-end;
            margin-top: .25rem;

            .p-button {
                width: auto;
                justify-content: center;
            }
        }
    }

    .p-button {
        width: 100%;
        justify-content: start;
    }
}

.location-row-plz-city,
.location-row-coordinates,
.location-row-street-street_info {
    display: grid;
    gap: .5rem;
}

.location-row-street-street_info {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
}

.location-row-plz-city {
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
}

.location-row-coordinates {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 36rem) {
    .location-row-plz-city,
    .location-row-coordinates,
    .location-row-street-street_info {
        grid-template-columns: minmax(0, 1fr);
    }
}
.location-coordinates-heading {
    font-size: 0.75rem;
    color: var(--p-text-muted-color);
    margin-bottom: -.5rem;
}

.dialog__footer-hint {
    align-self: center;
    margin-inline-end: auto;
}

.attachment-grid {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.attachment-chip {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.35rem 0.4rem;
    border: 1px solid var(--p-content-border-color);
    border-radius: 8px;
    background: var(--p-content-background);

    &__thumb {
        width: 2.5rem;
        height: 2.5rem;
        flex: 0 0 auto;
        object-fit: cover;
        border-radius: 6px;
        background: repeating-conic-gradient(var(--p-content-hover-background) 0 25%, var(--p-content-background) 0 50%) 50% / 12px 12px;

        &--file {
            display: flex;
            align-items: center;
            justify-content: center;
            background: var(--app-background);
            color: var(--p-text-muted-color);

            .pi {
                font-size: 1.25rem;
            }
        }
    }

    &__name {
        flex: 1 1 auto;
        min-width: 0;
        font-size: 0.85rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    &__remove.p-button {
        width: auto;
        flex: 0 0 auto;
    }
}

.attachment-empty {
    color: var(--p-text-muted-color);
    font-size: 0.8rem;
}
</style>
