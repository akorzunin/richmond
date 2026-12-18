import { CLOUD_STORAGE } from './endpoints.ts';

export const getCatImageMetadataUrl = (
    apiUrl: string,
    key: string | undefined,
    fallbackUrl: string,
): string => {
    // Some crawlers probe with HEAD. Storage supports it; the API only registers GET.
    if (fallbackUrl.startsWith(`${CLOUD_STORAGE}/main/`)) return fallbackUrl;
    if (key) {
        const encodedKey = key.split('/').map(encodeURIComponent).join('/');
        return `${apiUrl}/api/v1/file/${encodedKey}?quality=preview`;
    }
    return fallbackUrl;
};

export const getCatMetadata = (name: string | undefined, imageUrl: string) => {
    const title = name?.trim() || 'Пушистик дня';
    const description = name?.trim()
        ? `Посмотри на пушистика по имени ${name.trim()} 😺🐾`
        : 'Приложение о любимых котиках';
    const images = imageUrl ? [{ url: imageUrl, alt: title }] : [];

    return {
        title,
        description,
        openGraph: { title, description, type: 'website', images },
        twitter: { card: imageUrl ? 'summary_large_image' : 'summary', title, description, images },
    };
};
