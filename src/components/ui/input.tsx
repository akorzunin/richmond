import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from './label';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: React.ReactNode;
    errorMessage?: string;
    suffix?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, label, errorMessage, suffix, id, ...props }, ref) => {
        const generatedId = React.useId();
        const inputId = id ?? generatedId;

        return (
            <div className={cn('flex flex-col gap-1.5', className)}>
                {label && (
                    <Label htmlFor={inputId} className="text-foreground/80">
                        {label}
                    </Label>
                )}
                <div className="relative">
                    <input
                        ref={ref}
                        id={inputId}
                        type={type}
                        data-slot="input"
                        aria-invalid={!!errorMessage}
                        className={cn(
                            'flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-sm transition-colors',
                            'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
                            'placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
                            suffix && 'pr-10',
                            'aria-invalid:border-danger-400 aria-invalid:focus-visible:ring-danger-400',
                        )}
                        {...props}
                    />
                    {suffix && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center text-muted-foreground">
                            {suffix}
                        </span>
                    )}
                </div>
                {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}
            </div>
        );
    },
);
Input.displayName = 'Input';

export { Input };
