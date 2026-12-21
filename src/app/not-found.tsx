import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Link } from '@tanstack/react-router';

const NotFound = () => (
    <div className="flex flex-col items-center justify-center text-center px-4 pt-20">
        <title>404 — Пушистик дня</title>
        <Card className="max-w-lg w-full p-6 shadow-2xl rounded-2xl bg-white/70 dark:bg-default-50 backdrop-blur-md border border-default-200">
            <CardHeader className="flex flex-col items-center justify-center gap-4">
                <img
                    alt="Lost cat illustration"
                    src={`${import.meta.env.BASE_URL}lost-cat.jpg`}
                    width={180}
                    height={180}
                    className="rounded-full shadow-lg"
                />
                <h1 className="text-5xl font-bold text-primary">404</h1>
                <h2 className="text-2xl font-semibold text-foreground/80">Ой! Кот убежал 🐾</h2>
            </CardHeader>

            <CardContent className="flex flex-col items-center justify-center gap-6">
                <p className="text-lg text-foreground/70 max-w-md">
                    Кажется, страница потерялась где-то среди пушистиков. Попробуй вернуться на главную и
                    найди своего кота снова!
                </p>

                <Link to="/" className={cn(buttonVariants({ size: 'lg' }), 'rounded-xl mt-4')}>
                    Вернуться домой 🏠
                </Link>
            </CardContent>
        </Card>
    </div>
);

export default NotFound;
