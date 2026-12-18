import * as React from "react";

import { cn } from "../../lib/utils.ts";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

/**
 * Skeleton handoff: render `fallback` (skeletons shaped like the real
 * content) while loading, then mount the content with the reveal animation
 * so the placeholders hand off to it without a layout jump.
 * shortcut: swap-then-reveal, not a true overlap crossfade — upgrade only if
 * the swap reads as flicker on slow loads.
 */
export function Handoff({
  loading,
  fallback,
  children,
}: {
  loading: boolean;
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  return loading ? <>{fallback}</> : <div className="answer-reveal">{children}</div>;
}

/** Placeholder shaped like a Browser question card. */
export function QuestionCardSkeleton() {
  return (
    <div className="panel p-4" aria-hidden>
      <div className="mb-3 flex items-center gap-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-14" />
      </div>
      <Skeleton className="mb-2 h-4 w-11/12" />
      <Skeleton className="h-4 w-3/5" />
    </div>
  );
}

/** Placeholder shaped like a StimulusManager list row. */
export function RowSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-between rounded-md border border-border px-3 py-2", className)} aria-hidden>
      <div className="min-w-0 flex-1">
        <Skeleton className="mb-1.5 h-4 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="ml-2 h-8 w-16 shrink-0" />
    </div>
  );
}
