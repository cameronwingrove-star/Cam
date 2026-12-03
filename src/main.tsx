import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register Service Worker for Mobile PWA & WebAPK native minting (with automatic update check)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch((err) => {
        console.warn('SW registration skipped:', err);
      });
  });
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected runtime state error',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Synergy System Root Error Boundary caught error:', error, errorInfo);
  }

  handleRepairAndReload = async () => {
    try {
      localStorage.removeItem('synergy_system_v12');
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: '#02040a',
            color: '#f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: 'monospace',
          }}
        >
          <div
            style={{
              maxWidth: '480px',
              width: '100%',
              backgroundColor: '#0f172a',
              border: '2px solid #06b6d4',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            <div style={{ color: '#22d3ee', fontWeight: 800, fontSize: '16px', marginBottom: '8px' }}>
              ⚡ Synergy System TELEMETRY STATE RECOVERY
            </div>
            <p style={{ color: '#94a3b8', fontSize: '12px', lineHeight: 1.5, marginBottom: '16px' }}>
              Detected a cached state mismatch from an earlier version ({this.state.errorMessage}).
            </p>
            <button
              type="button"
              onClick={this.handleRepairAndReload}
              style={{
                backgroundColor: '#10b981',
                color: '#000',
                fontWeight: 900,
                fontSize: '12px',
                padding: '12px 20px',
                borderRadius: '12px',
                border: 'none',
                cursor: 'pointer',
                width: '100%',
                textTransform: 'uppercase',
              }}
            >
              Repair Cached State & Launch Synergy System
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
