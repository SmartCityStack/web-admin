import { ApiError, request } from './api.js';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

async function fileRequest(path, options) {
    try {
        const response = await request(path, options);
        if (!response?.body || response.hasError) {
            throw new ApiError('Unerwartete Antwort der Datei-API.', { body: response });
        }
        return response.body;
    } catch (error) {
        const validation = error.body?.errors?.validation_error;
        const detail = validation?.file?.[0] ?? validation?.is_public?.[0] ?? validation?.id?.[0];
        if (detail) {
            throw new ApiError(detail, { status: error.status, body: error.body });
        }
        throw error;
    }
}

const collection = '/v1/files';
const filePath = id => collection + '/' + encodeURIComponent(id);
export const fileDownloadPath = id => filePath(id) + '/download';

export async function listFiles(cursor = null, { signal } = {}) {
    const query = cursor ? '?' + new URLSearchParams({ cursor }) : '';
    const { files, next_cursor: nextCursor } = await fileRequest(collection + query, { signal });
    if (!Array.isArray(files)) throw new ApiError('Unerwartete Antwort der Datei-API.');
    return { files, nextCursor };
}

export async function uploadFile(file, isPublic, { signal } = {}) {
    const form = new FormData();
    form.append('file', file);
    form.append('is_public', isPublic ? '1' : '0');
    const { file: uploaded } = await fileRequest(collection, { method: 'POST', body: form, signal });
    return uploaded;
}

export async function updateFileVisibility(id, isPublic) {
    const { file } = await fileRequest(filePath(id), {
        method: 'PATCH',
        body: { is_public: isPublic },
    });
    return file;
}

export async function deleteFile(id, { signal } = {}) {
    await fileRequest(filePath(id), { method: 'DELETE', signal });
}

export function downloadFile(id, { signal } = {}) {
    return request(fileDownloadPath(id), { responseType: 'blob', signal });
}
