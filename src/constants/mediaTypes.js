// Single source of truth for what the Medienbibliothek accepts and how a
// stored/just-picked file is presented (icon + badge label). Every media
// surface — the library editor, the media picker, the attachment chips in the
// generics editor — classifies through here so they stay consistent.
//
// Each definition:
//   - kind:    stable machine identifier
//   - label:   German badge text shown on tiles/cards
//   - icon:    PrimeIcons class used when there is no visual thumbnail
//   - isImage: true → render the actual asset (<img>/<Image>);
//              false → render the `icon` as a document placeholder
//   - ext:     lower-case file extensions (no dot)
//   - mime:    exact MIME types

export const MEDIA_DEFS = Object.freeze([
    {
        kind: 'image', label: 'Bild', icon: 'pi pi-image', isImage: true,
        ext: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'],
        mime: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/avif'],
    },
    {
        kind: 'svg', label: 'SVG', icon: 'pi pi-image', isImage: true,
        ext: ['svg'],
        mime: ['image/svg+xml'],
    },
    {
        kind: 'pdf', label: 'PDF', icon: 'pi pi-file-pdf', isImage: false,
        ext: ['pdf'],
        mime: ['application/pdf'],
    },
    {
        kind: 'word', label: 'Word', icon: 'pi pi-file-word', isImage: false,
        ext: ['doc', 'docx'],
        mime: [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
    },
    {
        kind: 'spreadsheet', label: 'Tabelle', icon: 'pi pi-file-excel', isImage: false,
        ext: ['xls', 'xlsx', 'csv'],
        mime: [
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/csv',
        ],
    },
    {
        kind: 'presentation', label: 'Präsentation', icon: 'pi pi-file', isImage: false,
        ext: ['ppt', 'pptx'],
        mime: [
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ],
    },
    {
        // LibreOffice / OnlyOffice native (OpenDocument) formats.
        kind: 'opendocument', label: 'Dokument', icon: 'pi pi-file-edit', isImage: false,
        ext: ['odt', 'ods', 'odp', 'odg', 'fodt', 'fods', 'fodp'],
        mime: [
            'application/vnd.oasis.opendocument.text',
            'application/vnd.oasis.opendocument.spreadsheet',
            'application/vnd.oasis.opendocument.presentation',
            'application/vnd.oasis.opendocument.graphics',
        ],
    },
    {
        kind: 'text', label: 'Text', icon: 'pi pi-file-edit', isImage: false,
        ext: ['txt', 'rtf', 'md'],
        mime: ['text/plain', 'application/rtf', 'text/rtf', 'text/markdown'],
    },
]);

export const MEDIA_FALLBACK = Object.freeze({
    kind: 'file', label: 'Datei', icon: 'pi pi-file', isImage: false,
});

// Comma-separated value for a FileUpload/`<input>` `accept` attribute —
// every extension (dotted) plus every MIME of every definition.
export const MEDIA_ACCEPT = MEDIA_DEFS.flatMap(
    (d) => [...d.ext.map((e) => `.${e}`), ...d.mime]
).join(',');

const extOf = (name) => {
    const m = /\.([a-z0-9]+)$/i.exec(name ?? '');
    return m ? m[1].toLowerCase() : '';
};

/**
 * Classify a stored library item or a freshly selected File into one of the
 * {@link MEDIA_DEFS} (or {@link MEDIA_FALLBACK}). MIME is preferred; the file
 * extension is the fallback when the MIME is missing/generic.
 *
 * @param {{ mime?: string|null, name?: string|null }} item
 * @returns {{ kind: string, label: string, icon: string, isImage: boolean }}
 */
export function classifyMedia(item) {
    const mime = (item?.mime ?? '').toLowerCase();
    const ext = extOf(item?.name);

    for (const def of MEDIA_DEFS) {
        if (mime && def.mime.includes(mime)) return def;
        if (ext && def.ext.includes(ext)) return def;
    }
    // Generic image/* MIME we don't list explicitly still renders as an image.
    if (mime.startsWith('image/')) return MEDIA_DEFS[0];

    return MEDIA_FALLBACK;
}

/** Convenience: is this item visually previewable as an image? */
export const isImageMedia = (item) => classifyMedia(item).isImage;
