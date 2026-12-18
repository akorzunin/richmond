import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
    'inline-flex items-center justify-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-center text-sm font-medium',
    {
        variants: {
            variant: {
                default: 'bg-primary/10 text-primary',
                secondary: 'bg-muted text-foreground px-2 py-0.5 text-xs',
                warning: 'bg-warning text-warning-foreground text-xs font-semibold',
            },
        },
        defaultVariants: { variant: 'default' },
    },
);

function Badge({
    className,
    variant,
    ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
    return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
