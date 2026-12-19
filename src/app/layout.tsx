import { Outlet, useLocation } from '@tanstack/react-router';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const titles: Record<string, string> = {
    '/': 'Пушистик дня',
    '/new-cat': 'Добавить пушистика',
    '/cats': 'Наши Пушистики',
    '/my-cats': 'Мои пушистики',
    '/facts': 'Факты',
    '/neurocats': 'Нейрокоты',
};

export default function Layout() {
    const pathname = useLocation({ select: (location) => location.pathname });
    return (
        <>
            {titles[pathname] && (
                <>
                    <title>{`${titles[pathname]} 🐱`}</title>
                    <meta name="description" content="Приложение о любимых котиках" />
                </>
            )}
            <Header />
            <main className="flex-1 w-full">
                <div className="page-content max-w-[1280px] w-full mx-auto">
                    <Outlet />
                </div>
            </main>
            <Footer pathname={pathname} />
        </>
    );
}
