import { ApiError, request } from './api.js';

const TOKEN_STORAGE_KEY = 'smartcity-admin.auth.token';
const EXPIRY_STORAGE_KEY = 'smartcity-admin.auth.expires-at';
const USER_STORAGE_KEY = 'smartcity-admin.auth.user';

let token = localStorage.getItem(TOKEN_STORAGE_KEY) || null;
let currentUser = readStoredUser();
let expiresAt = Number(localStorage.getItem(EXPIRY_STORAGE_KEY));

function readStoredUser() {
    try {
        const raw = localStorage.getItem(USER_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/** @returns {string|null} */
export function getToken() {
    if (token && (!expiresAt || Date.now() >= expiresAt)) clearSession();
    return token;
}

/** @returns {boolean} */
export function isAuthenticated() {
    return Boolean(getToken());
}

/** @returns {{ username: string }|null} */
export function getCurrentUser() {
    return currentUser;
}

/**
 * Authenticate with username + password.
 *
 * @param {{ username: string, password: string }} credentials
 * @returns {Promise<{ username: string }>}  The signed-in user.
 * @throws  {ApiError}                       On invalid credentials.
 */
export async function login({ username, password }) {
    try {
        const res = await request('/v1/auth/login', {
            method: 'POST',
            body: { email: username.trim(), password },
        });
        const auth = res?.body?.auth;
        if (typeof auth?.auth_token !== 'string' || !auth.auth_token || !auth.user
            || !Number.isFinite(auth.expires_in) || auth.expires_in <= 0) {
            throw new ApiError('Die Authentifizierungs-API hat eine ungültige Sitzung geliefert.');
        }
        token = auth.auth_token;
        currentUser = auth.user;
        expiresAt = Date.now() + auth.expires_in * 1000;
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
            throw new ApiError('Benutzername oder Passwort ist falsch.', { status: 401 });
        }
        if (err instanceof ApiError && err.status === 429) {
            throw new ApiError('Zu viele Anmeldeversuche. Bitte später erneut versuchen.', { status: 429 });
        }
        throw err;
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(EXPIRY_STORAGE_KEY, String(expiresAt));
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));

    return currentUser;
}

export async function logout() {
    if (getToken()) {
        try {
            await request('/v1/auth/logout', { method: 'POST' });
        } catch (error) {
            if (error.status !== 401) throw error;
        }
    }
    clearSession();
}

function clearSession() {
    expiresAt = 0;
    localStorage.removeItem(EXPIRY_STORAGE_KEY);
    token = null;
    currentUser = null;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
}
