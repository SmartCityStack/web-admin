// Domain module for tile-related API calls. Components import these
// functions instead of constructing URLs themselves — keeps endpoint
// knowledge in one place.

import { request } from './api.js';

/**
 * @typedef {Object} TilePayload
 * @property {string}      header
 * @property {string}      title
 * @property {string}      content
 * @property {string|null} category
 * @property {File|Blob|null} icon  Raw file — sent as a binary part.
 */

/**
 * Persist a tile. Sent as multipart/form-data so the icon travels as a
 * binary blob (the browser sets the Content-Type + boundary automatically).
 *
 * @param {TilePayload} payload
 * @returns {Promise<any>}
 */
export function saveInfo({ header, title, content, category, icon } = {}) {
    const form = new FormData();
    form.append('header', header ?? '');
    form.append('title', title ?? '');
    form.append('content', content ?? '');
    if (category != null && category !== '') form.append('category', category);
    if (icon) form.append('icon', icon, icon.name ?? 'icon');

    return request('/info', { method: 'POST', body: form });
}

/**
 * Fetch a previously saved tile by its `header` key.
 * Used by editors to repopulate their form on Reset.
 *
 * @param {{ header: string }} args
 * @returns {Promise<TilePayload | null>}
 */
export function loadInfo({ header } = {}) {
    const query = new URLSearchParams({ header: header ?? '' }).toString();
    return request(`/info?${query}`);
}
