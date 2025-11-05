class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <button onClick={() => window.location.reload()} className="btn-primary">
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function DamagedItemsApp() {
  try {
    return (
      <div className="min-h-screen bg-[var(--neutral-bg)]">
        <Header />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Damaged Items</h2>
            <p className="text-sm text-gray-500 mt-1">Track and manage damaged inventory</p>
          </div>

          <DamagedItemsList />
        </main>
      </div>
    );
  } catch (error) {
    console.error('DamagedItemsApp error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <DamagedItemsApp />
  </ErrorBoundary>
);