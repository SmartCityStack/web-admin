import { request } from './api.js';

const base = '/v1/surveys';
const surveyPath = (slug) => base + '/' + encodeURIComponent(slug);
const pageQuery = (page) => '?' + new URLSearchParams({ page });

export async function listSurveys(page, signal) {
    return (await request(base + pageQuery(page), { signal })).body.surveys;
}

export async function getSurvey(slug, signal) {
    return (await request(surveyPath(slug) + '/manage', { signal })).body.survey;
}

export async function saveSurvey(slug, body) {
    return (await request(slug ? surveyPath(slug) : base, {
        method: slug ? 'PATCH' : 'POST',
        body,
    })).body.survey;
}

export async function listSurveyResponses(slug, page, signal) {
    return (await request(surveyPath(slug) + '/responses' + pageQuery(page), { signal })).body.responses;
}

export async function getSurveyResults(slug, signal) {
    return (await request(surveyPath(slug) + '/results', { signal })).body.results;
}
