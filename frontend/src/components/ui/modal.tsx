import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button.tsx";
import { cn } from "../../lib/utils.ts";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focusableWithin(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name for the dialog. */
  label: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
  header?: ReactNode;
  footer?: ReactNode;
  /** Rendered in the header, before the close button. */
  headerNote?: ReactNode;
  /** Element that should receive focus on open. Defaults to the first focusable child. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  onCloseDisabled?: boolean;
  role?: "dialog" | "alertdialog";
}

/**
 * Accessible modal: Escape closes, Tab is trapped inside, focus moves in on
 * open and is restored to whatever was focused before, and the backdrop is
 * clickable. Every overlay in the app should use this rather than a plain
 * `window.confirm`, so keyboard and screen-reader users get the same behaviour.
 */
export function Modal({
  open,
  onClose,
  label,
  description,
  children,
  className,
  header,
  footer,
  headerNote,
  initialFocusRef,
  onCloseDisabled = false,
  role = "dialog",
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const titleId = `${generatedId}-title`;
  const descriptionId = description ? `${generatedId}-description` : undefined;
  // Origin-aware entrance: the panel grows from the control that opened it.
  const [origin, setOrigin] = useState<string | undefined>(undefined);
  // Entrance wind-back + overshoot is a CSS animation (`.modal-enter`) so a
  // background tab throttling a timer can never leave the dialog invisible.

  useLayoutEffect(() => {
    if (!open) {
      setOrigin(undefined);
      return;
    }
    const trigger = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    if (!trigger || !panel || trigger === panel || !document.contains(trigger)) return;
    const pr = panel.getBoundingClientRect();
    const tr = trigger.getBoundingClientRect();
    if (!pr.width || !pr.height || (!tr.width && !tr.height)) return;
    const clampPct = (v: number) => Math.min(100, Math.max(0, v));
    const x = clampPct(((tr.left + tr.width / 2 - pr.left) / pr.width) * 100);
    const y = clampPct(((tr.top + tr.height / 2 - pr.top) / pr.height) * 100);
    setOrigin(`${x}% ${y}%`);
  }, [open]);

  // Callbacks are read through a ref so focus handling only re-runs on open/close.
  const latest = useRef({ onClose, initialFocusRef, onCloseDisabled });

  useEffect(() => {
    latest.current = { onClose, initialFocusRef, onCloseDisabled };
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      const target =
        latest.current.initialFocusRef?.current ?? focusableWithin(panelRef.current)[0] ?? panelRef.current;
      target?.focus();
    }, 0);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (!latest.current.onCloseDisabled) latest.current.onClose();        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableWithin(panelRef.current);
      const panel = panelRef.current;
      if (items.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = panel != null && active != null && panel.contains(active);
      if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        last.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, onCloseDisabled]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="absolute inset-0 bg-foreground/25 backdrop-blur-[2px] animate-in fade-in-0"
        aria-hidden
        onClick={onCloseDisabled ? undefined : onClose}
      />
      <div className="relative flex min-h-full items-center justify-center p-4 [perspective:900px]">
        <div
          ref={panelRef}
          role={role}
          aria-modal="true"
          aria-label={header ? undefined : label}
          aria-labelledby={header ? titleId : undefined}
          aria-describedby={descriptionId}
          tabIndex={-1}
          style={{
            transformOrigin: origin,
            // Inline shadow: the unlayered .panel box-shadow beats Tailwind's layered shadow utilities.
            boxShadow: "0 24px 64px -12px rgb(0 0 0 / 0.35), 0 4px 16px rgb(0 0 0 / 0.12)",
          }}
          className={cn("panel modal-enter flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden", className)}
        >
          {header && (
            <header className="modal-header flex shrink-0 items-center justify-between gap-3 border-b border-border">
              <div className="min-w-0">
                <h2 id={titleId} className="modal-title">
                  {header}
                </h2>
                {headerNote && <p className="modal-note text-muted-foreground">{headerNote}</p>}
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Close ${label.toLowerCase()}`}
                disabled={onCloseDisabled}
                onClick={onClose}
                className="shrink-0"
              >
                <X />
              </Button>
            </header>
          )}
          {description && <span id={descriptionId} className="sr-only">{description}</span>}
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="modal-footer flex shrink-0 gap-2 border-t border-border">{footer}</div>}
        </div>
      </div>
    </div>,
    document.body
  );
}

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
}

const HOLD_MS = 650;

/**
 * Hold-to-confirm for destructive actions: press and hold to fill the
 * button; releasing early cancels. Pointer, touch, and keyboard (hold
 * Enter/Space) all work, and the activating click is suppressed unless the
 * hold completed, so a quick tap can never fire it.
 */
function HoldToConfirmButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const done = useRef(false);

  const clearTimer = () => {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const start = () => {
    if (done.current || timer.current != null) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      done.current = true;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };
  const cancel = () => {
    clearTimer();
    setHolding(false);
  };
  useEffect(() => clearTimer, []);

  const shown = label.length <= 30 ? `Hold to ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label;

  return (
    <Button
      variant="destructive"
      className="touch-none select-none overflow-hidden"
      aria-label={`Hold to confirm: ${label}`}
      title="Press and hold to confirm"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") cancel();
      }}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (!done.current) e.preventDefault();
      }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-white/30"
        style={{
          width: holding ? "100%" : "0%",
          transition: holding ? `width ${HOLD_MS}ms linear` : "width 120ms ease-out",
        }}
      />
      <span className="relative">{shown}</span>
    </Button>
  );
}

/** Renders one dialog at a time from `useConfirm()` calls anywhere below it. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (options) => new Promise<boolean>((resolve) => setPending({ options, resolve })),
    []
  );

  const settle = useCallback(
    (value: boolean) => {
      setPending((current) => {
        current?.resolve(value);
        return null;
      });
    },
    []
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <Modal
          open
          onClose={() => settle(false)}
          label={pending.options.title}
          className="max-w-md"
          header={pending.options.title}
          footer={
            <>
              <Button variant="outline" onClick={() => settle(false)}>
                {pending.options.cancelLabel ?? "Cancel"}
              </Button>
              {pending.options.destructive ? (
                <HoldToConfirmButton
                  label={pending.options.confirmLabel ?? "Confirm"}
                  onConfirm={() => settle(true)}
                />
              ) : (
                <Button onClick={() => settle(true)}>
                  {pending.options.confirmLabel ?? "Confirm"}
                </Button>
              )}
            </>
          }
        >
          {pending.options.description && (
            <div className="px-5 py-4 text-sm text-muted-foreground">
              {pending.options.description}
            </div>
          )}
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used inside a <ConfirmProvider>");
  return confirm;
}
