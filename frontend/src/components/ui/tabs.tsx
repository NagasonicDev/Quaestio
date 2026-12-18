import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "../../lib/utils.ts";

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, ref) => {
  // Tap-pill glide: one indicator pill measured from the active trigger and
  // transitioned between positions, instead of each trigger restyling itself.
  const listRef = React.useRef<React.ComponentRef<typeof TabsPrimitive.List>>(null);
  const [indicator, setIndicator] = React.useState<{ left: number; width: number } | null>(null);
  const [animate, setAnimate] = React.useState(false);
  // Arc: pill lifts ~3px mid-glide and settles before arrival.
  const [arcing, setArcing] = React.useState(false);
  const prevIndicatorRef = React.useRef<{ left: number; width: number } | null>(null);

  const setRefs = (node: React.ComponentRef<typeof TabsPrimitive.List> | null) => {
    listRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as React.MutableRefObject<React.ComponentRef<typeof TabsPrimitive.List> | null>).current = node;
  };

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const active = list.querySelector<HTMLElement>('[data-state="active"]');
      if (active) {
        const next = { left: active.offsetLeft, width: active.offsetWidth };
        setIndicator((prev) => (prev && prev.left === next.left && prev.width === next.width ? prev : next));
      }
    };
    measure();
    // First placement is instant; later moves glide.
    const raf = requestAnimationFrame(() => setAnimate(true));
    const observer = new MutationObserver(measure);
    observer.observe(list, { attributes: true, subtree: true, attributeFilter: ["data-state"] });
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(list);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  React.useEffect(() => {
    const prev = prevIndicatorRef.current;
    prevIndicatorRef.current = indicator;
    if (!animate || !prev || !indicator) return;
    if (prev.left === indicator.left && prev.width === indicator.width) return;
    setArcing(true);
    const timer = window.setTimeout(() => setArcing(false), 140);
    return () => window.clearTimeout(timer);
  }, [indicator, animate]);

  return (
    <TabsPrimitive.List
      ref={setRefs}
      className={cn(
        "relative inline-flex h-10 items-center justify-center rounded-[0.65rem] border border-border bg-transparent p-1 text-muted-foreground",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-1 left-0 top-1 rounded-[0.5rem] bg-primary",
          animate && "transition-[transform,width] duration-300 ease-[cubic-bezier(.22,1.25,.36,1)]"
        )}
        style={
          indicator
            ? { width: indicator.width, transform: `translateX(${indicator.left}px) translateY(${arcing ? "-3px" : "0px"})` }
            : { opacity: 0 }
        }
      />
      {children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative inline-flex items-center justify-center whitespace-nowrap rounded-[0.5rem] px-3 py-1 text-sm font-medium ring-offset-background cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-primary-foreground",
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
