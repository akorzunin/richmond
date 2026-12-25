import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import type { InternalApiNeurocatsJob as Job } from '@/client/models';
import { neurocatsApi } from '@/config';
import { auth } from '@/lib/auth';
import { moods } from './moods';

export async function authorization() {
    const header = await auth.getAuthorizationHeader();
    if (!header) throw new Error('Требуется авторизация');
    return header.Authorization;
}

export function useHistory(ownerId?: number) {
    return useQuery({
        queryKey: ['mood-jobs', ownerId],
        enabled: ownerId != null,
        queryFn: async ({ signal }) =>
            neurocatsApi.moodHistory({ authorization: await authorization() }, { signal }),
        staleTime: 0,
        refetchInterval: ({ state }) => (state.data?.some(isActive) ? 3000 : 30000),
        retry: 1,
    });
}

export const isActive = (job: Job) => job.status === 'queued' || job.status === 'running';

function Result({ id }: { id: number }) {
    const image = useQuery({
        queryKey: ['mood-image', id],
        queryFn: async ({ signal }) =>
            neurocatsApi.moodImage({ authorization: await authorization(), id }, { signal }),
        gcTime: 0,
        retry: 1,
    });
    const download = useRef<HTMLAnchorElement>(null);
    const preview = useRef<HTMLImageElement>(null);
    useEffect(() => {
        if (!image.data || !download.current || !preview.current) return;
        const src = URL.createObjectURL(image.data);
        download.current.href = src;
        preview.current.src = src;
        return () => URL.revokeObjectURL(src);
    }, [image.data]);
    if (image.isError) return <button onClick={() => image.refetch()}>Загрузить ещё раз</button>;
    if (!image.data) return <p role="status">Загружаем фото…</p>;
    return (
        <a className="flex flex-col items-center gap-3" ref={download} download={`neurocat-${id}.jpg`}>
            <img ref={preview} className="max-h-[60vh] rounded-xl object-contain" alt="Готовая фотография" />
            <span className="flex items-center gap-2 text-cyan-800 dark:text-cyan-200">
                <Download size={16} /> Скачать фото
            </span>
        </a>
    );
}

const jobLabels: Record<string, string> = {
    done: 'Готово',
    failed: 'Ошибка',
    running: 'Создаём фото',
    queued: 'В очереди',
};

export function History({ jobs }: { jobs: Job[] }) {
    const [selection, setSelection] = useState<number>();
    const selected = jobs.find((job) => job.id === selection) ?? jobs[0];
    return (
        <section className="mt-6 rounded-3xl border border-default-200 bg-white/70 dark:border-default-100 dark:bg-default-50 group-[.dark]/rain:border-white/15 group-[.dark]/rain:bg-slate-950/90 p-5 sm:p-7">
            <h2 className="mb-4 text-xl font-semibold">Мои генерации</h2>
            <div className="grid gap-5 sm:grid-cols-2">
                <div className="max-h-96 space-y-2 overflow-y-auto">
                    {jobs.map((job) => (
                        <button
                            key={job.id}
                            type="button"
                            aria-pressed={selected.id === job.id}
                            onClick={() => setSelection(job.id)}
                            className="block w-full cursor-pointer rounded-xl border border-transparent bg-default-100 p-3 text-left hover:bg-default-200 aria-pressed:border-cyan-700 dark:aria-pressed:border-cyan-300"
                        >
                            <span className="block break-words font-medium">
                                {job.catName} · {moods.find((mood) => mood.id === job.mood)?.label}
                            </span>
                            <span className="text-sm text-default-700">
                                {new Date(job.createdAt).toLocaleString('ru-RU', {
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                })}{' '}
                                · {jobLabels[job.status]}
                            </span>
                        </button>
                    ))}
                </div>
                <div
                    className="grid place-items-center rounded-xl bg-default-100 p-3 text-center"
                    role="status"
                >
                    {selected.status === 'done' ? (
                        <Result key={selected.id} id={selected.id} />
                    ) : selected.status === 'failed' ? (
                        'Не удалось изменить фото. Попробуйте ещё раз или выберите другой снимок.'
                    ) : (
                        'Страницу можно закрыть. Готовое фото появится здесь.'
                    )}
                </div>
            </div>
            <p className="mt-4 text-xs text-default-600">
                Хранятся активные и последние завершённые генерации — до 12 всего. При удалении исходного фото
                удалится и результат.
            </p>
        </section>
    );
}
