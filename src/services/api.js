// Tiny fetch wrapper used by every domain-specific service module
// (tileInfoApi.js, ...). Centralizes:
//   - the base URL (driven by VITE_API_BASE_URL — see .env)
//   - JSON encoding/decoding
//   - structured errors so callers can handle HTTP failures uniformly
//
// Domain modules should not import fetch directly; they should call
// `request(path, options)` and stay endpoint-shape-agnostic.

import { getToken } from './authApi.js';

// Wird beim bauen des Images von VITE eingebacken
export const API_BASE_URL = import.meta.env.DEV
    ? (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/\/+$/, '')
    : '/api';

/**
 * Generic envelope returned by this backend. The shape is always
 * `{ hasError, body: <T> }`; only `body` varies between endpoints
 * (e.g. `{ generic: [...] }`, `{ ev_stations: [...] }`).
 *
 * @template T
 * @typedef {Object} ApiResponse
 * @property {boolean} hasError
 * @property {T}       body
 */

export class ApiError extends Error {
    constructor(message, { status, statusText, body } = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.statusText = statusText;
        this.body = body;
    }
}

/**
 * Make an API request.
 *
 * @param {string} path   Path relative to VITE_API_BASE_URL (leading slash optional).
 * @param {object} [opts]
 * @param {string} [opts.method='GET']
 * @param {*}      [opts.body]      Will be JSON-stringified if not a FormData/Blob/string.
 * @param {object} [opts.headers]
 * @param {AbortSignal} [opts.signal]
 * @param {'json'|'blob'} [opts.responseType='json']
 * @returns {Promise<any>}          Parsed JSON, or null for 204 No Content.
 * @throws  {ApiError}              On network failure or non-2xx response.
 */
export async function request(path, { method = 'GET', body, headers, signal, responseType = 'json' } = {}) {
    const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
    const isJsonBody = body !== undefined && !(body instanceof FormData) && !(body instanceof Blob) && typeof body !== 'string';
    
    const token = getToken();

    const finalHeaders = {
        Accept: 'application/json',
        // Attach the bearer token only when we have one, so the
        // unauthenticated login request isn't sent with `Bearer null`.
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(isJsonBody ? { 'Content-Type': 'application/json' } : {}),
        // Caller-supplied headers win, so a call can still override these.
        ...headers,
    };

    let response;
    try {
        response = await fetch(url, {
            method,
            headers: finalHeaders,
            body: isJsonBody ? JSON.stringify(body) : body,
            signal,
        });
    } catch (err) {
        // Network error, CORS failure, or aborted request.
        throw new ApiError(err.message || 'Network error', { status: 0 });
    }

    if (response.status === 204) return null;
    if (response.ok && responseType === 'blob') return response.blob();

    const text = await response.text();
    let parsed = text;
    try {
        parsed = text ? JSON.parse(text) : null;
    } catch {
        // Leave parsed as text if response isn't JSON.
    }

    if (!response.ok) {
        const message = (parsed && typeof parsed === 'object' && parsed.message)
            || `HTTP ${response.status} ${response.statusText}`.trim();
        throw new ApiError(message, {
            status: response.status,
            statusText: response.statusText,
            body: parsed,
        });
    }

    return parsed;
}
