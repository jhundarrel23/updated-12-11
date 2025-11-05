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
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    const [alert, setAlert] = React.useState(null);

    const handleCreateProgram = (programData) => {
      console.log('Program created:', programData);
      setAlert({ type: 'success', message: 'Subsidy program created successfully!' });
      setIsModalOpen(false);
      setTimeout(() => setAlert(null), 3000);
    };

    return (
      <div className="min-h-screen" data-name="app" data-file="app.js">
        <Header />
        
        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-[var(--text-primary)]">Subsidy Programs</h1>
              <p className="text-[var(--text-secondary)] mt-1">Create and manage subsidy programs for beneficiaries</p>
            </div>
            <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
              <div className="icon-plus text-xl"></div>
              Create New Program
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="card">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <div className="icon-package text-xl text-[var(--primary-color)]"></div>
                </div>
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">Total Programs</p>
                  <p className="text-2xl font-bold">0</p>
                </div>
              </div>
            </div>
            
            <div className="card">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <div className="icon-users text-xl text-[var(--success-color)]"></div>
                </div>
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">Beneficiaries</p>
                  <p className="text-2xl font-bold">5</p>
                </div>
              </div>
            </div>
            
            <div className="card">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
                  <div className="icon-box text-xl text-[var(--secondary-color)]"></div>
                </div>
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">Available Items</p>
                  <p className="text-2xl font-bold">2</p>
                </div>
              </div>
            </div>
          </div>
        </main>

        {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
        
        <CreateProgramModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreateProgram}
        />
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