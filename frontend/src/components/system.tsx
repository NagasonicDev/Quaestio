import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../lib/utils.ts";
import { Button } from "./ui/button.tsx";

/* ------------------------------------------------------------------ */
/* Layout primitives used across every page                            */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header flex flex-col gap-3 sm:p-0 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="page-eyebrow label inline-flex items-center gap-2"><span className="page-eyebrow-mark" aria-hidden="true" />{eyebrow}</p>
        <h1 className="page-title">
          {title}
        </h1>
        {description && (
          <p className="page-description text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="page-actions flex w-full shrink-0 flex-wrap md:w-auto md:justify-end">{actions}</div>}
    </header>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("panel editorial-panel", className)}>{children}</section>;
}

export function LoadingState({
  label = "Quaestio is pondering…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <InkLoader messages={[label]} className={className} />
  );
}

export function ProgressBar({
  value,
  label = "Loading progress",
  className,
}: {
  value?: number;
  label?: string;
  className?: string;
}) {
  const boundedValue = value == null ? undefined : Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("progress-bar", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      {...(boundedValue == null ? {} : { "aria-valuenow": Math.round(boundedValue) })}
    >
      <div
        className={cn("progress-bar-fill", boundedValue == null && "progress-bar-fill-indeterminate")}
        style={boundedValue == null ? undefined : { width: `${boundedValue}%` }}
      />
    </div>
  );
}

export function LoadingScreen({
  title = "Opening Quaestio…",
  detail = "Preparing your study workspace on this device.",
  progress,
  className,
}: {
  title?: string;
  detail?: string;
  progress?: number;
  className?: string;
}) {
  return (
    <div className={cn("loading-screen", className)} role="status" aria-live="polite">
      <div className="loading-screen-inner">
        <InkLoader messages={[title]} progress={progress} />
        <p className="loading-screen-detail">{detail}</p>
      </div>
    </div>
  );
}

export function LoadingOverlay({
  title,
  detail,
  progress,
}: {
  title: string;
  detail?: string;
  progress?: number;
}) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite" aria-modal="true">
      <div className="loading-overlay-card">
        <LoadingScreen title={title} detail={detail} progress={progress} className="loading-screen-overlay" />
      </div>
    </div>
  );
}

export function InkLoader({
  messages = ["Quaestio is pondering…"],
  className,
  intervalMs = 900,
  progress,
  markClassName,
}: {
  messages?: string[];
  className?: string;
  intervalMs?: number;
  progress?: number;
  markClassName?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % messages.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [messages.length, intervalMs]);

  return (
    <div className={cn("ink-loader", className)} role="status" aria-live="polite">
      <span className={cn("ink-loader-mark", markClassName)} aria-hidden="true">
        <svg className="ink-loader-logo" viewBox="-8 -20 214 307" aria-hidden="true">
          <path
            className="ink-loader-trace-base"
            d="M 177 48 A 78 78 0 1 0 177 126 L 177 218"
            pathLength="1"
          />
          <path
            className="ink-loader-trace"
            d="M 177 48 A 78 78 0 1 0 177 126 L 177 218"
            pathLength="1"
          />
          <circle className="ink-loader-dot-base" cx="177" cy="258" r="17" />
          <circle className="ink-loader-dot" cx="177" cy="258" r="17" />
        </svg>
      </span>
      {progress != null && (
        <div className="ink-loader-progress-wrap">
          <span className="ink-loader-progress">About {Math.round(progress)}%</span>
          <ProgressBar value={progress} label="Loading progress" />
        </div>
      )}
      <p className="label ink-loader-message">{messages[index % messages.length]}</p>
    </div>
  );
}

export function PanelHead({
  title,
  note,
  action,
}: {
  title: string;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel-head flex items-center justify-between gap-3 border-b border-border">
      <div>
        <h2 className="panel-title">{title}</h2>
        {note && <p className="panel-note text-muted-foreground">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("font-mono text-[10px] uppercase text-muted-foreground", className)}>
      {children}
    </span>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export function Stat({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel className="stat-panel p-4">
      <p className="label">{title}</p>
      <div className="mt-2">{children}</div>
    </Panel>
  );
}

export function MiniRows({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="space-y-1.5">
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between text-xs">
          <span className="text-muted-foreground capitalize">{name}</span>
          <span className="font-mono">{value}</span>
        </div>
      ))}
    </div>
  );
}

export function Bars({ bars }: { bars: Array<[string, number]> }) {
  return (
    <div className="space-y-2 pt-1">
      {bars.map(([name, value]) => (
        <div key={name}>
          <div className="mb-1 flex justify-between text-[11px]">
            <span className="capitalize">{name}</span>
            <span className="font-mono">{value.toFixed(2)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-accent-foreground"
              style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mt-5 flex items-center justify-between">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={onPrev}>
        ← Previous
      </Button>
      <span className="font-mono text-xs text-muted-foreground">
        {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={onNext}>
        Next →
      </Button>
    </div>
  );
}
