function Navigation() {
  try {
    const currentPath = window.location.pathname;
    const isActive = (path) => currentPath.includes(path);

    return (
      <nav className="flex items-center space-x-1" data-name="navigation" data-file="components/Navigation.js">
        <a 
          href="index.html" 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            currentPath === '/' || currentPath.includes('index.html') 
              ? 'bg-blue-50 text-[var(--primary-color)]' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Dashboard
        </a>
        <a 
          href="inventory-list.html" 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            isActive('inventory-list.html') 
              ? 'bg-blue-50 text-[var(--primary-color)]' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Inventory List
        </a>
        <a 
          href="distribution-tracking.html" 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            isActive('distribution-tracking.html') 
              ? 'bg-blue-50 text-[var(--primary-color)]' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Distribution Tracking
        </a>
        <a 
          href="damaged-items.html" 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            isActive('damaged-items.html') 
              ? 'bg-blue-50 text-[var(--primary-color)]' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Damaged Items
        </a>
        <a 
          href="reports.html" 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            isActive('reports.html') 
              ? 'bg-blue-50 text-[var(--primary-color)]' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Reports
        </a>
      </nav>
    );
  } catch (error) {
    console.error('Navigation component error:', error);
    return null;
  }
}