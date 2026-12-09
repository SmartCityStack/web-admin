import { deleteFile, fileDownloadPath, listFiles, uploadFile } from './filesApi.js';

function toMedia(file) {
    return { ...file, mime: file.mime_type, url: fileDownloadPath(file.id) };
}

export async function listMedia({ signal } = {}) {
    const media = [];
    let cursor = null;
    do {
        const { files, nextCursor } = await listFiles(cursor, { signal });
        media.push(...files.filter(file => file.is_public).map(toMedia));
        cursor = nextCursor;
    } while (cursor);
    return media;
}

export async function uploadMedia(files, { signal } = {}) {
    const uploaded = [];
    for (const file of files) {
        uploaded.push(toMedia(await uploadFile(file, true, { signal })));
    }
    return uploaded;
}

export const deleteMedia = deleteFile;
