import { ApiError, request } from './api.js';

async function warningRequest(path, options) {
    const response = await request(path, options);
    if (response?.hasError || !response?.body) {
        throw new ApiError('Unerwartete Antwort der Warnungs-API.', { body: response });
    }
    return response.body;
}

export async function listPublicWarnings() {
    return warningRequest('/v1/warning');
}

export async function listNinaRegions() {
    return (await warningRequest('/v1/warning/nina/regions')).regions;
}

export async function replaceNinaRegions(regions) {
    return (await warningRequest('/v1/warning/nina/regions', { method: 'PUT', body: { regions } })).regions;
}

export async function listManualWarnings(page) {
    return (await warningRequest(`/v1/warning/manage?page=${page}`)).warnings;
}

export async function saveManualWarning(id, body) {
    const path = id == null ? '/v1/warning' : `/v1/warning/${id}`;
    return (await warningRequest(path, { method: id == null ? 'POST' : 'PUT', body })).warning;
}

export async function deleteManualWarning(id) {
    await warningRequest(`/v1/warning/${id}`, { method: 'DELETE' });
}

export async function listWarningSources() {
    return (await warningRequest('/v1/warning/sources')).sources;
}
