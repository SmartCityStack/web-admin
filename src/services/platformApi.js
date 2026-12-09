import { readonly, shallowRef } from 'vue';
import { ApiError, request } from './api.js';

const platform = shallowRef(null);
let profileRevision = 0;
export const publicPlatform = readonly(platform);

export async function loadPublicPlatform() {
    const revision = ++profileRevision;
    try {
        const profile = await readResult('/v1/platform', 'platform');
        if (revision === profileRevision) platform.value = profile;
    } catch {
        if (revision === profileRevision) platform.value = null;
    }
}

async function readResult(path, key, options) {
    const response = await request(path, options);
    if (!response?.body?.[key]) {
        throw new ApiError('Die Plattform-API hat ein ungültiges Ergebnis geliefert.', { body: response });
    }
    return response.body[key];
}

export function getPlatformSettings() {
    return readResult('/v1/platform/settings', 'platform');
}

export async function savePlatformSettings(body) {
    const profile = await readResult('/v1/platform/settings', 'platform', { method: 'PATCH', body });
    profileRevision++;
    platform.value = profile;
    return profile;
}

export function sendSmtpTest() {
    return readResult('/v1/mail/smtp/test', 'smtp', { method: 'POST' });
}
