import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn("relative flex w-full touch-none select-none items-center", className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2.5 w-full grow overflow-hidden rounded-full border border-valhora-light-purple/25 bg-[linear-gradient(135deg,rgba(20,26,74,0.9)_0%,rgba(12,15,50,0.92)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <SliderPrimitive.Range className="absolute h-full bg-[linear-gradient(90deg,hsl(var(--valhora-purple))_0%,hsl(var(--valhora-blue))_100%)] shadow-[0_0_10px_hsl(var(--valhora-purple)/0.35)]" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border border-valhora-light-purple/65 bg-[linear-gradient(145deg,rgba(220,192,255,0.95)_0%,rgba(140,154,255,0.92)_100%)] shadow-[0_3px_12px_rgba(146,123,255,0.5)] ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--valhora-light-purple))] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
