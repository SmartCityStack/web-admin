import { request } from './api.js';

const path = '/v1/ev-stations';
const detailPath = (id) => path + '/' + encodeURIComponent(id);

export async function listEvStations(filters, signal) {
    return (await request(path + '?' + new URLSearchParams(filters), { signal })).body.ev_stations;
}

export async function getEvStation(id, signal) {
    return (await request(detailPath(id), { signal })).body.ev_station;
}

export async function saveEvStation(id, body) {
    return (await request(id ? detailPath(id) : path, { method: id ? 'PATCH' : 'POST', body })).body.ev_station;
}

export function deleteEvStation(id) {
    return request(detailPath(id), { method: 'DELETE' });
}

export async function listEvStationSources() {
    return (await request(path + '/import/sources')).body.sources;
}

export async function importEvStations(source) {
    return (await request(path + '/import', { method: 'POST', body: { source } })).body.import;
}
