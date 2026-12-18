import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed && parsed.error) {
          friendlyMessage = `Database request error (${parsed.path || 'unknown'}): ${parsed.error}`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#FBF8F3] text-[#1B1410] flex items-center justify-center p-6">
          <div className="max-w-lg w-full studio-card rounded-2xl p-8 text-center">
            <p className="text-xs tracking-wider text-[#5C4E45] mb-3">Application Notice</p>
            <h1 className="font-display text-3xl font-semibold mb-3">Unable to complete request</h1>
            <p className="text-sm text-[#5C4E45] mb-6 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-sm font-medium hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors whitespace-nowrap"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
