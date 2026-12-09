import { request } from './api.js';

const base = '/v1/parking';

export async function listParking() {
    const limit = 100;
    const facilities = [];
    let batch;
    do {
        batch = await request(base + '?' + new URLSearchParams({ limit, offset: facilities.length }), {
            headers: { Accept: 'application/ld+json, application/json' },
        });
        facilities.push(...batch);
    } while (batch.length === limit);
    return facilities;
}

export async function saveParking(uuid, body) {
    const path = uuid ? base + '/' + encodeURIComponent(uuid) : base;
    return (await request(path, { method: uuid ? 'PATCH' : 'POST', body })).body.parking_facility;
}

export async function listParkingImportSources() {
    return (await request(base + '/import/sources')).body.facility_api_types;
}

export async function importParking(source) {
    return (await request(base + '/import', { method: 'POST', body: { source } })).body.sources;
}
