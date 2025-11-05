function DistributionTimeline({ item }) {
  try {
    const distributions = [
      {
        programId: 1,
        programName: 'Medical Assistance Program - Barangay Luna',
        quantity: 100,
        status: 'distributed',
        distributedAt: '2025-10-28 10:30 AM',
        distributedBy: 'Maria Santos',
        beneficiaryCount: 50,
        location: 'Warehouse A → Barangay Luna',
        attempts: 1,
        remarks: 'Successfully distributed to all beneficiaries'
      },
      {
        programId: 2,
        programName: 'Emergency Relief - Barangay Sol',
        quantity: 80,
        status: 'out_for_delivery',
        scheduledAt: '2025-10-30 09:00 AM',
        distributedBy: 'Juan Cruz',
        beneficiaryCount: 40,
        location: 'Warehouse A → Barangay Sol',
        attempts: 1,
        remarks: 'In transit'
      },
      {
        programId: 3,
        programName: 'Health Program - Barangay Star',
        quantity: 70,
        status: 'pending',
        scheduledAt: '2025-11-01 02:00 PM',
        location: 'Warehouse A',
        beneficiaryCount: 35,
        attempts: 0,
        remarks: 'Awaiting dispatch'
      }
    ];

    const statusConfig = {
      distributed: { label: 'Distributed', color: 'bg-green-100 text-green-700', icon: 'check-circle' },
      out_for_delivery: { label: 'Out for Delivery', color: 'bg-blue-100 text-blue-700', icon: 'truck' },
      pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: 'clock' },
      failed: { label: 'Failed', color: 'bg-red-100 text-red-700', icon: 'x-circle' }
    };

    return (
      <div className="card">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900">{item.name}</h3>
          <p className="text-sm text-gray-600">Batch: {item.batchNumber} | Location: {item.location}</p>
        </div>

        <div className="space-y-4">
          {distributions.map((dist, index) => {
            const config = statusConfig[dist.status];
            return (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{dist.programName}</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      <span className="icon-map-pin text-sm"></span> {dist.location}
                    </p>
                  </div>
                  <span className={`badge ${config.color} flex items-center space-x-1`}>
                    <div className={`icon-${config.icon} text-xs`}></div>
                    <span>{config.label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-gray-500">Quantity</p>
                    <p className="text-sm font-medium text-gray-900">{dist.quantity} {item.unit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Beneficiaries</p>
                    <p className="text-sm font-medium text-gray-900">{dist.beneficiaryCount} people</p>
                  </div>
                </div>

                {dist.distributedAt && (
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="icon-calendar text-sm"></span> {dist.distributedAt}
                  </div>
                )}

                {dist.distributedBy && (
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="icon-user text-sm"></span> By: {dist.distributedBy}
                  </div>
                )}

                {dist.remarks && (
                  <div className="text-sm text-gray-500 italic mt-2 pt-2 border-t border-gray-100">
                    {dist.remarks}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  } catch (error) {
    console.error('DistributionTimeline error:', error);
    return null;
  }
}