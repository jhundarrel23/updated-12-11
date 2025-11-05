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

function DistributionTrackingApp() {
  try {
    const [selectedItem, setSelectedItem] = React.useState(null);

    return (
      <div className="min-h-screen bg-[var(--neutral-bg)]">
        <Header />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Distribution Tracking</h2>
            <p className="text-sm text-gray-500 mt-1">Track inventory items across subsidy programs</p>
          </div>

          <ItemTrackingDetails 
            selectedItem={selectedItem}
            setSelectedItem={setSelectedItem}
          />
        </main>
      </div>
    );
  } catch (error) {
    console.error('DistributionTrackingApp error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <DistributionTrackingApp />
  </ErrorBoundary>
);