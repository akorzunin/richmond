import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from './label';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: React.ReactNode;
    errorMessage?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, label, errorMessage, id, ...props }, ref) => {
        const generatedId = React.useId();
        const textareaId = id ?? generatedId;

        return (
            <div className={cn('flex flex-col gap-1.5', className)}>
                {label && (
                    <Label htmlFor={textareaId} className="text-foreground/80">
                        {label}
                    </Label>
                )}
                <textarea
                    ref={ref}
                    id={textareaId}
                    data-slot="textarea"
                    aria-invalid={!!errorMessage}
                    className={cn(
                        'flex min-h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-sm transition-colors',
                        'placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
                        'aria-invalid:border-danger-400 aria-invalid:focus-visible:ring-danger-400',
                    )}
                    {...props}
                />
                {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}
            </div>
        );
    },
);
Textarea.displayName = 'Textarea';

export { Textarea };
