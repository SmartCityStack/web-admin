<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import Select from 'primevue/select';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Textarea from 'primevue/textarea';
import TileEditorContainer from '@/components/EditorShared/TileEditorContainer.vue';
import { getCurrentUser } from '@/services/authApi.js';
import { getSurvey, getSurveyResults, listSurveyResponses, listSurveys, saveSurvey } from '@/services/surveyApi.js';

const route = useRoute();
const backQuery = computed(() => typeof route.query.category === 'string' ? { category: route.query.category } : {});
const isAdmin = getCurrentUser()?.is_admin === true;
const statuses = { draft: 'Entwurf', published: 'Veröffentlicht', closed: 'Geschlossen' };
const types = { text: 'Freitext', single_choice: 'Einfachauswahl', multiple_choice: 'Mehrfachauswahl' };
const questionTypes = Object.entries(types).map(([value, label]) => ({ value, label }));
const delivery = { not_requested: 'Deaktiviert', pending: 'Ausstehend', forwarded: 'Weitergeleitet', not_configured: 'Kein Ziel konfiguriert', failed: 'Fehlgeschlagen' };
const newQuestion = () => ({ key: '', label: '', type: 'text', required: false, optionsText: '' });
const newSurvey = () => ({ slug: '', title: '', description: '', require_email: false, forward_responses: false, questions: [newQuestion()] });

const selected = ref('');
const detailRevision = ref(0);
const section = ref('edit');
const listPage = ref(1);
const responsePage = ref(1);
const revision = ref(0);
const listing = ref(null);
const responses = ref(null);
const results = ref(null);
const form = ref(null);
const loadingList = ref(false);
const loadingDetail = ref(false);
const loadingData = ref(false);
const listError = ref('');
const detailError = ref('');
const dataError = ref('');
const saveErrors = ref([]);
const saving = ref(false);
const saved = ref('');
const locked = computed(() => Boolean(form.value?.published_at));

watch([listPage, revision], async ([page], _, onCleanup) => {
    if (!isAdmin) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    loadingList.value = true;
    listError.value = '';
    try {
        const value = await listSurveys(page, controller.signal);
        if (!controller.signal.aborted) listing.value = value;
    } catch (error) {
        if (!controller.signal.aborted) listError.value = error.message;
    } finally {
        if (!controller.signal.aborted) loadingList.value = false;
    }
}, { immediate: true });

function showSurvey(survey) {
    form.value = { ...survey, questions: survey.questions.map(question => ({
        ...question, optionsText: question.options.join('\n'),
    })) };
}

watch([selected, detailRevision], async ([slug], _, onCleanup) => {
    detailError.value = '';
    loadingDetail.value = Boolean(slug);
    if (!slug) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
        const survey = await getSurvey(slug, controller.signal);
        if (!controller.signal.aborted) showSurvey(survey);
    } catch (error) {
        if (!controller.signal.aborted) detailError.value = error.message;
    } finally {
        if (!controller.signal.aborted) loadingDetail.value = false;
    }
});

watch([selected, section, responsePage, revision], async ([slug, panel, page], _, onCleanup) => {
    responses.value = null;
    results.value = null;
    dataError.value = '';
    loadingData.value = Boolean(slug && panel !== 'edit');
    if (!loadingData.value) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
        if (panel === 'responses') {
            const value = await listSurveyResponses(slug, page, controller.signal);
            if (!controller.signal.aborted) responses.value = value;
        } else {
            const value = await getSurveyResults(slug, controller.signal);
            if (!controller.signal.aborted) results.value = value;
        }
    } catch (error) {
        if (!controller.signal.aborted) dataError.value = error.message;
    } finally {
        if (!controller.signal.aborted) loadingData.value = false;
    }
});

function openSurvey(slug = '') {
    section.value = 'edit';
    responsePage.value = 1;
    saveErrors.value = [];
    saved.value = '';
    if (slug && slug === selected.value) return;
    form.value = slug ? null : newSurvey();
    selected.value = slug;
}

async function submit(status) {
    if (saving.value || !form.value) return;
    saving.value = true;
    saveErrors.value = [];
    saved.value = '';
    const survey = form.value;
    const slug = selected.value;
    const body = { forward_responses: survey.forward_responses };
    if (!locked.value) {
        Object.assign(body, {
            title: survey.title.trim(),
            description: survey.description?.trim() || null,
            require_email: survey.require_email,
            questions: survey.questions.map(({ key, label, type, required, optionsText }) => ({
                key: key.trim(), label: label.trim(), type, required,
                options: type === 'text' ? [] : optionsText.split('\n').map(option => option.trim()).filter(Boolean),
            })),
        });
    }
    if (!slug) body.slug = survey.slug.trim();
    if (status) body.status = status;
    try {
        const value = await saveSurvey(slug, body);
        selected.value = value.slug;
        showSurvey(value);
        if (!slug) listPage.value = 1;
        revision.value++;
        saved.value = 'Umfrage gespeichert.';
    } catch (error) {
        saveErrors.value = Object.values(error.body?.errors ?? {}).flat();
        if (saveErrors.value.length === 0) saveErrors.value = [error.message];
    } finally {
        saving.value = false;
    }
}

const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
const displayAnswer = (value) => Array.isArray(value) ? value.join(', ') : value;
</script>

<template>
    <main>
        <TileEditorContainer header="Umfragen" icon="pi pi-list-check">
            <template #primary>
                <Button v-if="isAdmin" label="Neue Umfrage" icon="pi pi-plus" :disabled="saving" @click="openSurvey()" />
            </template>
            <Message v-if="!isAdmin" severity="error" :closable="false">Die Umfrageverwaltung erfordert Administratorrechte.</Message>
            <div v-else class="surveys">
                <RouterLink :to="{ name: 'entries', query: backQuery }">Zur Themenübersicht</RouterLink>
                <Message v-if="listError" severity="error" :closable="false">{{ listError }}</Message>
                <div class="actions">
                    <Button label="Aktualisieren" icon="pi pi-refresh" outlined :disabled="loadingList || saving" @click="revision++" />
                    <Button label="Zurück" outlined :disabled="listPage <= 1 || loadingList || saving" @click="listPage--" />
                    <span v-if="listing">Seite {{ listPage }} / {{ listing.last_page }}</span>
                    <Button label="Weiter" outlined :disabled="!listing || listPage >= listing.last_page || loadingList || saving" @click="listPage++" />
                </div>
                <p v-if="loadingList" role="status">Umfragen werden geladen …</p>
                <p v-else-if="listing && !listing.data.length">Keine Umfragen vorhanden.</p>
                <ul v-else-if="listing" class="survey-list">
                    <li v-for="survey in listing.data" :key="survey.slug">
                        <Button :label="survey.title" text :disabled="saving" :aria-pressed="selected === survey.slug" @click="openSurvey(survey.slug)" />
                        <span>{{ statuses[survey.status] }} · {{ survey.responses_count }} Antworten</span>
                    </li>
                </ul>

                <p v-if="loadingDetail" role="status">Umfrage wird geladen …</p>
                <div v-if="detailError" class="actions">
                    <Message severity="error" :closable="false">{{ detailError }}</Message>
                    <Button label="Erneut laden" outlined @click="detailRevision++" />
                </div>
                <section v-if="form">
                    <h2>{{ selected ? form.title : 'Neue Umfrage' }}</h2>
                    <p v-if="selected">{{ statuses[form.status] }} · {{ selected }}</p>
                    <p v-if="form.status === 'published'">
                        Direktlink im Dashboard: <code>/?survey={{ encodeURIComponent(selected) }}</code>
                    </p>
                    <div v-if="selected" class="actions" aria-label="Ansicht">
                        <Button v-for="(label, name) in { edit: 'Bearbeiten', responses: 'Antworten', results: 'Auswertung' }"
                            :key="name" :label="label" :outlined="section !== name" :aria-pressed="section === name"
                            :disabled="saving" @click="section = name" />
                    </div>
                    <form v-if="section === 'edit'" class="surveys" @submit.prevent="submit()">
                        <Message v-if="locked" severity="info" :closable="false">Titel, Fragen und Teilnahmebedingungen sind seit der ersten Veröffentlichung gesperrt.</Message>
                        <label v-if="!selected">URL-Kennung
                            <InputText v-model="form.slug" required maxlength="100" pattern="[a-z][a-z0-9]*(?:-[a-z0-9]+)*" />
                        </label>
                        <label>Titel <InputText v-model="form.title" required maxlength="255" :readonly="locked" /></label>
                        <label>Beschreibung <Textarea v-model="form.description" maxlength="5000" rows="3" :readonly="locked" /></label>
                        <div class="admin-check"><Checkbox v-model="form.require_email" inputId="survey-email" binary :disabled="locked || saving" /> <label for="survey-email">E-Mail-Adresse erforderlich</label></div>
                        <div class="admin-check"><Checkbox v-model="form.forward_responses" inputId="survey-forward" binary :disabled="saving" /> <label for="survey-forward">Antworten an die Plattform-Kontaktadresse weiterleiten</label></div>

                        <fieldset v-for="(question, index) in form.questions" :key="index" class="surveys" :disabled="locked || saving">
                            <legend>Frage {{ index + 1 }}</legend>
                            <label>Fragenkennung
                                <InputText v-model="question.key" required maxlength="100" pattern="[a-z][a-z0-9]*(?:-[a-z0-9]+)*" />
                            </label>
                            <label>Fragetext <InputText v-model="question.label" required maxlength="500" /></label>
                            <div class="admin-field">
                                <label :for="`survey-type-${index}`">Fragetyp</label>
                                <Select :inputId="`survey-type-${index}`" v-model="question.type" :options="questionTypes"
                                    optionLabel="label" optionValue="value" :disabled="locked || saving" fluid />
                            </div>
                            <label v-if="question.type !== 'text'">Antwortoptionen (eine pro Zeile)
                                <Textarea v-model="question.optionsText" required rows="3" />
                            </label>
                            <div class="admin-check"><Checkbox v-model="question.required" :inputId="`survey-required-${index}`" binary :disabled="locked || saving" /> <label :for="`survey-required-${index}`">Pflichtfrage</label></div>
                            <Button v-if="!locked && form.questions.length > 1" type="button" label="Frage entfernen" severity="secondary" outlined @click="form.questions.splice(index, 1)" />
                        </fieldset>

                        <div class="actions">
                            <Button v-if="!locked" type="button" label="Frage hinzufügen" outlined :disabled="saving || form.questions.length >= 20" @click="form.questions.push(newQuestion())" />
                            <Button type="submit" :label="selected ? 'Speichern' : 'Entwurf anlegen'" :loading="saving" />
                            <Button v-if="selected && form.status !== 'published'" type="button"
                                :label="locked ? 'Wieder öffnen' : 'Veröffentlichen'" outlined :disabled="saving || loadingDetail"
                                @click="submit('published')" />
                            <Button v-if="form.status === 'published'" type="button" label="Umfrage schließen" outlined :disabled="saving" @click="submit('closed')" />
                        </div>
                        <Message v-for="(error, index) in saveErrors" :key="index" severity="error" :closable="false">{{ error }}</Message>
                        <Message v-if="saved" severity="success" :closable="false">{{ saved }}</Message>
                    </form>

                    <p v-if="loadingData" role="status">Umfragedaten werden geladen …</p>
                    <Message v-if="dataError" severity="error" :closable="false">{{ dataError }}</Message>
                    <section v-if="responses" class="surveys">
                        <p v-if="!responses.data.length">Es sind noch keine Antworten eingegangen.</p>
                        <article v-for="response in responses.data" :key="response.id">
                            <h3>{{ dateFormat.format(new Date(response.created_at)) }}</h3>
                            <p v-if="response.email">{{ response.email }}</p>
                            <p>Weiterleitung: {{ delivery[response.delivery_status] }}</p>
                            <dl>
                                <template v-for="(answer, key) in response.answers" :key="key">
                                    <dt>{{ form.questions.find(question => question.key === key)?.label ?? key }}</dt>
                                    <dd>{{ displayAnswer(answer) }}</dd>
                                </template>
                            </dl>
                        </article>
                        <div v-if="responses.last_page > 1" class="actions">
                            <Button label="Zurück" outlined :disabled="responsePage <= 1" @click="responsePage--" />
                            <span>Seite {{ responsePage }} / {{ responses.last_page }}</span>
                            <Button label="Weiter" outlined :disabled="responsePage >= responses.last_page" @click="responsePage++" />
                        </div>
                    </section>
                    <section v-if="results" class="surveys">
                        <p>{{ results.total_responses }} Antworten insgesamt</p>
                        <article v-for="question in results.questions" :key="question.key">
                            <h3>{{ question.label }}</h3>
                            <p>{{ question.answered }} beantwortet</p>
                            <ul v-if="question.options.length">
                                <li v-for="option in question.options" :key="option.value">{{ option.value }} ({{ option.count }})</li>
                            </ul>
                        </article>
                    </section>
                </section>
            </div>
        </TileEditorContainer>
    </main>
</template>

<style scoped>
.surveys { display: grid; gap: 1rem; }
.actions, .survey-list li { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; }
.surveys > label, .surveys > .admin-field { max-width: 42rem; }
fieldset, article { border: 1px solid var(--p-content-border-color); padding: 1rem; border-radius: .5rem; min-width: 0; }
.survey-list { list-style: none; padding: 0; margin: 0; }
dt { font-weight: 600; }
dd { margin: .25rem 0 .75rem; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
