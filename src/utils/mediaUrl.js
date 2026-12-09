import { API_BASE_URL } from '@/services/api.js';

// Resolves a backend-relative asset path (e.g. "/uploads/x.png") into an
// absolute URL the browser can load. Already-absolute URLs (http(s)/data/blob)
// are passed through untouched. Same logic MediaLibraryEditor used inline —
// extracted here so the media picker and the editor dialog can share it.

/**
 * @param {string|null|undefined} url
 * @returns {string}
 */
export function mediaUrl(url) {
    if (!url) return '';
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}
