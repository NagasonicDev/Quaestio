import { Component, type ReactNode } from "react";
import { Button } from "./ui/button.tsx";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render crashes so a bad question or stored value cannot blank the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="mx-auto mt-16 max-w-xl space-y-4 rounded-lg border border-border bg-surface p-6">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          Your courses are still saved on this device. Reload the page to continue. If it keeps
          happening, export a backup from Settings before changing anything.
        </p>
        <pre className="max-h-40 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
          {error.message}
        </pre>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    );
  }
}
