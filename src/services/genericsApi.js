import { ApiError, request } from './api.js';

async function readBody(path, options) {
    const response = await request(path, options);
    if (response?.hasError) {
        throw new ApiError('Die Inhalts-API hat einen Fehler gemeldet.', { status: 200, body: response });
    }
    return response?.body;
}

export async function listGenerics({ type, category, signal } = {}) {
    const query = new URLSearchParams({ per_page: '100' });
    if (type) query.set('type', type);
    if (category) query.set('category', category);
    const entries = [];
    let page = 1;
    let result;
    do {
        query.set('page', String(page++));
        result = (await readBody(`/v1/content?${query}`, { signal })).content;
        entries.push(...result.data);
    } while (result.current_page < result.last_page);
    return entries;
}

let categoriesRequest;

export function listCategories() {
    categoriesRequest ??= readBody('/v1/categories')
        .then(({ categories }) => categories)
        .catch((error) => {
            categoriesRequest = undefined;
            throw error;
        });
    return categoriesRequest;
}

export async function listGenericTypes(options) {
    return (await readBody('/v1/content-types', options)).content_types;
}

export async function createGeneric(body) {
    return (await readBody('/v1/content', { method: 'POST', body })).entry;
}

export async function updateGeneric({ id, type, ...body }) {
    return (await readBody(`/v1/content/${id}`, { method: 'PATCH', body })).entry;
}

export async function deleteGeneric(id) {
    await readBody(`/v1/content/${id}`, { method: 'DELETE' });
}

const typePath = (slug) => `/v1/content-types/${encodeURIComponent(slug)}`;

export async function createGenericType(body) {
    return (await readBody('/v1/content-types', { method: 'POST', body })).content_type;
}

export async function updateGenericType(slug, body) {
    return (await readBody(typePath(slug), { method: 'PATCH', body })).content_type;
}

export async function publishGenericTypeSchema(slug, schema) {
    return (await readBody(`${typePath(slug)}/versions`, { method: 'POST', body: { schema } })).content_type;
}

export async function deleteGenericType(slug) {
    await readBody(typePath(slug), { method: 'DELETE' });
}
