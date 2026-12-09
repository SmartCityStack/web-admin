import { ApiError, request } from './api.js';

async function statisticsRequest(path, key, options, list = false) {
    try {
        const response = await request(path, options);
        const result = response?.body?.[key];
        if (response?.hasError || result == null || (list && !Array.isArray(result))) {
            throw new ApiError('Unerwartete Antwort der Statistik-API.', { body: response });
        }
        return result;
    } catch (error) {
        const errors = error.body?.errors;
        const detail = errors?.statistics ?? Object.values(errors?.validation_error ?? {}).flat().join(' ');
        if (detail) throw new ApiError(detail, { status: error.status, body: error.body });
        throw error;
    }
}

const collection = resource => `/v1/statistics/${resource}s`;

export function listStatistics(resource, { filters, signal } = {}) {
    const query = filters ? '?' + new URLSearchParams(filters) : '';
    return statisticsRequest(collection(resource) + query, resource + 's', { signal }, true);
}

export function saveStatistics(resource, body) {
    const { id, ...fields } = body;
    const path = id == null ? collection(resource) : collection(resource) + '/' + encodeURIComponent(id);
    return statisticsRequest(path, resource, { method: id == null ? 'POST' : 'PATCH', body: fields });
}

export function deleteStatistics(resource, id) {
    return statisticsRequest(collection(resource) + '/' + encodeURIComponent(id), resource, { method: 'DELETE' });
}
