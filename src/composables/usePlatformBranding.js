import { computed, onMounted, ref, watch } from 'vue';
import { loadPublicPlatform, publicPlatform } from '@/services/platformApi.js';
import { mediaUrl } from '@/utils/mediaUrl.js';

export function usePlatformBranding() {
    const failed = ref(false);
    const logoPath = computed(() => publicPlatform.value?.logo?.url);
    watch(logoPath, () => { failed.value = false; });
    onMounted(loadPublicPlatform);

    const title = computed(() => publicPlatform.value?.title?.trim() || 'Admin-Panel');
    const logoSrc = computed(() => {
        const path = logoPath.value;
        if (failed.value || !/^\/api\/v1\/platform\/logo\/[1-9]\d*$/.test(path ?? '')) return null;
        return mediaUrl(path.slice('/api'.length));
    });

    return { title, logoSrc, hideUnavailableLogo: () => { failed.value = true; } };
}
