import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

/** If anything throws while the app draws, show a way out instead of a blank page. */
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash">
        <h1 className="display">Something broke.</h1>
        <p>Sorry, this page hit a problem. Your wallet is fine.</p>
        {/* Back to the start page, without the ?w= link that may have caused it. */}
        <button type="button" className="crash-btn" autoFocus onClick={() => location.assign(location.pathname)}>
          Start over
        </button>
      </main>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
