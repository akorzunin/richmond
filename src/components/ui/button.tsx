import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground shadow-md hover:bg-primary/90',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/90',
                destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
                success: 'bg-success text-success-foreground shadow-md hover:bg-success/90',
                warning: 'bg-warning text-warning-foreground hover:bg-warning/90',
                outline: 'border border-primary text-primary hover:bg-primary/10',
                ghost: 'hover:bg-accent hover:text-accent-foreground',
                muted: 'bg-muted text-foreground hover:bg-default-200',
                soft: 'bg-primary/10 text-primary hover:bg-primary/20',
                'soft-secondary': 'bg-secondary/10 text-secondary hover:bg-secondary/20',
            },
            size: {
                default: 'h-10 px-4 py-2',
                sm: 'h-9 gap-1.5 px-3',
                lg: 'h-12 rounded-lg px-6 text-base',
                icon: 'size-10',
                'icon-sm': 'size-8',
            },
        },
        defaultVariants: { variant: 'default', size: 'default' },
    },
);

type ButtonProps = React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
    const Component = asChild ? Slot : 'button';
    return (
        <Component
            data-slot="button"
            type={asChild ? undefined : (type ?? 'button')}
            className={cn(buttonVariants({ variant, size }), className)}
            {...props}
        />
    );
}

export { Button };
