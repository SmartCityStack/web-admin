import { request } from './api.js';

export async function listLatestTelemetry(category, signal) {
    const query = category ? `?${new URLSearchParams({ category })}` : '';
    return (await request(`/v1/telemetry${query}`, { signal })).body.latest;
}

export async function listTelemetryObservations(series, filters, signal) {
    const path = [series.source, series.station, series.metric].map(encodeURIComponent).join('/');
    const query = new URLSearchParams(filters);
    return (await request(`/v1/telemetry/${path}/observations?${query}`, { signal })).body.observations;
}
