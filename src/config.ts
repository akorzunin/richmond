import { CatApi, Configuration, FileApi, NeurocatsApi, PostApi, UserApi } from './client';
import type { InternalApiCatCatResponse, InternalApiPostPostResponse } from './client/models';
import { InternalApiCatCatResponseFromJSON, InternalApiPostPostResponseFromJSON } from './client/models';

import { CLOUD_API, CLOUD_STORAGE } from './preview/endpoints';

export const API_URL = import.meta.env.VITE_API_URL || CLOUD_API;
const BASE_S3_URL = import.meta.env.VITE_BASE_S3_URL || CLOUD_STORAGE;

const apiConfig = new Configuration({ basePath: API_URL });

export const catApi = new CatApi(apiConfig);
const fileApi = new FileApi(apiConfig);
export const neurocatsApi = new NeurocatsApi(apiConfig);
export const postApi = new PostApi(apiConfig);
export const userApi = new UserApi(apiConfig);

export const getCatOfWeek = async (): Promise<InternalApiCatCatResponse | null> => {
    const response = await fetch(`${API_URL}/api/v1/cat/of-week`, { cache: 'no-store' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Failed to load cat of the week: ${response.status}`);
    return InternalApiCatCatResponseFromJSON(await response.json());
};

export const setCatOfWeek = async (id: number, authorization: string): Promise<InternalApiCatCatResponse> => {
    const response = await fetch(`${API_URL}/api/v1/cat/${id}/of-week`, {
        method: 'PUT',
        headers: { Authorization: authorization },
    });
    if (!response.ok) throw new Error(`Failed to set cat of the week: ${response.status}`);
    return InternalApiCatCatResponseFromJSON(await response.json());
};

type ImageMetadata = {
    url?: string;
    originalUrl?: string;
    previewUrl?: string;
    thumbnailUrl?: string;
    type?: string;
    key?: string;
};

export type ImageQuality = 'original' | 'preview' | 'thumbnail';

export function isGifImage(image: ImageMetadata | null | undefined) {
    if (!image) return false;
    return (
        image.type?.split(';')[0].trim().toLowerCase() === 'image/gif' ||
        [image.originalUrl, image.key, image.url].some((url) => /\.gif(?:[?#]|$)/i.test(url ?? ''))
    );
}

export function getImagePath(image: ImageMetadata | null | undefined, quality: ImageQuality = 'preview') {
    if (!image) return '';

    if (isGifImage(image) && (image.originalUrl || image.url)) {
        return getS3Path(image.originalUrl || image.url || '');
    }

    const url =
        quality === 'original'
            ? (image.originalUrl ?? image.previewUrl ?? image.url)
            : quality === 'thumbnail'
              ? (image.thumbnailUrl ?? image.previewUrl ?? image.url)
              : (image.previewUrl ?? image.url);

    return getS3Path(url ?? '');
}

// Legacy photos only have a storage URL. Download via the API to avoid requiring S3 CORS.
export function getOriginalPhoto(source: string, key?: string) {
    if (!key) {
        const url = new URL(source, BASE_S3_URL);
        if (url.origin !== new URL(BASE_S3_URL).origin || !url.pathname.startsWith('/main/')) {
            throw new Error('Invalid storage URL');
        }
        key = decodeURIComponent(url.pathname.slice('/main/'.length));
    }
    return fileApi.apiV1FileKeyGet({ key, quality: 'original' });
}

const updateCatPhotos = async (
    id: number,
    authorization: string,
    endpoint: 'images' | 'title-photo',
    files: Blob[],
) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('file', file));

    const response = await fetch(`${API_URL}/api/v1/cat/${id}/${endpoint}`, {
        method: 'PUT',
        headers: { Authorization: authorization },
        body: formData,
    });
    if (!response.ok) throw new Error(`Photo update failed: ${response.status}`);
};

export const updateCatImages = (id: number, authorization: string, files: Blob[]) =>
    updateCatPhotos(id, authorization, 'images', files);
export const updateCatTitlePhoto = (id: number, authorization: string, file: Blob) =>
    updateCatPhotos(id, authorization, 'title-photo', [file]);

export const updatePostImages = async (
    id: number,
    authorization: string,
    files: File[],
): Promise<InternalApiPostPostResponse> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('file', file, file.name));

    const response = await fetch(`${API_URL}/api/v1/post/${id}/images`, {
        method: 'PUT',
        headers: { Authorization: authorization },
        body: formData,
    });
    if (!response.ok) throw new Error(`Post photo update failed: ${response.status}`);

    return InternalApiPostPostResponseFromJSON(await response.json());
};

export function getS3Path(filename: string) {
    return filename.replace('http://rustfs:9000', BASE_S3_URL);
}
