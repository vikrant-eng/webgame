import React from 'react';

type AppErrorBoundaryState = {
  hasError: boolean;
  message: string;
};

export class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Client startup failed.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App render failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="startup-fallback">
          <div className="startup-card">
            <h1>Client failed to start</h1>
            <p>{this.state.message}</p>
            <p>Open the browser console to inspect the exact runtime error.</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
