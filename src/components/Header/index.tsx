import { lazy, Suspense, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { Menu, Snowflake, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useLogout, useUser } from '../../hooks/useUser';
import ThemeToggle from '../ThemeToggle';

const LoginModal = lazy(() => import('../LoginModal'));
const RegisterModal = lazy(() => import('../RegisterModal'));

const Header = () => {
    const pathname = useLocation({ select: (location) => location.pathname });
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [isRegisterOpen, setIsRegisterOpen] = useState(false);
    const { data: user } = useUser();
    const logoutMutation = useLogout();
    const isLoggedIn = Boolean(user);
    const userLogin = user?.login ?? '';

    const links = [
        { href: '/', label: 'Пушистик дня' },
        { href: '/cats', label: 'Галерея' },
        { href: '/facts', label: 'Факты' },
        { href: '/neurocats', label: 'Нейрокоты' },
        { href: '/new-cat', label: 'Добавить пушистика' },
    ] as const;

    const handleLogout = () => {
        logoutMutation.mutate();
        setIsMenuOpen(false);
        toast.success('Вы вышли из аккаунта');
    };

    const switchToRegister = () => {
        setIsLoginOpen(false);
        setTimeout(() => setIsRegisterOpen(true), 100);
    };

    const switchToLogin = () => {
        setIsRegisterOpen(false);
        setTimeout(() => setIsLoginOpen(true), 100);
    };

    const handleMobileLogin = () => {
        setIsMenuOpen(false);
        setTimeout(() => setIsLoginOpen(true), 300);
    };

    const handleLoginSuccess = () => {
        setIsLoginOpen(false);
    };

    const isActiveLink = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

    return (
        <>
            <header className="sticky top-0 z-50 bg-white/70 dark:bg-default-50 backdrop-blur-md border-b border-default-200 dark:border-default-100 shadow-sm">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden text-sky-500/45 dark:text-sky-200/50"
                >
                    {Array.from({ length: 14 }, (_, i) => (
                        <Snowflake
                            key={i}
                            size={i % 3 === 0 ? 16 : 12}
                            className={`absolute ${i % 2 ? 'bottom-0 rotate-12' : 'top-0 -rotate-12'} ${i % 3 ? 'hidden sm:block' : ''}`}
                            style={{ left: `${2 + i * 7}%` }}
                        />
                    ))}
                </div>
                <nav className="relative mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            aria-label={isMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="lg:hidden rounded-lg p-2 text-foreground/70 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                        <div className="relative shrink-0 transition-transform hover:scale-105">
                            <Avatar className="size-9 shadow-md">
                                <AvatarImage src={`${import.meta.env.BASE_URL}avatar.webp`} alt="Ричик" />
                                <AvatarFallback>Кот</AvatarFallback>
                            </Avatar>
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 42 26"
                                className="pointer-events-none absolute -top-3.5 -left-1 h-6 w-10 -rotate-12 drop-shadow-sm"
                            >
                                <path
                                    d="M4 19 Q14 -8 33 6 L38 14 Q32 10 28 11 L33 19Z"
                                    fill="#ed2544"
                                    stroke="#ad1434"
                                />
                                <path d="M21 5 Q28 5 31 16 L25 16Z" fill="#bc1233" />
                                <g fill="white" stroke="#cbd5e1">
                                    <path d="M3 17 Q18 12 33 17 C37 18 36 25 32 24 Q18 20 4 24 C0 25 -1 18 3 17Z" />
                                    <circle cx="37" cy="14" r="4.5" />
                                </g>
                            </svg>
                        </div>
                        <Link
                            to="/"
                            className="flex items-center gap-1 font-bold text-foreground text-base sm:text-lg tracking-wide whitespace-nowrap"
                        >
                            Пушистик дня
                            <span aria-hidden="true" className="hidden min-[380px]:inline text-2xl">
                                ⛄
                            </span>
                        </Link>
                        <ThemeToggle />
                    </div>

                    <div className="hidden lg:flex items-center gap-6">
                        {links.map(({ href, label }) => (
                            <Link
                                key={href}
                                to={href}
                                className={`relative transition-all duration-300 after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-full after:scale-x-0 after:origin-left after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100 ${
                                    isActiveLink(href)
                                        ? 'text-primary font-semibold after:scale-x-100'
                                        : 'text-foreground hover:text-primary/80'
                                }`}
                            >
                                {label}
                            </Link>
                        ))}
                    </div>

                    <div className="flex items-center gap-3">
                        {isLoggedIn ? (
                            <>
                                <Link
                                    to="/my-cats"
                                    className="hidden lg:block text-foreground hover:text-primary"
                                    activeProps={{ className: 'text-primary font-semibold' }}
                                    title={`Привет, ${userLogin}!`}
                                >
                                    Мои пушистики
                                </Link>
                                <Button
                                    variant="destructive"
                                    onClick={handleLogout}
                                    size="sm"
                                    className="hidden lg:flex"
                                >
                                    Выйти
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsLoginOpen(true)}
                                className="hidden lg:flex"
                            >
                                Войти
                            </Button>
                        )}
                    </div>
                </nav>

                {isMenuOpen && (
                    <button
                        type="button"
                        aria-label="Закрыть меню"
                        onClick={() => setIsMenuOpen(false)}
                        className="fixed inset-x-0 bottom-0 top-16 z-0 bg-overlay/20 lg:hidden"
                    />
                )}

                <div
                    className={`lg:hidden absolute left-0 right-0 top-full overflow-hidden rounded-b-2xl
                        z-10 grid transition-[grid-template-rows] duration-300 ease-out
                        ${isMenuOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}
                    `}
                >
                    <div className="overflow-hidden">
                        <div
                            className={`bg-white dark:bg-default-100
                                border-b border-default-200 dark:border-default-100
                                transition-[transform,opacity] duration-300 ease-out
                                ${isMenuOpen ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}
                            `}
                        >
                            <div className="flex flex-col gap-1 px-4 py-4">
                                {links.map(({ href, label }) => (
                                    <Link
                                        key={href}
                                        to={href}
                                        onClick={() => setIsMenuOpen(false)}
                                        className={`w-full text-lg py-2 px-4 rounded-lg transition-all duration-300 ${
                                            isActiveLink(href)
                                                ? 'text-primary font-semibold bg-primary/10'
                                                : 'text-foreground hover:text-primary hover:bg-default-100'
                                        }`}
                                    >
                                        {label}
                                    </Link>
                                ))}

                                {isLoggedIn && (
                                    <Link
                                        to="/my-cats"
                                        onClick={() => setIsMenuOpen(false)}
                                        className="w-full text-lg py-2 px-4 rounded-lg text-foreground hover:text-primary hover:bg-default-100"
                                        activeProps={{
                                            className: 'text-primary font-semibold bg-primary/10',
                                        }}
                                    >
                                        Мои пушистики
                                    </Link>
                                )}

                                {isLoggedIn ? (
                                    <div className="flex flex-nowrap justify-between border-t border-t-gray-500 pt-4">
                                        <div className="px-4 py-2 text-foreground/70">
                                            {`Привет, ${userLogin}!`}
                                        </div>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={handleLogout}
                                            className="mx-4 w-20"
                                        >
                                            Выйти
                                        </Button>
                                    </div>
                                ) : (
                                    <Button variant="outline" onClick={handleMobileLogin} className="w-full">
                                        Войти 🐾
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <Suspense fallback={null}>
                {isLoginOpen && (
                    <LoginModal
                        isOpen={isLoginOpen}
                        onOpenChange={setIsLoginOpen}
                        onSwitchToRegister={switchToRegister}
                        onLoginSuccess={handleLoginSuccess}
                    />
                )}

                {isRegisterOpen && (
                    <RegisterModal
                        isOpen={isRegisterOpen}
                        onOpenChange={setIsRegisterOpen}
                        onSwitchToLogin={switchToLogin}
                    />
                )}
            </Suspense>
        </>
    );
};

export default Header;
