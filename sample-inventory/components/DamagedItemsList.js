function DamagedItemsList() {
  try {
    const damagedItems = [
      {
        id: 1,
        itemName: 'Paracetamol 500mg',
        itemCode: 'MED-001',
        batchNumber: 'B2024-001',
        damagedQuantity: 25,
        unit: 'boxes',
        damageType: 'physical',
        damageReason: 'Water damage during storage',
        reportedBy: 'John Doe',
        reportedAt: '2025-10-28 02:30 PM',
        status: 'pending',
        hasPhotos: true
      },
      {
        id: 2,
        itemName: 'Surgical Masks',
        itemCode: 'MED-002',
        batchNumber: 'B2024-005',
        damagedQuantity: 50,
        unit: 'pieces',
        damageType: 'packaging',
        damageReason: 'Torn packaging during transport',
        reportedBy: 'Maria Santos',
        reportedAt: '2025-10-29 10:15 AM',
        status: 'resolved',
        hasPhotos: true
      }
    ];

    const statusConfig = {
      pending: { label: 'Pending Review', color: 'bg-yellow-100 text-yellow-700' },
      resolved: { label: 'Resolved', color: 'bg-green-100 text-green-700' },
      disposed: { label: 'Disposed', color: 'bg-gray-100 text-gray-700' }
    };

    const damageTypeLabels = {
      physical: 'Physical Damage',
      expired: 'Expired',
      contaminated: 'Contaminated',
      packaging: 'Packaging Issue',
      other: 'Other'
    };

    return (
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Item</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Batch</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantity</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Damage Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Reported By</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {damagedItems.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <p className="text-sm font-medium text-gray-900">{item.itemName}</p>
                    <p className="text-xs text-gray-600">{item.itemCode}</p>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">{item.batchNumber}</td>
                  <td className="py-3 px-4 text-sm text-right text-red-600 font-medium">
                    {item.damagedQuantity} {item.unit}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">{damageTypeLabels[item.damageType]}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">{item.reportedBy}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">{item.reportedAt}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`badge ${statusConfig[item.status].color}`}>
                      {statusConfig[item.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  } catch (error) {
    console.error('DamagedItemsList error:', error);
    return null;
  }
}