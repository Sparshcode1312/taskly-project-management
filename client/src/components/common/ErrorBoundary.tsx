import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error captured by fallback boundary; avoid leaking internals in production UI.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Something went wrong</h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            An unexpected rendering error occurred. Try reloading the view or returning to the dashboard.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={this.handleReset}>
              <RotateCcw className="h-4 w-4" />
              <span>Try again</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                window.location.assign('/dashboard');
              }}
            >
              Return to dashboard
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

