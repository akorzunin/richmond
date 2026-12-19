import CatGallery from '@/components/CatGallery';
import { Button } from '@/components/ui/button';
import { useUser } from '@/hooks/useUser';

const MyCats = () => {
    const { data: user, isPending, isError, refetch } = useUser();

    if (user?.id != null) return <CatGallery ownerId={user.id} />;

    return (
        <div className="min-h-screen px-4 py-8 text-center">
            <h1 className="mb-2 text-3xl font-bold text-primary">Мои пушистики&nbsp;🐱</h1>
            {isPending ? (
                <p role="status">Проверяем аккаунт...</p>
            ) : isError ? (
                <>
                    <p className="mb-4">Не удалось загрузить данные аккаунта</p>
                    <Button onClick={() => refetch()}>Попробовать снова</Button>
                </>
            ) : (
                <p>Войдите в аккаунт, чтобы увидеть своих пушистиков.</p>
            )}
        </div>
    );
};

export default MyCats;
