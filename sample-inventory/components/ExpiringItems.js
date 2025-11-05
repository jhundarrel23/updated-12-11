function ExpiringItems() {
  try {
    const expiringItems = [
      { name: 'Antibiotics Batch #A123', expiryDate: '2025-11-15', daysLeft: 15 },
      { name: 'Vaccines Batch #V456', expiryDate: '2025-11-20', daysLeft: 20 },
      { name: 'IV Solutions Batch #IV789', expiryDate: '2025-11-10', daysLeft: 10 }
    ];

    return (
      <div className="card" data-name="expiring-items" data-file="components/ExpiringItems.js">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Expiring Soon</h2>
          <span className="badge badge-danger">{expiringItems.length} items</span>
        </div>
        <div className="space-y-3">
          {expiringItems.map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-600">Expires: {item.expiryDate}</p>
              </div>
              <span className="text-xs font-medium text-red-700">{item.daysLeft} days</span>
            </div>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error('ExpiringItems component error:', error);
    return null;
  }
}