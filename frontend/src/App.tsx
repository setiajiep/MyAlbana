import { Component, type ReactNode } from 'react';
import { AppRouter } from './router';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          background: 'var(--background)',
          color: 'var(--text-primary)',
          gap: 14
        }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Halaman perlu dimuat ulang</h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 360 }}>
            Versi aplikasi baru telah tersedia atau terjadi gangguan sementara.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
            style={{ minHeight: 44, padding: '10px 20px' }}
          >
            Muat Ulang Halaman
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  );
}
