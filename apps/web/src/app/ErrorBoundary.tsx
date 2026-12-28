import { Component, type ReactNode } from 'react';

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(_error: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main role="alert">
          <h1>Something went wrong</h1>
          <p>An unexpected error occurred. Reload the page to try again.</p>
        </main>
      );
    }

    return this.props.children;
  }
}
