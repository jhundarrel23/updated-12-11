function Header() {
  try {
    return (
      <header className="bg-white border-b border-gray-200" data-name="header" data-file="components/Header.js">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[var(--secondary-color)] bg-opacity-10">
                <div className="icon-package text-xl text-[var(--primary-color)]"></div>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Inventory Management</h1>
                <p className="text-xs text-gray-500">Track, manage & optimize</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              <Navigation />
              <div className="flex items-center space-x-4 border-l border-gray-200 pl-6">
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <div className="icon-bell text-xl text-gray-600"></div>
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <div className="icon-settings text-xl text-gray-600"></div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
    );
  } catch (error) {
    console.error('Header component error:', error);
    return null;
  }
}