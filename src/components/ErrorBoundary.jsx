import React from 'react';

const FAILSAFE_URL = 'https://drjibo.vercel.app/';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Dr. Jibo recovered from UI error:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div style={{ minHeight: '70dvh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
        <div className="empty-card" style={{ maxWidth: 460 }}>
          <h1 style={{ fontSize: '1.45rem' }}>Something went wrong</h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
            Dr. Jibo caught the issue safely so the app doesn’t crash. Reload this screen or open our backup web app.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.href = '/';
              }}
            >
              Reload App
            </button>
            <a href={FAILSAFE_URL} className="btn btn-secondary">
              Open Backup Site
            </a>
          </div>
        </div>
      </div>
    );
  }
}
