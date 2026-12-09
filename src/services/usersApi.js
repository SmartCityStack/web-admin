// Domain module for the user-management API. Components import these functions
// instead of constructing URLs themselves — keeps endpoint knowledge and the
// response-envelope unwrapping in one place (same pattern as genericsApi.js).

import { ApiError, request } from './api.js';

// Paths are relative to VITE_API_BASE_URL (see api.js / .env.example).
const USER_LIST_API_PATH = '/v1/user/list';
const USER_CREATE_API_PATH = '/v1/user';
const userPath = id => '/v1/user/' + encodeURIComponent(id);

/**
 * @typedef {Object} User
 * @property {number}      id
 * @property {string}      forename
 * @property {string}      name
 * @property {string}      email
 * @property {boolean}     is_admin
 * @property {string|null} email_verified_at
 * @property {string|null} created_at
 * @property {string|null} updated_at
 */

/**
 * Editable subset of a {@link User} that callers send when creating or
 * updating.
 *
 * @typedef {Object} UserInput
 * @property {string}  forename
 * @property {string}  name
 * @property {string}  email
 * @property {string}  password
 * @property {boolean} [is_admin] Only administrators can set this field.
 */

export async function getUser({ signal } = {}) {
    const response = await request('/v1/user', { signal });
    if (response?.hasError || !response?.body?.user) {
        throw new ApiError('Das eigene Profil konnte nicht geladen werden.', { body: response });
    }
    return response.body.user;
}

/**
 * Fetch the list of users.
 *
 * Unwraps the `{ hasError, body: { users: [...] } }` envelope and returns the
 * array directly. Throws an ApiError when the backend sets `hasError: true`,
 * so callers share the same try/catch path as HTTP failures.
 *
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<User[]>}
 */
export async function listUsers({ signal } = {}) {
    /** @type {import('./api.js').ApiResponse<{ users: User[] }>} */
    const response = await request(USER_LIST_API_PATH, { signal });

    if (response?.hasError) {
        throw new ApiError(`${USER_LIST_API_PATH} returned with an error`, { status: 200, body: response });
    }

    return response?.body?.users ?? [];
}

/**
 * Create a new user. Returns the persisted entity (callers typically re-fetch
 * the list afterwards rather than relying on this).
 *
 * @param {UserInput} payload
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<User|null>}
 */
export async function createUser(payload, { signal } = {}) {
    /** @type {import('./api.js').ApiResponse<{ user: User }>} */
    const response = await request(USER_CREATE_API_PATH, { method: 'POST', body: payload, signal });

    if (response?.hasError) {
        throw new ApiError(`${USER_CREATE_API_PATH} returned with an error`, { status: 200, body: response });
    }

    return response?.body?.user ?? null;
}

/**
 * Update an existing user. The id must be present in the payload.
 *
 * @param {Partial<UserInput> & { id: number }} payload
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<User|null>}
 */
export async function updateUser(payload, { signal } = {}) {
    /** @type {import('./api.js').ApiResponse<{ user: User }>} */
    const { id, ...body } = payload;
    const path = userPath(id);
    const response = await request(path, { method: 'PATCH', body, signal });

    if (response?.hasError) {
        throw new ApiError(`${path} returned with an error`, { status: 200, body: response });
    }

    return response?.body?.user ?? null;
}

/**
 * Delete a user by id.
 *
 * @param {number} id
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<void>}
 */
export async function deleteUser(id, { signal } = {}) {
    const path = userPath(id);
    const response = await request(path, { method: 'DELETE', signal });

    if (response?.hasError) {
        throw new ApiError(`${path} returned with an error`, { status: 200, body: response });
    }
}
