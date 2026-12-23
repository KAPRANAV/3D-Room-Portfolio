import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while rendering the portfolio.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portfolio runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#12110f] text-[#f5f2eb] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-white/5 p-6 space-y-4 text-center">
            <h1 className="text-lg font-semibold">Something went wrong</h1>
            <p className="text-sm text-[#c7c0b4] leading-relaxed">
              The 3D portfolio encountered a rendering error (for example, WebGL may be disabled or unavailable on this device).
            </p>
            {this.state.message && (
              <p className="text-xs font-mono text-[#a39b8e] bg-black/30 rounded p-2 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#e9c48c] hover:bg-[#f0d1a0] text-[#171411] text-sm font-semibold cursor-pointer"
            >
              Reload Portfolio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
