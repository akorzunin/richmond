import type { InternalApiCatCatResponse, InternalApiNeurocatsMoodRequest } from '@/client/models';

export const moods = [
    { id: 'happy', label: 'Сметанка' },
    { id: 'angry', label: 'Не покормили' },
    { id: 'scared', label: 'Ветеринар' },
    { id: 'tired', label: 'Понедельник' },
    { id: 'judging', label: 'Что ты наделал' },
    { id: 'zoomies', label: 'Три часа ночи' },
    { id: 'guilty', label: 'Виноват' },
] satisfies { id: InternalApiNeurocatsMoodRequest['mood']; label: string }[];

export function catPhotos(cats: InternalApiCatCatResponse[]) {
    return cats.flatMap((cat) =>
        [cat.titlePhoto, ...(cat.galleryPhotos ?? [])].flatMap((photo, index) =>
            photo?.key ? [{ cat: cat.name, key: photo.key, number: index + 1 }] : [],
        ),
    );
}
