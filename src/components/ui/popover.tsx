import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { cn } from '@/lib/utils';

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverClose = PopoverPrimitive.Close;

type PopoverContentProps = PopoverPrimitive.Popup.Props &
    Pick<PopoverPrimitive.Positioner.Props, 'side' | 'align' | 'sideOffset'> & { className?: string };

function PopoverContent({
    className,
    side = 'bottom',
    align = 'center',
    sideOffset = 8,
    ...props
}: PopoverContentProps) {
    return (
        <PopoverPrimitive.Portal>
            <PopoverPrimitive.Positioner side={side} align={align} sideOffset={sideOffset} className="z-50">
                <PopoverPrimitive.Popup
                    className={cn(
                        'w-72 rounded-2xl border border-default-200 dark:border-default-100 bg-white/95 dark:bg-default-50/95 backdrop-blur-md p-4 text-foreground shadow-xl outline-none',
                        'data-open:animate-in data-closed:animate-out',
                        'data-closed:fade-out-0 data-open:fade-in-0',
                        'data-closed:zoom-out-95 data-open:zoom-in-95',
                        'data-[side=bottom]:slide-in-from-top-2',
                        'data-[side=left]:slide-in-from-right-2',
                        'data-[side=right]:slide-in-from-left-2',
                        'data-[side=top]:slide-in-from-bottom-2',
                        className,
                    )}
                    {...props}
                />
            </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
    );
}

export { Popover, PopoverTrigger, PopoverContent, PopoverClose };
