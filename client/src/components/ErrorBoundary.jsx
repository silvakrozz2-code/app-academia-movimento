import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Erro na interface:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="boot-screen">
          <div className="error-fallback">
            <i className="ti ti-alert-triangle" />
            <h2>Algo deu errado</h2>
            <p>Tente recarregar a página. Se o problema continuar, volte mais tarde.</p>
            <button className="btn-primary" onClick={() => window.location.reload()}>
              <i className="ti ti-refresh" /> Recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
