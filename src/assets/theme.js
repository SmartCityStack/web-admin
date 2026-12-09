import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

export default definePreset(Aura, {
    semantic: {
        formField: {
            paddingX: '0.625rem',
            paddingY: '0.375rem',
        },
        primary: {
            50: '#eff8ff',
            100: '#e0effa',
            200: '#b9dff5',
            300: '#83c8eb',
            400: '#49a9d6',
            500: '#0070aa',
            600: '#005d91',
            700: '#004d79',
            800: '#003e62',
            900: '#00324f',
            950: '#002136',
        },
        colorScheme: {
            light: {
                text: {
                    mutedColor: '{surface.600}',
                    hoverMutedColor: '{surface.700}',
                },
            },
        },
    },
    components: {
        button: {
            root: { iconOnlyWidth: '2rem' },
        },
        datatable: {
            header: { padding: '0.5rem 0.75rem' },
            headerCell: { padding: '0.5rem 0.75rem' },
            bodyCell: { padding: '0.25rem 0.75rem' },
            footerCell: { padding: '0.5rem 0.75rem' },
            footer: { padding: '0.5rem 0.75rem' },
        },
        paginator: {
            root: { padding: '0.25rem 0.75rem' },
            navButton: { width: '2rem', height: '2rem' },
        },
        panel: {
            header: { padding: '0.75rem' },
            content: { padding: '0 0.75rem 0.75rem' },
            footer: { padding: '0 0.75rem 0.75rem' },
        },
    },
})
