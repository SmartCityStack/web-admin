import { ApiError, request } from './api.js';

export async function listCsvImportFormats() {
    const response = await request('/v1/csv-imports');
    if (!response?.body?.formats) {
        throw new ApiError('Die CSV-Import-API hat keine Formate geliefert.');
    }
    return response.body.formats;
}

export async function uploadCsvImport(format, file, { delimiter, dryRun }) {
    const body = new FormData();
    body.append('file', file);
    body.append('delimiter', delimiter);
    body.append('dry_run', dryRun ? '1' : '0');
    const response = await request(`/v1/csv-imports/${encodeURIComponent(format)}`, { method: 'POST', body });
    if (!response?.body?.import) {
        throw new ApiError('Die CSV-Import-API hat kein Ergebnis geliefert.');
    }
    return response.body.import;
}
