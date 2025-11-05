function ItemBatchAllocator({ selectedBeneficiaries, itemAllocations, onAllocationChange }) {
  try {
    const items = mockItems;
    const beneficiaries = mockBeneficiaries.filter(b => selectedBeneficiaries.includes(b.id));
    const [selectedItems, setSelectedItems] = React.useState([]);

    const toggleItem = (itemId) => {
      if (selectedItems.includes(itemId)) {
        setSelectedItems(selectedItems.filter(id => id !== itemId));
      } else {
        setSelectedItems([...selectedItems, itemId]);
      }
    };

    const addAllocation = (beneficiaryId, itemId, batchId, quantity) => {
      const item = items.find(i => i.id === itemId);
      const newAllocation = {
        beneficiaryId,
        itemId,
        itemName: item.name,
        batchId,
        batchNumber: item.batches.find(b => b.id === batchId).batchNumber,
        quantity: parseFloat(quantity),
        unit: item.unit
      };
      onAllocationChange([...itemAllocations, newAllocation]);
    };

    const autoAllocateAll = (quantities) => {
      const newAllocations = [];
      
      selectedItems.forEach(itemId => {
        const item = items.find(i => i.id === itemId);
        const qty = quantities[itemId];
        if (!qty) return;
        
        beneficiaries.forEach(beneficiary => {
          let remainingQty = parseFloat(qty);
          
          for (const batch of item.batches) {
            if (remainingQty <= 0) break;
            
            const allocatedQty = Math.min(remainingQty, batch.available);
            if (allocatedQty > 0) {
              newAllocations.push({
                beneficiaryId: beneficiary.id,
                itemId: item.id,
                itemName: item.name,
                batchId: batch.id,
                batchNumber: batch.batchNumber,
                quantity: allocatedQty,
                unit: item.unit
              });
              remainingQty -= allocatedQty;
            }
          }
        });
      });
      
      onAllocationChange([...itemAllocations, ...newAllocations]);
    };

    const removeAllocation = (allocationToRemove) => {
      const index = itemAllocations.findIndex(a => 
        a.beneficiaryId === allocationToRemove.beneficiaryId && 
        a.itemId === allocationToRemove.itemId && 
        a.batchId === allocationToRemove.batchId
      );
      if (index !== -1) {
        onAllocationChange(itemAllocations.filter((_, i) => i !== index));
      }
    };

    const clearAll = () => {
      onAllocationChange([]);
    };

    return (
      <div className="space-y-6" data-name="item-batch-allocator" data-file="components/ItemBatchAllocator.js">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Items to Distribute</label>
          <div className="grid grid-cols-2 gap-3">
            {items.map(item => (
              <div
                key={item.id}
                onClick={() => toggleItem(item.id)}
                className={`card cursor-pointer transition-all ${
                  selectedItems.includes(item.id) ? 'border-[var(--primary-color)] bg-blue-50' : 'hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                    selectedItems.includes(item.id) ? 'bg-[var(--primary-color)] border-[var(--primary-color)]' : 'border-gray-300'
                  }`}>
                    {selectedItems.includes(item.id) && <div className="icon-check text-xs text-white"></div>}
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                    <div className="icon-package text-lg text-gray-600"></div>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-600">{item.batches.length} batches • {item.unit}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedItems.length > 0 && (
          <>
            <AutoAllocationSection 
              selectedItems={selectedItems.map(id => items.find(i => i.id === id))}
              onAutoAllocate={autoAllocateAll}
              onClear={clearAll}
            />
            
            <div className="card bg-gray-50">
              <h3 className="font-semibold mb-4">Beneficiary Allocations</h3>
              <div className="space-y-3">
                {beneficiaries.map(beneficiary => (
                  <BeneficiaryMultiItemRow
                    key={beneficiary.id}
                    beneficiary={beneficiary}
                    selectedItems={selectedItems.map(id => items.find(i => i.id === id))}
                    allocations={itemAllocations.filter(a => a.beneficiaryId === beneficiary.id)}
                    onAdd={addAllocation}
                    onRemove={removeAllocation}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        <div className="card">
          <h3 className="font-semibold mb-3">Allocation Summary</h3>
          <p className="text-sm text-gray-600">Total allocations: {itemAllocations.length}</p>
        </div>
      </div>
    );
  } catch (error) {
    console.error('ItemBatchAllocator component error:', error);
    return null;
  }
}

function AutoAllocationSection({ selectedItems, onAutoAllocate, onClear }) {
  const [quantities, setQuantities] = React.useState({});

  const handleAutoAllocate = () => {
    onAutoAllocate(quantities);
    setQuantities({});
  };

  return (
    <div className="card bg-blue-50">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Quick Auto-Allocate</h3>
        <button onClick={onClear} className="btn-secondary text-sm">Clear All</button>
      </div>
      <div className="flex gap-3 items-end">
        {selectedItems.map(item => (
          <div key={item.id} className="flex-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">{item.name}</label>
            <input
              type="number"
              className="input-field text-sm"
              placeholder={`Qty per person (${item.unit})`}
              value={quantities[item.id] || ''}
              onChange={(e) => setQuantities({...quantities, [item.id]: e.target.value})}
              min="0"
              step="0.01"
            />
          </div>
        ))}
        <button onClick={handleAutoAllocate} className="btn-primary whitespace-nowrap">
          Allocate to All
        </button>
      </div>
    </div>
  );
}

function BeneficiaryMultiItemRow({ beneficiary, selectedItems, allocations, onAdd, onRemove }) {
  const [expandedItems, setExpandedItems] = React.useState({});

  const toggleItem = (itemId) => {
    setExpandedItems({...expandedItems, [itemId]: !expandedItems[itemId]});
  };

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-medium">{beneficiary.name}</p>
          <p className="text-xs text-gray-500">{beneficiary.rsbsa} • {beneficiary.barangay}</p>
        </div>
      </div>

      <div className="space-y-2">
        {selectedItems.map(item => (
          <ItemAllocationInput
            key={item.id}
            item={item}
            beneficiaryId={beneficiary.id}
            allocations={allocations.filter(a => a.itemId === item.id)}
            isExpanded={expandedItems[item.id]}
            onToggle={() => toggleItem(item.id)}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}

function ItemAllocationInput({ item, beneficiaryId, allocations, isExpanded, onToggle, onAdd, onRemove }) {
  const [selectedBatch, setSelectedBatch] = React.useState('');
  const [quantity, setQuantity] = React.useState('');
  
  const totalAllocated = allocations.reduce((sum, a) => sum + a.quantity, 0);

  const handleAdd = () => {
    if (selectedBatch && quantity) {
      onAdd(beneficiaryId, item.id, parseInt(selectedBatch), quantity);
      setSelectedBatch('');
      setQuantity('');
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-2">
      <div className="flex items-center justify-between cursor-pointer" onClick={onToggle}>
        <div className="flex items-center gap-2">
          <div className="icon-package text-sm text-gray-600"></div>
          <span className="text-sm font-medium">{item.name}</span>
          {totalAllocated > 0 && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
              {totalAllocated} {item.unit}
            </span>
          )}
        </div>
        <div className={`icon-chevron-${isExpanded ? 'up' : 'down'} text-sm text-gray-400`}></div>
      </div>

      {isExpanded && (
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex gap-2 mb-2">
            <select 
              className="input-field flex-1 text-sm" 
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
            >
              <option value="">Select batch</option>
              {item.batches.map(batch => (
                <option key={batch.id} value={batch.id}>
                  {batch.batchNumber} ({batch.available} {item.unit})
                </option>
              ))}
            </select>
            <input 
              type="number" 
              className="input-field w-20 text-sm" 
              placeholder="Qty"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min="0"
              step="0.01"
            />
            <button onClick={handleAdd} className="btn-primary px-2 py-1">
              <div className="icon-plus text-base"></div>
            </button>
          </div>

          {allocations.length > 0 && (
            <div className="space-y-1">
              {allocations.map((alloc, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 p-1.5 rounded">
                  <span>{alloc.batchNumber}: {alloc.quantity} {alloc.unit}</span>
                  <button onClick={() => onRemove(alloc)} className="text-red-600 hover:text-red-800">
                    <div className="icon-x text-sm"></div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
