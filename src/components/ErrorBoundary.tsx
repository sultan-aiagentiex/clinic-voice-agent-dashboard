import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Error Boundary component to catch and handle React errors gracefully
 * Prevents the entire app from crashing when a component throws an error
 */
class ErrorBoundaryClass extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    // Log error to monitoring service in production
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <ErrorBoundaryFallback error={this.state.error} onRetry={this.handleRetry} />;
    }

    return this.props.children;
  }
}

// Fallback component that can use hooks
interface ErrorBoundaryFallbackProps {
  error: Error | null;
  onRetry: () => void;
}

const ErrorBoundaryFallback: React.FC<ErrorBoundaryFallbackProps> = ({ error, onRetry }) => {
  const { t } = useTranslation();

  return (
    <div role="alert" className="max-w-prose px-4 py-10">
      <h2 className="text-lg font-semibold">{t("errorBoundary.title")}</h2>
      <p className="mt-1 text-muted-foreground">{t("errorBoundary.help")}</p>
      {process.env.NODE_ENV === "development" && error && (
        <pre className="mt-4 overflow-x-auto rounded-md bg-muted p-3 text-xs text-destructive">{error.message}</pre>
      )}
      <div className="mt-5 flex gap-2">
        <Button onClick={onRetry}>{t("common.tryAgain")}</Button>
        <Button variant="outline" onClick={() => window.location.reload()}>{t("errorBoundary.reload")}</Button>
      </div>
    </div>
  );
};

// Wrapper to make the error boundary work with translation
const ErrorBoundary = (props: Props) => (
  <ErrorBoundaryClass {...props} />
);

export { ErrorBoundary };
