function LowStockAlert() {
  try {
    const lowStockItems = [
      { name: 'Paracetamol 500mg', current: 45, minimum: 100, unit: 'boxes' },
      { name: 'Surgical Gloves', current: 120, minimum: 200, unit: 'pairs' },
      { name: 'Face Masks', current: 300, minimum: 500, unit: 'pieces' }
    ];

    return (
      <div className="card" data-name="low-stock-alert" data-file="components/LowStockAlert.js">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Low Stock Alert</h2>
          <span className="badge badge-warning">{lowStockItems.length} items</span>
        </div>
        <div className="space-y-3">
          {lowStockItems.map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-600">{item.current} {item.unit} remaining</p>
              </div>
              <div className="icon-alert-triangle text-lg text-yellow-600"></div>
            </div>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error('LowStockAlert component error:', error);
    return null;
  }
}