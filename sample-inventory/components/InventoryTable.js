function InventoryTable({ searchTerm, categoryFilter, refreshKey }) {
  try {
    const [selectedItem, setSelectedItem] = React.useState(null);
    const [inventoryData, setInventoryData] = React.useState([
      { id: 1, code: 'MED-001', name: 'Paracetamol 500mg', category: 'medical', stock: 450, unit: 'boxes', value: 2250, status: 'In Stock' },
      { id: 2, code: 'MED-002', name: 'Surgical Masks', category: 'medical', stock: 300, unit: 'pieces', value: 600, status: 'Low Stock' },
      { id: 3, code: 'EQP-001', name: 'Blood Pressure Monitor', category: 'equipment', stock: 25, unit: 'units', value: 12500, status: 'In Stock' },
      { id: 4, code: 'MED-003', name: 'Hand Sanitizer', category: 'consumables', stock: 180, unit: 'bottles', value: 1800, status: 'In Stock' },
      { id: 5, code: 'MED-004', name: 'Surgical Gloves', category: 'medical', stock: 120, unit: 'pairs', value: 840, status: 'Low Stock' }
    ]);

    const filteredData = inventoryData.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           item.code.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });

    return (
      <div className="card" data-name="inventory-table" data-file="components/InventoryTable.js">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Code</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Item Name</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Category</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Value</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm text-gray-600">{item.code}</td>
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{item.name}</td>
                  <td className="py-3 px-4 text-sm text-gray-600 capitalize">{item.category}</td>
                  <td className="py-3 px-4 text-sm text-right text-gray-900">{item.stock} {item.unit}</td>
                  <td className="py-3 px-4 text-sm text-right text-gray-900">${item.value}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`badge ${item.status === 'Low Stock' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center space-x-2">
                      <button 
                        onClick={() => setSelectedItem(item)}
                        className="p-1 hover:bg-blue-100 rounded"
                        title="View Complete Overview"
                      >
                        <div className="icon-eye text-base text-blue-600"></div>
                      </button>
                      <button className="p-1 hover:bg-gray-100 rounded" title="Edit Item">
                        <div className="icon-edit text-base text-gray-600"></div>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selectedItem && (
          <ItemOverviewModal 
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
          />
        )}
      </div>
    );
  } catch (error) {
    console.error('InventoryTable error:', error);
    return null;
  }
}