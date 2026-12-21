import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Check, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { ResponseError, type InternalApiNeurocatsMoodRequest } from '@/client';
import { Button, buttonVariants } from '@/components/ui/button';
import DataRain from '@/components/ui/data-rain';
import { API_URL, neurocatsApi } from '@/config';
import { catsQuery } from '@/hooks/useCatData';
import { useUser } from '@/hooks/useUser';
import { authorization, History, isActive, useHistory } from './history';
import { catPhotos, moods } from './moods';

const preview = (mood: string) => `/neurocats/${mood}.webp`;
const photoUrl = (key: string, quality: 'preview' | 'thumbnail') =>
    `${API_URL}/api/v1/file/${encodeURIComponent(key)}?quality=${quality}`;
const workerLabels: Record<string, string> = {
    ready: 'Генератор онлайн',
    busy: 'Генератор онлайн · создаёт фото',
    gpu_unavailable: 'Генератор онлайн · видеокарта недоступна',
    offline: 'Генератор офлайн',
};

export default function NeurocatsPage() {
    const user = useUser();
    const ownerId = user.data?.id;
    const cats = useQuery({ ...catsQuery(ownerId), enabled: ownerId != null });
    const history = useHistory(ownerId);
    const worker = useQuery({
        queryKey: ['mood-worker'],
        queryFn: ({ signal }) => neurocatsApi.moodWorkerStatus({ signal }),
        refetchInterval: 8000,
        staleTime: 0,
        retry: 1,
    });
    const { status, queuedCount } = (worker.isError ? undefined : worker.data) ?? {};
    const activeLimit = worker.data?.activeLimit;
    const activeCount = history.data?.filter(isActive).length ?? 0;
    const queueFull = activeLimit != null && activeCount >= activeLimit;
    const canStartNow = status === 'ready' && queuedCount === 0;
    const [mood, setMood] = useState(moods[0]);
    const [photoKey, setPhotoKey] = useState('');
    const photos = ownerId == null ? [] : catPhotos(cats.data?.cats ?? []);
    const source = photos.find((item) => item.key === photoKey) ?? photos[0];
    const enqueue = useMutation({
        mutationFn: async (request: InternalApiNeurocatsMoodRequest) =>
            neurocatsApi.enqueueMood({ authorization: await authorization(), request }),
        onSuccess: () => {
            toast.success('Фото в очереди. Результат появится в «Моих генерациях».');
            void worker.refetch();
        },
        onError: (error) => {
            if (error instanceof ResponseError && error.response.status === 409) {
                toast.error('Лимит активных генераций достигнут. Дождитесь завершения одной из них.');
            } else {
                toast.error('Не удалось поставить фото в очередь. Обновите страницу и попробуйте снова.');
            }
        },
        onSettled: async () => {
            await history.refetch();
        },
    });

    return (
        <div className="neurocats-page relative isolate min-h-[calc(100svh-4rem)] w-full overflow-hidden bg-[#030610] text-white">
            <DataRain className="opacity-50" />
            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Нейрокоты</h1>
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/90 px-4 py-2 text-sm"
                    >
                        <span
                            className={`size-2 shrink-0 rounded-full ${status === 'ready' ? 'bg-emerald-400' : status === 'busy' || status === 'gpu_unavailable' ? 'bg-amber-300' : 'bg-slate-400'}`}
                        />
                        {worker.isPending
                            ? 'Проверяем генератор…'
                            : (workerLabels[status ?? ''] ?? 'Статус неизвестен')}
                        {queuedCount != null && (
                            <span className="whitespace-nowrap">· В очереди: {queuedCount}</span>
                        )}
                    </div>
                </div>
                <div className="grid gap-6 rounded-3xl border border-white/15 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md sm:p-7 md:grid-cols-[2fr_3fr] md:gap-8">
                    <section className="min-w-0">
                        <h2 className="mb-4 text-xl font-semibold">
                            {source ? 'Выберите фото' : 'Пример генерации'}
                        </h2>
                        <figure className="relative overflow-hidden rounded-2xl bg-black/40">
                            <img
                                className="h-60 w-full object-contain md:aspect-square md:h-auto"
                                src={source ? photoUrl(source.key, 'preview') : preview(mood.id)}
                                alt={source?.cat ?? `Ричмонд · ${mood.label}`}
                            />
                            <figcaption className="absolute bottom-3 left-3 max-w-[90%] truncate rounded-lg bg-black/75 px-3 py-1 text-sm">
                                {source?.cat ?? `Ричмонд · ${mood.label}`}
                            </figcaption>
                        </figure>
                        {photos.length > 1 && (
                            <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
                                {photos.map((item) => (
                                    <button
                                        type="button"
                                        key={item.key}
                                        aria-pressed={source.key === item.key}
                                        onClick={() => setPhotoKey(item.key)}
                                        className="size-16 shrink-0 cursor-pointer rounded-xl border-2 border-transparent p-0.5 hover:border-white/50 aria-pressed:border-cyan-300"
                                    >
                                        <img
                                            className="size-full rounded-lg object-cover"
                                            src={photoUrl(item.key, 'thumbnail')}
                                            loading="lazy"
                                            alt={`${item.cat}, фото ${item.number}`}
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                    <section>
                        <h2 className="mb-4 text-xl font-semibold">Выберите настроение</h2>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
                            {moods.map((item) => (
                                <button
                                    type="button"
                                    key={item.id}
                                    onClick={() => setMood(item)}
                                    aria-pressed={mood.id === item.id}
                                    className="relative flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 border-transparent bg-white/5 transition-colors hover:bg-white/15 aria-pressed:border-cyan-300 aria-pressed:bg-cyan-400/15"
                                >
                                    <img
                                        src={preview(item.id)}
                                        alt=""
                                        className="aspect-square w-full object-cover object-top"
                                    />
                                    {mood.id === item.id && (
                                        <Check
                                            aria-hidden
                                            className="absolute top-1 right-1 size-5 rounded-full bg-cyan-300 p-0.5 text-slate-950"
                                        />
                                    )}
                                    <span className="m-auto px-1 py-2 text-xs font-medium sm:text-sm">
                                        {item.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <div className="mt-6 space-y-3 text-sm text-slate-300">
                            {user.isPending ? (
                                <p>Проверяем аккаунт…</p>
                            ) : user.isError ? (
                                <Button onClick={() => user.refetch()}>Загрузить аккаунт ещё раз</Button>
                            ) : ownerId == null ? (
                                <p>
                                    Войдите в аккаунт, чтобы изменить настроение кота на фото из вашей
                                    галереи.
                                </p>
                            ) : cats.isPending ? (
                                <p>Загружаем фотографии…</p>
                            ) : cats.isError ? (
                                <Button onClick={() => cats.refetch()}>Загрузить фотографии ещё раз</Button>
                            ) : !source ? (
                                <Link to="/new-cat" className={buttonVariants()}>
                                    Добавить пушистика
                                </Link>
                            ) : (
                                <>
                                    <p>
                                        {queueFull
                                            ? 'Дождитесь завершения одной из генераций. Страницу можно закрыть.'
                                            : canStartNow
                                              ? 'Лучше всего подходят снимки, где хорошо видна мордочка одного кота.'
                                              : 'Задание сохранится в очереди и начнётся, когда генератор сможет обработать фото.'}
                                    </p>
                                    {history.data && activeLimit != null && (
                                        <p>
                                            Ваши активные генерации: {activeCount} из {activeLimit}
                                        </p>
                                    )}
                                    <Button
                                        size="lg"
                                        className="w-full rounded-xl bg-cyan-300 font-semibold text-slate-950 hover:bg-cyan-200"
                                        disabled={
                                            queueFull ||
                                            enqueue.isPending ||
                                            history.isPending ||
                                            history.isError
                                        }
                                        onClick={() =>
                                            enqueue.mutate({ photoKey: source.key, mood: mood.id })
                                        }
                                    >
                                        <Sparkles size={18} />
                                        {enqueue.isPending
                                            ? 'Отправляем…'
                                            : queueFull
                                              ? 'Лимит очереди достигнут'
                                              : canStartNow
                                                ? 'Изменить настроение'
                                                : 'Поставить в очередь'}
                                    </Button>
                                </>
                            )}
                        </div>
                    </section>
                </div>
                {ownerId != null && history.isError && (
                    <Button className="mt-4" onClick={() => history.refetch()}>
                        Загрузить историю ещё раз
                    </Button>
                )}
                {ownerId != null && !!history.data?.length && (
                    <History key={history.data[0].id} jobs={history.data} />
                )}
            </div>
        </div>
    );
}
