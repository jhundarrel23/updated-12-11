class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h1>
            <p className="text-gray-600 mb-4">We're sorry, but something unexpected happened.</p>
            <button onClick={() => window.location.reload()} className="btn-primary">
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  try {
    const [stats] = React.useState({
      totalItems: 1247,
      lowStock: 23,
      expiringItems: 15,
      totalValue: 284567.50
    });

    return (
      <div className="min-h-screen bg-[var(--neutral-bg)]" data-name="app" data-file="app.js">
        <Header />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatsCard 
              title="Total Items" 
              value={stats.totalItems} 
              icon="package"
              color="blue"
            />
            <StatsCard 
              title="Low Stock Alert" 
              value={stats.lowStock} 
              icon="alert-triangle"
              color="yellow"
            />
            <StatsCard 
              title="Expiring Soon" 
              value={stats.expiringItems} 
              icon="clock"
              color="red"
            />
            <StatsCard 
              title="Total Value" 
              value={`$${stats.totalValue.toLocaleString()}`} 
              icon="dollar-sign"
              color="green"
            />
          </div>

          <QuickActions />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
            <RecentActivity />
            <div className="space-y-6">
              <LowStockAlert />
              <ExpiringItems />
            </div>
          </div>
        </main>
      </div>
    );
  } catch (error) {
    console.error('App component error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);