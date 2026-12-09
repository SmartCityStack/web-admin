<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import MediaThumbnail from '@/components/EditorShared/MediaThumbnail.vue';
import Textarea from 'primevue/textarea';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import CsvImportsPanel from '@/components/EditorTypes/CsvImportsPanel.vue';
import GenericTypeEditor from '@/components/EditorTypes/GenericTypeEditor.vue';
import UsersEditor from '@/components/EditorTypes/UsersEditor.vue';
import { getCurrentUser } from '@/services/authApi.js';
import { fileDownloadPath } from '@/services/filesApi.js';
import { listMedia } from '@/services/mediaLibraryApi.js';
import { getPlatformSettings, savePlatformSettings, sendSmtpTest } from '@/services/platformApi.js';

const route = useRoute();
const isAdmin = getCurrentUser()?.is_admin === true;
const userTab = { key: 'users', label: isAdmin ? 'Benutzer' : 'Mein Profil' };
const tabs = isAdmin ? [
    { key: 'profile', label: 'Plattformprofil' },
    userTab,
    { key: 'smtp', label: 'SMTP-Test' },
    { key: 'csv', label: 'CSV-Import' },
    { key: 'types', label: 'Inhaltstypen' },
] : [userTab];
const tab = computed(() => tabs.find(({ key }) => key === route.query.tab)?.key ?? tabs[0].key);
const contactFields = [
    { key: 'name', label: 'Kontaktname', max: 255 },
    { key: 'email', label: 'E-Mail', type: 'email', max: 255 },
    { key: 'phone', label: 'Telefon', type: 'tel', max: 80 },
    { key: 'website', label: 'Webseite', type: 'url', max: 2048 },
    { key: 'address', label: 'Adresse', max: 1000 },
];
const platform = reactive({ title: '', description: '', contact: {}, settings: '{}', logoFileId: null });
const logoMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);
const logoFiles = ref([]);
const storedLogo = ref(null);
const logoFilesLoading = ref(false);
const logoFilesError = ref('');
const selectedLogo = computed(() => logoFiles.value.find(file => file.id === platform.logoFileId)
    ?? (storedLogo.value?.id === platform.logoFileId ? storedLogo.value : null));
const initial = ref(null);
const loading = ref(false);
const saving = ref(false);
const accessDenied = ref(false);
const loadError = ref('');
const saveError = ref('');
const saveSuccess = ref('');
const smtpBusy = ref(false);
const smtpError = ref('');
const smtpResult = ref(null);
const accountEmail = getCurrentUser()?.email;

function populate(data) {
    platform.title = data.title;
    platform.description = data.description ?? '';
    platform.logoFileId = data.logo_file_id ?? null;
    storedLogo.value = data.logo
        ? { id: data.logo.id, name: data.title + ' - Logo', mime: data.logo.mime_type, url: fileDownloadPath(data.logo.id) }
        : null;
    platform.contact = Object.fromEntries(contactFields.map(({ key }) => [key, data.contact?.[key] ?? '']));
    platform.settings = JSON.stringify(data.settings ?? {}, null, 2);
    initial.value = {
        title: platform.title,
        description: platform.description,
        logoFileId: platform.logoFileId,
        contact: { ...platform.contact },
        settings: platform.settings,
    };
}

function errorMessage(error) {
    const details = Object.values(error.body?.errors ?? {}).flat();
    return details.length ? details.join(' ') : error.message;
}

async function load() {
    loading.value = true;
    loadError.value = '';
    try {
        populate(await getPlatformSettings());
    } catch (error) {
        accessDenied.value = error.status === 403;
        loadError.value = accessDenied.value
            ? 'Für die Einstellungen sind Administratorrechte erforderlich.'
            : 'Das Plattformprofil konnte nicht geladen werden.';
    } finally {
        loading.value = false;
    }
}

async function loadLogoFiles() {
    logoFilesLoading.value = true;
    logoFilesError.value = '';
    try {
        logoFiles.value = (await listMedia()).filter(file => file.is_public === true && logoMimeTypes.has(file.mime));
    } catch {
        logoFilesError.value = 'Die Bilder aus der Medienbibliothek konnten nicht geladen werden.';
    } finally {
        logoFilesLoading.value = false;
    }
}

onMounted(() => {
    if (isAdmin) {
        load();
        loadLogoFiles();
    }
});

async function save() {
    if (!initial.value || saving.value) return;
    saveError.value = '';
    saveSuccess.value = '';
    saving.value = true;
    try {
        const original = initial.value;
        const payload = {};
        if (platform.title.trim() !== original.title) payload.title = platform.title.trim();
        if (platform.logoFileId !== original.logoFileId) payload.logo_file_id = platform.logoFileId;
        if (platform.description !== original.description) payload.description = platform.description.trim() || null;
        const contact = {};
        for (const { key } of contactFields) {
            if (platform.contact[key] !== original.contact[key]) contact[key] = platform.contact[key].trim() || null;
        }
        if (Object.keys(contact).length) payload.contact = contact;
        if (platform.settings !== original.settings) {
            let settings;
            try {
                settings = JSON.parse(platform.settings);
            } catch {
                throw new Error('Die erweiterten Einstellungen enthalten ungültiges JSON.');
            }
            if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
                throw new Error('Die erweiterten Einstellungen müssen ein JSON-Objekt sein.');
            }
            payload.settings = settings;
        }
        if (!Object.keys(payload).length) {
            saveSuccess.value = 'Keine Änderungen vorhanden.';
            return;
        }

        populate(await savePlatformSettings(payload));
        saveSuccess.value = 'Plattformprofil gespeichert.';
    } catch (error) {
        saveError.value = errorMessage(error);
    } finally {
        saving.value = false;
    }
}

async function testSmtp() {
    if (smtpBusy.value) return;
    smtpBusy.value = true;
    smtpError.value = '';
    smtpResult.value = null;
    try {
        smtpResult.value = await sendSmtpTest();
    } catch (error) {
        smtpError.value = error.status === 429
            ? 'Das Limit für Testmails ist erreicht. Bitte später erneut versuchen.'
            : errorMessage(error);
    } finally {
        smtpBusy.value = false;
    }
}
</script>

<template>
    <main class="settings">
        <h1>Einstellungen</h1>
        <Message v-if="accessDenied && tab !== 'users'" severity="error" :closable="false">{{ loadError }}</Message>
        <template v-else>
            <nav v-if="tabs.length > 1" class="settings__nav" aria-label="Einstellungsbereiche">
                <RouterLink v-for="item in tabs" :key="item.key" custom
                    :to="{ name: 'settings', query: item.key === 'profile' ? {} : { tab: item.key } }"
                    v-slot="{ href, navigate }">
                    <a :href="href" :aria-current="tab === item.key ? 'page' : undefined"
                        @click="navigate">{{ item.label }}</a>
                </RouterLink>
            </nav>

            <TileEditorContainer v-if="tab === 'profile'" header="Plattformprofil" icon="pi pi-cog">
                <p v-if="loading" role="status">Plattformprofil wird geladen …</p>
                <template v-else-if="loadError">
                    <Message severity="error" :closable="false">{{ loadError }}</Message>
                    <Button label="Erneut laden" outlined @click="load" />
                </template>
                <form v-else-if="initial" class="settings__form" @submit.prevent="save">
                    <Message v-if="saveError" severity="error" :closable="false">{{ saveError }}</Message>
                    <Message v-if="saveSuccess" severity="success" :closable="false">{{ saveSuccess }}</Message>
                    <label for="platform-title">Titel</label>
                    <InputText id="platform-title" v-model="platform.title" required maxlength="255" :disabled="saving" />
                    <label id="platform-logo-label" for="platform-logo">Logo</label>
                    <Select inputId="platform-logo" aria-labelledby="platform-logo-label" v-model="platform.logoFileId" :options="logoFiles"
                        optionLabel="name" optionValue="id" placeholder="Bild aus der Medienbibliothek wählen"
                        filter :loading="logoFilesLoading" :disabled="saving || logoFilesLoading || !!logoFilesError"
                        emptyMessage="Keine passenden öffentlichen Bilder vorhanden." />
                    <div v-if="selectedLogo" class="settings__logo-preview">
                        <MediaThumbnail :item="selectedLogo" />
                    </div>
                    <Message v-if="platform.logoFileId !== null && !selectedLogo && !logoFilesLoading && !logoFilesError"
                        severity="warn" :closable="false">Das gespeicherte Logo ist nicht mehr als öffentliches Bild verfügbar.</Message>
                    <Button v-if="platform.logoFileId !== null" type="button" label="Logo entfernen"
                        text :disabled="saving" @click="platform.logoFileId = null" />
                    <template v-if="logoFilesError">
                        <Message severity="warn" :closable="false">{{ logoFilesError }}</Message>
                        <Button type="button" label="Bilder erneut laden" text @click="loadLogoFiles" />
                    </template>
                    <label for="platform-description">Öffentliche Beschreibung</label>
                    <Textarea id="platform-description" v-model="platform.description" :rows="4" maxlength="10000" :disabled="saving" />
                    <fieldset class="settings__form">
                        <legend>Öffentlicher Kontakt</legend>
                        <template v-for="field in contactFields" :key="field.key">
                            <label :for="'platform-contact-' + field.key">{{ field.label }}</label>
                            <InputText :id="'platform-contact-' + field.key" v-model="platform.contact[field.key]"
                                :type="field.type ?? 'text'" :maxlength="field.max" :disabled="saving" />
                        </template>
                    </fieldset>
                    <details>
                        <summary>Erweiterte Einstellungen</summary>
                        <div class="settings__form">
                            <label for="platform-json">Plattformkonfiguration (JSON)</label>
                            <Textarea id="platform-json" v-model="platform.settings" :rows="8"
                                aria-describedby="platform-json-help" spellcheck="false" :disabled="saving" />
                            <small id="platform-json-help">Dieses JSON-Objekt ersetzt die gespeicherte Konfiguration. Zugangsdaten gehören in die Serverumgebung.</small>
                        </div>
                    </details>
                    <Button type="submit" label="Speichern" icon="pi pi-save" :loading="saving" />
                </form>
            </TileEditorContainer>

            <TileEditorContainer v-else-if="tab === 'smtp'" header="SMTP-Test" icon="pi pi-envelope">
                <div class="settings__form">
                    <p v-if="accountEmail">Die Testmail geht an die E-Mail-Adresse deines Kontos ({{ accountEmail }}).</p>
                    <p v-else>Die Testmail geht an die E-Mail-Adresse deines Kontos.</p>
                    <Button type="button" label="Testmail senden" icon="pi pi-send" :loading="smtpBusy" @click="testSmtp" />
                    <Message v-if="smtpError" severity="error" :closable="false">{{ smtpError }}</Message>
                    <Message v-if="smtpResult?.accepted" severity="success" :closable="false">
                        Der SMTP-Server hat die Testmail an {{ smtpResult.recipient }} angenommen.
                    </Message>
                </div>
            </TileEditorContainer>

            <CsvImportsPanel v-else-if="tab === 'csv'" />
            <GenericTypeEditor v-else-if="tab === 'types'" header="Inhaltstypen" />
            <UsersEditor v-else :header="isAdmin ? 'Benutzerverwaltung' : 'Mein Profil'" />
        </template>
    </main>
</template>

<style scoped>

.settings__logo-preview :deep(img) {
    display: block;
    max-width: 100%;
    max-height: 6rem;
    object-fit: contain;
}

.settings { display: grid; gap: 1rem; }
.settings h1 { margin: 0; font-size: 1.5rem; }
.settings__nav { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.settings__nav a { color: inherit; border: 1px solid var(--p-content-border-color); border-radius: 0.5rem; padding: 0.5rem 0.75rem; }
.settings__nav a[aria-current="page"] { color: var(--p-primary-color); border-color: currentColor; }
.settings__form { display: grid; gap: 0.75rem; max-width: 46rem; min-width: 0; }
.settings__form button { justify-self: start; }
.settings__form fieldset { border: 1px solid var(--p-content-border-color); border-radius: 0.5rem; margin: 0; padding: 0.75rem; }
.settings__form details > div { margin-block-start: 0.75rem; }
</style>
