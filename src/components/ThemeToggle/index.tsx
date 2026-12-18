import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

const subscribe = (callback: () => void) => {
    const observer = new MutationObserver(callback);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
};

const getTheme = () => document.documentElement.classList.contains('dark');
const getServerTheme = () => false;

export default function ThemeToggle() {
    const isDark = useSyncExternalStore(subscribe, getTheme, getServerTheme);

    const toggleTheme = () => {
        const nextDark = !document.documentElement.classList.contains('dark');
        document.documentElement.classList.toggle('dark', nextDark);
        try {
            localStorage.setItem('theme', nextDark ? 'dark' : 'light');
        } catch {
            // The theme still works for this session if storage is unavailable.
        }
    };

    return (
        <Button
            variant="ghost"
            type="button"

            size="icon-sm"
            className="p-0"
            onClick={toggleTheme}
            aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
        >
            {isDark ? (
                <Sun size={16} className="shrink-0" aria-hidden="true" />
            ) : (
                <Moon size={16} className="shrink-0" aria-hidden="true" />
            )}
        </Button>
    );
}
