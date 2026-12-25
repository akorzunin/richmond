import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Snowflake } from 'lucide-react';
import getCatAgeNote from '@/utils/getCatAgeNote';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import StatField from '@/components/StatField';
import { getImagePath } from '../config';
import { catOfWeekQuery } from '../hooks/useCatData';
import './holiday.css';

const lights = ['#ff173f', '#ffad00', '#00c883', '#267cff'];

function HolidayHeader() {
    return (
        <>
            <svg viewBox="0 0 576 58" className="w-full rounded-t-2xl" aria-hidden="true">
                <path d="M0 4 Q144 62 288 4 Q432 62 576 4" stroke="#286653" strokeWidth="2" fill="none" />
                {Array.from({ length: 16 }, (_, i) => {
                    const x = 18 + i * 36;
                    const t = (x % 288) / 288;
                    const y = 4 + 116 * t * (1 - t);
                    return (
                        <g key={x} transform={`translate(${x} ${y}) rotate(${20 - 40 * t})`}>
                            <rect x="-3.5" y="-1" width="7" height="7" rx="1.5" fill="#286653" />
                            <g color={lights[i % lights.length]}>
                                <ellipse
                                    cy="12.5"
                                    rx="6.5"
                                    ry="8.5"
                                    fill="currentColor"
                                    stroke="#14213980"
                                    strokeWidth="1.2"
                                />
                                <g className="holiday-glow" style={{ animationDelay: `-${i * 0.53}s` }}>
                                    <ellipse
                                        cy="12.5"
                                        rx="9"
                                        ry="11"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                    />
                                    <ellipse cy="12.5" rx="4" ry="6" fill="#fffbd0" />
                                </g>
                                <ellipse cx="-2.5" cy="10" rx="1.2" ry="2.5" fill="white" />
                            </g>
                        </g>
                    );
                })}
            </svg>
            <div className="flex items-center justify-center gap-2 pt-2 font-serif text-xl sm:gap-3 font-bold italic text-rose-700 sm:text-3xl dark:text-rose-300">
                <Snowflake aria-hidden="true" className="size-5 text-sky-500" />
                С новым 2027 годом!
                <Snowflake aria-hidden="true" className="size-5 text-sky-500" />
            </div>
        </>
    );
}

const flakes = Array.from({ length: 120 }, () => {
    const depth = Math.random();
    const fall = 10 + (1 - depth) * 13 + Math.random() * 6;
    const sway = 2 + Math.random() * 5;
    return {
        left: `${Math.random() * 100}%`,
        width: 2 + depth * 4,
        opacity: 0.4 + depth * 0.6,
        animationDuration: `${fall}s, ${sway}s`,
        animationDelay: `-${Math.random() * fall}s, -${Math.random() * sway * 2}s`,
        '--drift': `${Math.random() * 160 - 80}px`,
        '--sway': `${8 + Math.random() * 36}px`,
    };
});

function Snowfall() {
    return (
        <div className="holiday-snow" aria-hidden="true">
            {flakes.map((style, index) => (
                <span key={index} style={style} />
            ))}
        </div>
    );
}

const HomePage = () => {
    const { data: cat, isPending, isError } = useQuery(catOfWeekQuery);

    if (isPending) {
        return <div className="flex justify-center py-16 text-foreground/70">Загружаем пушистика дня…</div>;
    }

    if (isError || !cat) {
        return (
            <div className="flex justify-center my-4 px-2 sm:my-8 sm:px-4">
                <Snowfall />
                <Card className="max-w-xl w-full shadow-xl rounded-2xl bg-white/70 dark:bg-default-50 backdrop-blur-md border border-default-200 dark:border-default-100">
                    <HolidayHeader />
                    <CardHeader className="items-center gap-4 text-center py-12">
                        <div className="text-6xl">🐱</div>
                        <h1 className="text-3xl font-bold text-primary">Пушистик дня пока не выбран</h1>
                        <p className="text-foreground/70">Администратор скоро представит нового пушистика.</p>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    const habits =
        cat.habits
            ?.split(',')
            .map((habit) => habit.trim())
            .filter(Boolean) ?? [];
    const image = getImagePath(cat.titlePhoto, 'preview') || `${import.meta.env.BASE_URL}rich.jpg`;

    return (
        <div className="flex justify-center my-4 px-2 sm:my-8 sm:px-4">
            <Snowfall />
            <Card className="relative max-w-xl w-full shadow-xl rounded-2xl bg-white/70 dark:bg-default-50 backdrop-blur-md border border-default-200 dark:border-default-100">
                <HolidayHeader />
                <CardHeader className="flex flex-col items-center gap-4 px-3 py-4 sm:px-6 sm:py-6">
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold uppercase tracking-wider text-primary sm:text-base">
                            🐾 Пушистик дня <span className="hidden sm:inline">🐾</span>
                        </div>
                        <Link
                            to="/cats/$id"
                            params={{ id: String(cat.catId) }}
                            className={buttonVariants({
                                size: 'sm',
                                className: 'group shrink-0',
                            })}
                        >
                            К галерее
                            <ArrowRight
                                className="size-4 transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </Link>
                    </div>
                    <img src={image} alt={cat.name} height={400} className="w-full h-100 object-contain" />
                    <h1 className="min-w-0 break-words text-center text-3xl font-bold text-primary">
                        {cat.name}
                    </h1>
                    <div className="flex flex-wrap items-stretch justify-center gap-3">
                        <StatField label="Возраст" color="primary">
                            {cat.birthDate ? getCatAgeNote(cat.birthDate) : '—'}
                        </StatField>
                        <StatField label="Вес" color="danger">
                            {cat.weight} кг
                        </StatField>
                        <StatField label="Порода" color="secondary">
                            {cat.breed}
                        </StatField>
                    </div>
                    <p className="text-foreground/70 text-center">{cat.description}</p>
                </CardHeader>
                {habits.length > 0 && (
                    <CardContent className="mt-2 flex flex-col gap-2 px-3 pb-4 sm:px-6">
                        <p className="font-semibold text-foreground text-center">Любимые привычки</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {habits.map((habit) => (
                                <Badge key={habit}>{habit}</Badge>
                            ))}
                        </div>
                    </CardContent>
                )}
            </Card>
        </div>
    );
};

export default HomePage;
