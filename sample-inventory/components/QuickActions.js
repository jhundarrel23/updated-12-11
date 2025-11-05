function QuickActions() {
  try {
    const actions = [
      { icon: 'package-plus', label: 'Stock In', color: 'blue' },
      { icon: 'package-minus', label: 'Stock Out', color: 'red' },
      { icon: 'truck', label: 'Distribution', color: 'purple' },
      { icon: 'file-text', label: 'View Reports', color: 'green' }
    ];

    return (
      <div className="card" data-name="quick-actions" data-file="components/QuickActions.js">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {actions.map((action, index) => (
            <button 
              key={index}
              className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary-color)] hover:bg-blue-50 transition-all group"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 mx-auto bg-gray-100 group-hover:bg-[var(--primary-color)] transition-colors`}>
                <div className={`icon-${action.icon} text-xl text-gray-600 group-hover:text-white`}></div>
              </div>
              <p className="text-sm font-medium text-gray-700 text-center">{action.label}</p>
            </button>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error('QuickActions component error:', error);
    return null;
  }
}