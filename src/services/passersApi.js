import { ApiError, request } from './api.js';

const base = '/v1/passers';
const locationPath = id => base + '/location/' + encodeURIComponent(id);

async function passerRequest(path, options) {
    const response = await request(path, options);
    if (response?.hasError) {
        throw new ApiError('Die Passanten-API meldet einen Fehler.', { status: 200, body: response });
    }
    return response.body.passer;
}

function rangeQuery(from, to, locationIds) {
    const query = new URLSearchParams({ from, to });
    for (const id of locationIds) query.append('location_ids[]', id);
    return query;
}

export async function listPasserImportSources() {
    return (await request(base + '/import/sources')).sources;
}

export async function importPasserData(body) {
    return (await request(base + '/import', { method: 'POST', body })).sources;
}

export function formatPasserImport(results) {
    const statuses = { ok: 'Abgeschlossen', busy: 'Import läuft bereits', unconfigured: 'Quelle nicht konfiguriert', failed: 'Fehlgeschlagen' };
    return Object.entries(results ?? {}).map(([source, result]) =>
        `${source}: ${statuses[result.status] ?? result.status}, ${result.locations} Messorte, ${result.measurements} Messwerte, ${result.errors} Fehler`
    ).join(' · ');
}

export async function listPasserLocations({ withDeleted = false } = {}) {
    const query = withDeleted ? '?with_deleted=1' : '';
    return (await passerRequest(base + '/locations' + query)).locations;
}

export async function getPasserLocation(id, signal) {
    return (await passerRequest(locationPath(id), { signal })).location;
}

export function deletePasserLocation(id) {
    return passerRequest(locationPath(id), { method: 'DELETE' });
}

export function restorePasserLocation(id) {
    return passerRequest(locationPath(id) + '/restore', { method: 'POST' });
}

export function deletePasserData({ from, to, locationIds = [] }) {
    return passerRequest(base + '/data?' + rangeQuery(from, to, locationIds), { method: 'DELETE' });
}

export function getPasserSum({ from, to, locationIds = [], signal }) {
    return passerRequest(base + '/sum?' + rangeQuery(from, to, locationIds), { signal });
}
