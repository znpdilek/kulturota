import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * Uygulama genelinde yakalanmayan render hatalarında kullanıcıya
 * beyaz ekran yerine anlamlı bir hata ekranı gösterir.
 * (React'te bir bileşen render sırasında hata fırlatırsa ve ErrorBoundary
 * yoksa, React tüm ağacı söker → "beyaz ekran" tam olarak budur.)
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Geliştirme sırasında konsoldan kök nedeni görebilmek için
    console.error('ErrorBoundary yakaladı:', error, info?.componentStack);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 bg-cream">
        <div className="w-full max-w-md bg-sand p-10 rounded-organic shadow-card border border-stone-200 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-rose-rug/10 rounded-full mb-6">
            <AlertTriangle className="text-rose-rug" size={32} />
          </div>
          <h1 className="font-display text-2xl text-sienna mb-3">Bir şeyler ters gitti</h1>
          <p className="font-body text-stone-600 mb-6 leading-relaxed">
            Beklenmeyen bir hata oluştu. Sayfayı yenilemeyi deneyebilir veya ana
            sayfaya dönebilirsiniz.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 bg-sienna text-white px-5 py-2.5 rounded-organic font-ui font-semibold hover:bg-amber transition-all"
            >
              <RefreshCw size={16} /> Sayfayı Yenile
            </button>
            <button
              onClick={this.handleGoHome}
              className="inline-flex items-center justify-center gap-2 bg-white border border-stone-200 text-stone-700 px-5 py-2.5 rounded-organic font-ui font-semibold hover:border-amber transition-all"
            >
              <Home size={16} /> Ana Sayfa
            </button>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <pre className="mt-6 text-left text-xs text-rose-rug bg-white p-3 rounded-card border border-stone-200 overflow-auto max-h-40">
              {String(this.state.error?.stack || this.state.error)}
            </pre>
          )}
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
