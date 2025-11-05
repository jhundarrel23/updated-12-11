function StockFlowDiagram({ item }) {
  try {
    const flowStages = [
      {
        stage: 'Stock In',
        quantity: 500,
        date: '2025-10-20',
        icon: 'package-plus',
        color: 'blue',
        location: 'Warehouse A',
        user: 'Supplier: ABC Medical'
      },
      {
        stage: 'Current Stock',
        quantity: 250,
        icon: 'package',
        color: 'green',
        location: 'Warehouse A'
      },
      {
        stage: 'Distribution',
        quantity: 250,
        date: '2025-10-28',
        icon: 'truck',
        color: 'purple',
        programs: 3,
        beneficiaries: 125
      }
    ];

    const transactions = [
      {
        type: 'stock_in',
        quantity: 500,
        date: '2025-10-20 08:30 AM',
        from: 'ABC Medical Supplier',
        to: 'Warehouse A',
        user: 'John Doe',
        reference: 'PO-2024-001'
      },
      {
        type: 'distribution',
        quantity: 100,
        date: '2025-10-28 10:30 AM',
        from: 'Warehouse A',
        to: 'Barangay Luna',
        user: 'Maria Santos',
        program: 'Medical Assistance Program',
        beneficiaries: 50
      },
      {
        type: 'distribution',
        quantity: 80,
        date: '2025-10-29 02:00 PM',
        from: 'Warehouse A',
        to: 'Barangay Sol',
        user: 'Juan Cruz',
        program: 'Emergency Relief',
        beneficiaries: 40
      },
      {
        type: 'distribution',
        quantity: 70,
        date: '2025-10-30 09:00 AM',
        from: 'Warehouse A',
        to: 'Barangay Star',
        user: 'Pedro Reyes',
        program: 'Health Program',
        beneficiaries: 35
      }
    ];

    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Stock Flow Overview</h3>
        
        <div className="grid grid-cols-3 gap-4 mb-8">
          {flowStages.map((stage, index) => (
            <div key={index} className="text-center">
              <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 bg-${stage.color}-100`}>
                <div className={`icon-${stage.icon} text-2xl text-${stage.color}-600`}></div>
              </div>
              <p className="text-sm font-medium text-gray-900 mb-1">{stage.stage}</p>
              <p className="text-lg font-bold text-gray-900">{stage.quantity} {item.unit}</p>
              {stage.location && (
                <p className="text-xs text-gray-500 mt-1">{stage.location}</p>
              )}
              {stage.programs && (
                <p className="text-xs text-gray-500 mt-1">{stage.programs} programs • {stage.beneficiaries} people</p>
              )}
              {index < flowStages.length - 1 && (
                <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-gray-300"></div>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h4 className="text-sm font-semibold text-gray-900 mb-4">Transaction History</h4>
          <div className="space-y-3">
            {transactions.map((txn, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  txn.type === 'stock_in' ? 'bg-blue-100' : 'bg-purple-100'
                }`}>
                  <div className={`icon-${txn.type === 'stock_in' ? 'arrow-down' : 'arrow-right'} text-sm ${
                    txn.type === 'stock_in' ? 'text-blue-600' : 'text-purple-600'
                  }`}></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-medium text-gray-900">
                      {txn.type === 'stock_in' ? 'Stock In' : 'Distribution'}
                      <span className="ml-2 text-gray-600">• {txn.quantity} {item.unit}</span>
                    </p>
                    <span className="text-xs text-gray-500">{txn.date}</span>
                  </div>
                  <p className="text-xs text-gray-600">
                    <span className="icon-arrow-right text-xs"></span> {txn.from} → {txn.to}
                  </p>
                  {txn.program && (
                    <p className="text-xs text-gray-500 mt-1">
                      Program: {txn.program} ({txn.beneficiaries} beneficiaries)
                    </p>
                  )}
                  {txn.reference && (
                    <p className="text-xs text-gray-500 mt-1">Ref: {txn.reference}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">By: {txn.user}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('StockFlowDiagram error:', error);
    return null;
  }
}