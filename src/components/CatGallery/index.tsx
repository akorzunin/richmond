import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { toast } from 'sonner';
import { getImagePath } from '@/config';
import type { InternalApiCatListCatsResponse } from '@/client/models';
import { catsQuery, useSetCatOfWeek } from '@/hooks/useCatData';
import { useUser } from '@/hooks/useUser';

const selectGallery = ({ cats }: InternalApiCatListCatsResponse) =>
    (cats ?? []).map((cat) => ({
        id: cat.catId ?? 0,
        name: cat.name ?? '',
        isCatOfWeek: cat.isCatOfWeek,
        thumbnail: getImagePath(cat.titlePhoto, 'thumbnail'),
        preview: getImagePath(cat.titlePhoto, 'preview'),
        width: cat.titlePhoto?.width || 400,
        height: cat.titlePhoto?.height || 400,
    }));

const CatGallery = ({ ownerId }: { ownerId?: number }) => {
    const isPersonal = ownerId !== undefined;
    const {
        data: cats = [],
        isPending,
        isError,
        refetch,
    } = useQuery({ ...catsQuery(ownerId), select: selectGallery });
    const middle = Math.ceil(cats.length / 2);
    const { data: user } = useUser();
    const setCatOfWeekMutation = useSetCatOfWeek();
    const isAdmin = user?.userRoles?.includes('ADMIN') ?? false;

    const handleSetCatOfWeek = async (catId: number, catName: string) => {
        try {
            await setCatOfWeekMutation.mutateAsync(catId);
            toast.success(`${catName} теперь пушистик дня`);
        } catch {
            toast.error('Не удалось назначить пушистика дня');
        }
    };

    if (isPending) {
        return (
            <div className="min-h-screen py-8 px-4">
                <div className="max-w-6xl mx-auto text-center">
                    <div className="flex justify-center items-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
                    </div>
                    <p className="text-foreground/70">Загружаем пушистиков...</p>
                </div>
            </div>
        );
    }

    if (isError && !cats.length) {
        return (
            <div className="min-h-screen py-8 px-4">
                <div className="max-w-6xl mx-auto text-center">
                    <div className="bg-danger-50 border border-danger-200 text-danger-700 px-6 py-4 rounded-lg mb-4">
                        Не удалось загрузить пушистиков
                    </div>
                    <Button onClick={() => refetch()}>Попробовать снова</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-8 px-4">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-primary mb-2">
                        {isPersonal ? 'Мои пушистики' : 'Наши Пушистики'}&nbsp;🐱
                    </h1>
                    <p className="text-foreground/70 text-lg">
                        {isPersonal
                            ? 'Здесь собраны пушистики, которых вы добавили'
                            : 'Выберите котика, чтобы увидеть его галерею и узнать больше'}
                    </p>

                    {(!isPersonal || cats.length > 0) && (
                        <Link
                            to="/new-cat"
                            className={buttonVariants({ variant: 'success', className: 'mt-4' })}
                        >
                            + Добавить нового пушистика
                        </Link>
                    )}
                </div>

                {cats.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="bg-white/70 dark:bg-default-50 backdrop-blur-md rounded-2xl p-8 shadow-lg border border-default-200 dark:border-default-100">
                            <p className="text-foreground/70 text-lg mb-4">
                                {isPersonal
                                    ? 'Вы ещё не добавили ни одного пушистика'
                                    : 'Пока нет пушистиков 😿'}
                            </p>
                            <Link to="/new-cat" className={buttonVariants()}>
                                Добавить первого пушистика
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3 md:block md:columns-3 lg:columns-4">
                        {/* Keep the mobile column boundary fixed while lazy images load. */}
                        {[cats.slice(0, middle), cats.slice(middle)].map((column, index) => (
                            <div key={index} className="min-w-0 md:contents">
                                {column.map((cat) => (
                                    <div key={cat.id} className="block break-inside-avoid mb-3">
                                        <Link
                                            className="block"
                                            to="/cats/$id"
                                            params={{ id: String(cat.id) }}
                                        >
                                            <Card className="flex flex-col shadow-lg rounded-2xl bg-white/70 dark:bg-default-50 backdrop-blur-md border border-default-200 dark:border-default-100 hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
                                                <img
                                                    src={
                                                        cat.thumbnail || `${import.meta.env.BASE_URL}rich.jpg`
                                                    }
                                                    className="shadow-md rounded-xl object-cover w-full h-auto shrink-0"
                                                    width={cat.width}
                                                    height={cat.height}
                                                    alt={cat.name}
                                                    loading={cat === column[0] ? 'eager' : 'lazy'}
                                                    onError={(event) => {
                                                        const image = event.currentTarget;
                                                        const fallback =
                                                            cat.preview ||
                                                            `${import.meta.env.BASE_URL}rich.jpg`;
                                                        if (image.getAttribute('src') !== fallback)
                                                            image.src = fallback;
                                                    }}
                                                    decoding="async"
                                                />
                                                <h2 className="break-words text-xl font-bold text-primary text-center p-2">
                                                    {cat.name}
                                                </h2>
                                            </Card>
                                        </Link>
                                        {isAdmin && (
                                            <Button
                                                variant="soft-secondary"
                                                size="sm"
                                                className="mt-2 w-full"
                                                disabled={setCatOfWeekMutation.isPending}
                                                onClick={() => handleSetCatOfWeek(cat.id, cat.name)}
                                            >
                                                {`Сделать пушистиком дня${cat.isCatOfWeek ? ' ✓' : ''}`}
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CatGallery;
