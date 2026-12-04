import { Component } from 'react';

/**
 * Catches unexpected React rendering errors and renders a clean recovery UI.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#EFF6FF] p-6 text-slate-900">
          <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-6 shadow-xl shadow-sky-950/10">
            <h1 className="font-display text-lg font-bold text-rose-600">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {this.state.error?.message || 'An unexpected UI error occurred.'}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
