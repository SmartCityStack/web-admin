import { request } from './api.js';

export async function listContactMessages(page, signal) {
    return (await request(`/v1/contact/messages?${new URLSearchParams({ page })}`, { signal })).body.messages;
}

export async function getContactMessage(id, signal) {
    return (await request(`/v1/contact/messages/${encodeURIComponent(id)}`, { signal })).body.message;
}
