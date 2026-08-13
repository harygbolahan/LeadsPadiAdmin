import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  handleReload = () => {
    window.location.href = '/admin/dashboard';
  };

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
          <div className="flex flex-col items-center text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-6">
              <AlertTriangle className="w-7 h-7 text-destructive" />
            </div>

            <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              An unexpected error occurred while rendering this page.
            </p>
            {this.state.error.message && (
              <p className="text-xs text-muted-foreground/70 font-mono bg-muted rounded-lg px-3 py-2 mb-6 break-all">
                {this.state.error.message}
              </p>
            )}

            <div className="flex items-center gap-3 mt-4">
              <Button variant="outline" onClick={this.handleReset}>
                <RotateCcw className="size-4" />
                Try again
              </Button>
              <Button onClick={this.handleReload}>
                <Home className="size-4" />
                Back to dashboard
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
