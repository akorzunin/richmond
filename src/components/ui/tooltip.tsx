import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { cn } from '@/lib/utils';

const TooltipProvider = TooltipPrimitive.Provider;

type TipProps = Pick<TooltipPrimitive.Positioner.Props, 'side' | 'align'> & {
    content: ReactNode;
    className?: string;
    children: ReactElement;
};

function Tip({ content, side = 'top', align, className, children }: TipProps) {
    const id = useId();
    const [open, setOpen] = useState(false);

    return (
        <TooltipPrimitive.Root open={open} onOpenChange={setOpen}>
            <TooltipPrimitive.Trigger render={children} aria-describedby={open ? id : undefined} />
            <TooltipPrimitive.Portal>
                <TooltipPrimitive.Positioner side={side} align={align} sideOffset={4} className="z-50">
                    <TooltipPrimitive.Popup
                        id={id}
                        role="tooltip"
                        className={cn(
                            'overflow-hidden rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground data-open:animate-in fade-in-0 zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
                            className,
                        )}
                    >
                        {content}
                    </TooltipPrimitive.Popup>
                </TooltipPrimitive.Positioner>
            </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
    );
}

export { TooltipProvider, Tip };
