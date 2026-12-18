import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "../../lib/utils.ts";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[0.6rem] text-sm font-medium cursor-pointer transition-all duration-200 ease-[var(--ease-overshoot)] active:scale-x-[0.98] active:scale-y-[0.94] active:duration-[120ms] active:ease-[var(--ease-out-expo)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:-translate-y-px hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:-translate-y-px hover:bg-destructive/90",
        outline:
          "border border-input bg-surface hover:border-primary hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-[0.5rem] px-3 text-xs",
        lg: "h-11 rounded-[0.65rem] px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Button-to-progress: fills itself while work runs. `progress` 0–100 for
   * determinate fills; omit it while loading for an indeterminate slide.
   * Ignored with `asChild` (a Slot child owns its markup). */
  loading?: boolean;
  progress?: number;
  /** Tooltip shown while the button is disabled, explaining how to enable it. */
  disabledReason?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, progress, disabledReason, title, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const showProgress = loading && !asChild;
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }), showProgress && "overflow-hidden")}
        ref={ref}
        aria-busy={showProgress || undefined}
        title={title ?? (props.disabled && disabledReason ? disabledReason : undefined)}
        {...props}
      >
        {showProgress ? (
          <>
            <span
              aria-hidden
              className={cn("pointer-events-none absolute inset-y-0 left-0 bg-current opacity-20", progress == null && "button-progress-indeterminate")}
              style={{ width: progress == null ? "40%" : `${Math.min(100, Math.max(0, progress))}%` }}
            />
            <span className="relative inline-flex items-center gap-2">
              <Loader2 aria-hidden className="animate-spin" />
              <span className="inline-flex items-center gap-2 [&>svg]:hidden">{children}</span>
            </span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button };
