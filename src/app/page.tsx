import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Heart, PawPrint, RefreshCw, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { InternalApiCatCatResponse } from '@/client';
import getCatAgeNote from '@/utils/getCatAgeNote';
import { getCatShareData } from '@/utils/shareCat';
import { catOfWeekQuery } from '../hooks/useCatData';
import Portrait from './Portrait';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource-variable/manrope';
import './holiday.css';

const flakes = Array.from({ length: 42 }, () => ({
    left: `${Math.random() * 100}%`,
    width: 2 + Math.random() * 3,
    animationDuration: `${14 + Math.random() * 15}s`,
    animationDelay: `-${Math.random() * 28}s`,
}));

function Profile({ cat }: { cat: InternalApiCatCatResponse }) {
    const name = cat.name?.trim() || 'Пушистик';
    const habits = [
        ...new Set(
            cat.habits
                ?.split(',')
                .map((h) => h.trim())
                .filter(Boolean),
        ),
    ];
    const details = [
        { label: 'Возраст', value: cat.birthDate && getCatAgeNote(cat.birthDate) },
        { label: 'Вес', value: cat.weight ? `${cat.weight.toLocaleString('ru-RU')} кг` : undefined },
        { label: 'Порода', value: cat.breed?.trim() },
    ].filter((detail) => detail.value);

    async function share() {
        const url = new URL(`/cats/${cat.catId}`, window.location.origin).href;
        try {
            if (navigator.share) {
                await navigator.share(getCatShareData(name, url));
            } else {
                await navigator.clipboard.writeText(url);
                toast.success('Ссылка на пушистика скопирована');
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return;
            toast.error('Не удалось поделиться пушистиком');
        }
    }

    return (
        <>
            <h1 className={name.length > 10 ? 'long-name' : undefined}>{name}</h1>
            {cat.description && <p className="portrait-story">{cat.description}</p>}
            {details.length > 0 && (
                <dl className="portrait-details">
                    {details.map(({ label, value }) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {habits.length > 0 && (
                <section className="portrait-habits">
                    <h2>
                        <Heart size={17} strokeWidth={1.8} /> Любимые занятия
                    </h2>
                    <ul>
                        {habits.map((habit) => (
                            <li key={habit}>{habit}</li>
                        ))}
                    </ul>
                </section>
            )}
            {cat.catId != null && (
                <div className="portrait-actions">
                    <Link to="/cats/$id" params={{ id: String(cat.catId) }}>
                        Открыть профиль <ArrowRight size={20} />
                    </Link>
                    <button type="button" title="Поделиться" aria-label="Поделиться профилем" onClick={share}>
                        <Share2 size={19} />
                    </button>
                </div>
            )}
        </>
    );
}

export default function HomePage() {
    const { data: cat, isPending, isError, refetch, isFetching } = useQuery(catOfWeekQuery);
    const [date] = useState(() => new Date());
    return (
        <article className="daily-feature">
            <div className="holiday-snow" aria-hidden="true">
                {flakes.map((style, index) => (
                    <span key={index} style={style} />
                ))}
            </div>
            {isPending ? (
                <div className="portrait motion-safe:animate-pulse" />
            ) : (
                <Portrait key={cat?.catId} cat={cat ?? undefined} />
            )}
            <div className="portrait-copy">
                <div className="portrait-kicker">
                    <PawPrint size={17} fill="currentColor" aria-hidden="true" />
                    Пушистик дня
                    <span />
                    <time>{date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</time>
                </div>
                {isPending ? (
                    <p className="portrait-story" role="status">
                        Загружаем портрет…
                    </p>
                ) : cat ? (
                    <Profile cat={cat} />
                ) : (
                    <>
                        <h1 className="long-name">
                            {isError ? 'Портрет не загрузился' : 'Кто сегодня в кадре?'}
                        </h1>
                        <p className="portrait-story">
                            {isError
                                ? 'Попробуйте ещё раз или загляните в галерею.'
                                : 'Пушистика дня ещё выбирают. А пока познакомьтесь с другими котиками в галерее.'}
                        </p>
                        <div className="portrait-actions">
                            <Link to="/cats">
                                В галерею <ArrowRight size={20} />
                            </Link>
                            {isError && (
                                <button
                                    type="button"
                                    aria-label="Загрузить ещё раз"
                                    disabled={isFetching}
                                    onClick={() => refetch()}
                                >
                                    <RefreshCw size={19} className={isFetching ? 'animate-spin' : ''} />
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </article>
    );
}
