function ItemTrackingDetails({ selectedItem, setSelectedItem }) {
  try {
    const items = [
      { 
        id: 1, 
        name: 'Paracetamol 500mg',
        code: 'MED-001',
        batchNumber: 'B2024-001',
        totalDistributed: 250,
        unit: 'boxes',
        location: 'Warehouse A'
      },
      { 
        id: 2, 
        name: 'Surgical Masks',
        code: 'MED-002',
        batchNumber: 'B2024-005',
        totalDistributed: 150,
        unit: 'pieces',
        location: 'Warehouse B'
      }
    ];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Item</h3>
          <div className="space-y-3">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className={`w-full text-left p-4 rounded-lg border transition-all ${
                  selectedItem?.id === item.id
                    ? 'border-[var(--primary-color)] bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className="font-medium text-gray-900">{item.name}</p>
                <p className="text-sm text-gray-600">{item.code} - Batch {item.batchNumber}</p>
                <p className="text-xs text-gray-500 mt-1">{item.totalDistributed} {item.unit} distributed</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selectedItem ? (
            <>
              <StockFlowDiagram item={selectedItem} />
              <DistributionTimeline item={selectedItem} />
            </>
          ) : (
            <div className="card flex items-center justify-center h-64">
              <p className="text-gray-500">Select an item to view distribution tracking</p>
            </div>
          )}
        </div>
      </div>
    );
  } catch (error) {
    console.error('ItemTrackingDetails error:', error);
    return null;
  }
}