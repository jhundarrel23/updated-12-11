function BatchDetailsModal({ item, onClose }) {
  try {
    if (!item) return null;

    const batches = [
      { batchNumber: 'B2024-001', quantity: 150, location: 'Warehouse A', expiryDate: '2025-12-15', status: 'Active' },
      { batchNumber: 'B2024-002', quantity: 200, location: 'Warehouse B', expiryDate: '2026-01-20', status: 'Active' },
      { batchNumber: 'B2023-089', quantity: 100, location: 'Warehouse A', expiryDate: '2025-11-10', status: 'Expiring Soon' }
    ];

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{item.name}</h2>
                <p className="text-sm text-gray-500 mt-1">Code: {item.code}</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                <div className="icon-x text-xl text-gray-600"></div>
              </button>
            </div>
          </div>

          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Details</h3>
            <div className="space-y-3">
              {batches.map((batch, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-medium text-gray-900">{batch.batchNumber}</p>
                      <p className="text-sm text-gray-600">Location: {batch.location}</p>
                    </div>
                    <span className={`badge ${batch.status === 'Expiring Soon' ? 'badge-warning' : 'badge-success'}`}>
                      {batch.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Quantity</p>
                      <p className="font-medium text-gray-900">{batch.quantity} {item.unit}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Expiry Date</p>
                      <p className="font-medium text-gray-900">{batch.expiryDate}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('BatchDetailsModal error:', error);
    return null;
  }
}