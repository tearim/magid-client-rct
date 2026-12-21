import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  // Fetches the current scene again (a new scene mounts a new boundary: App keys it by the scene).
  onRetry: () => void;
  busy?: boolean;
  className?: string;
}

interface State {
  error: Error | null;
}

// Catches an exception while the story renders, or in one of its effects, so that it doesn't unmount the whole app:
// the scene gives way to an error line, and everything outside it (the header, toasts) stays usable.
export class StoryErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[magid] the scene could not be shown', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className={['magid-story-error', this.props.className].filter(Boolean).join(' ')} role="alert">
        <p>This scene could not be shown{error.message ? `: ${error.message}` : '.'}</p>
        <button className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral" disabled={this.props.busy}
                onClick={this.props.onRetry}>
          Show the scene again
        </button>
      </div>
    );
  }
}
