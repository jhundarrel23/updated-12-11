function ItemOverviewModal({ item, onClose }) {
  try {
    if (!item) return null;

    const [selectedBatch, setSelectedBatch] = React.useState(null);

    const batches = [
      { 
        batchNumber: 'B2024-001', 
        quantity: 150, 
        location: 'Warehouse A', 
        expiryDate: '2025-12-15', 
        status: 'Active',
        images: ['https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400', 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400'],
        documents: 2
      },
      { 
        batchNumber: 'B2024-002', 
        quantity: 200, 
        location: 'Warehouse B', 
        expiryDate: '2026-01-20', 
        status: 'Active',
        images: ['https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=400'],
        documents: 1
      },
      { 
        batchNumber: 'B2023-089', 
        quantity: 100, 
        location: 'Warehouse A', 
        expiryDate: '2025-11-10', 
        status: 'Expiring Soon',
        images: [],
        documents: 0
      }
    ];

    const totalQuantity = batches.reduce((sum, batch) => sum + batch.quantity, 0);
    const totalBatches = batches.length;
    const activeBatches = batches.filter(b => b.status === 'Active').length;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{item.name}</h2>
                <p className="text-sm text-gray-600 mt-1">Code: {item.code} • Category: {item.category}</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                <div className="icon-x text-xl text-gray-600"></div>
              </button>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-100">
                    <div className="icon-package text-lg text-blue-600"></div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Total Quantity</p>
                    <p className="text-lg font-bold text-gray-900">{totalQuantity} {item.unit}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-green-100">
                    <div className="icon-layers text-lg text-green-600"></div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Total Batches</p>
                    <p className="text-lg font-bold text-gray-900">{totalBatches}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-purple-100">
                    <div className="icon-check-circle text-lg text-purple-600"></div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Active Batches</p>
                    <p className="text-lg font-bold text-gray-900">{activeBatches}</p>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-amber-100">
                    <div className="icon-dollar-sign text-lg text-amber-600"></div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Total Value</p>
                    <p className="text-lg font-bold text-gray-900">${item.value}</p>
                  </div>
                </div>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Details</h3>
            <div className="space-y-3">
              {batches.map((batch, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-medium text-gray-900 text-lg">{batch.batchNumber}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="icon-map-pin text-sm"></span> {batch.location}
                      </p>
                    </div>
                    <span className={`badge ${batch.status === 'Expiring Soon' ? 'badge-warning' : 'badge-success'}`}>
                      {batch.status}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="text-xs text-gray-600">Quantity</p>
                      <p className="font-medium text-gray-900">{batch.quantity} {item.unit}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Expiry Date</p>
                      <p className="font-medium text-gray-900">{batch.expiryDate}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Attachments</p>
                      <p className="font-medium text-gray-900">{batch.images.length} images, {batch.documents} docs</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedBatch(batch)}
                    className="w-full mt-3 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors flex items-center justify-center space-x-2"
                  >
                    <div className="icon-alert-circle text-base"></div>
                    <span className="text-sm font-medium">Report Damage</span>
                  </button>

                  {batch.images.length > 0 && (
                    <div className="border-t border-gray-200 pt-3 mt-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-gray-700">Images</p>
                        <button 
                          onClick={() => setSelectedBatch({...batch, showImages: true})}
                          className="text-sm text-blue-600 hover:text-blue-700 flex items-center space-x-1"
                        >
                          <span>View All</span>
                          <div className="icon-external-link text-xs"></div>
                        </button>
                      </div>
                      <div className="flex space-x-2">
                        {batch.images.slice(0, 3).map((img, imgIndex) => (
                          <img 
                            key={imgIndex}
                            src={img} 
                            alt={`Batch ${batch.batchNumber}`}
                            className="w-20 h-20 object-cover rounded border border-gray-200 cursor-pointer hover:opacity-75"
                            onClick={() => setSelectedBatch({...batch, showImages: true})}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {selectedBatch && selectedBatch.showImages && (
          <BatchImageViewer batch={selectedBatch} onClose={() => setSelectedBatch(null)} />
        )}
        
        {selectedBatch && !selectedBatch.showImages && (
          <DamageReportModal 
            batch={selectedBatch}
            itemName={item.name}
            onClose={() => setSelectedBatch(null)}
            onSubmit={(damageData) => {
              console.log('Damage reported:', damageData);
              setSelectedBatch(null);
            }}
          />
        )}
      </div>
    );
  } catch (error) {
    console.error('ItemOverviewModal error:', error);
    return null;
  }
}