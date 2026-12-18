import * as React from "react";
import { Search } from "lucide-react";

import { cn } from "../../lib/utils.ts";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-[0.6rem] border border-input bg-transparent px-3 py-1 text-base shadow-none transition-colors duration-150 ease-[var(--ease-out-expo)] file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

/**
 * Search expand: rests at 3/4 width (full width on small screens, where
 * there is no room to shrink) and grows to fill its container on focus.
 */
export function SearchInput({
  className,
  inputClassName,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { inputClassName?: string }) {
  return (
    <div
      className={cn(
        "relative w-full transition-[width] duration-[220ms] ease-[var(--ease-out-expo)] sm:w-3/4 sm:focus-within:w-full",
        className
      )}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" autoComplete="off" spellCheck={false} className={cn("pl-9", inputClassName)} {...props} />
    </div>
  );
}

export { Input };
