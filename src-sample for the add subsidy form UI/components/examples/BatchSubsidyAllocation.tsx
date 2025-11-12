import BatchSubsidyAllocation from '../BatchSubsidyAllocation';

export default function BatchSubsidyAllocationExample() {
  const mockSubsidies = [
    { id: 1, name: 'Hybrid Rice Seeds', unit: 'kg', unitCost: 45.00 },
    { id: 2, name: 'Organic Fertilizer', unit: 'bag', unitCost: 350.00 },
    { id: 3, name: 'Corn Seeds (White)', unit: 'kg', unitCost: 120.00 },
    { id: 4, name: 'Tilapia Fingerlings', unit: 'pcs', unitCost: 2.50 }
  ];

  const mockBatches = [
    { id: '1', name: 'Batch 1 - Rice Farmers', beneficiaryIds: [1, 3, 5] },
    { id: '2', name: 'Batch 2 - Fish Farmers', beneficiaryIds: [2, 4] }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <BatchSubsidyAllocation
        subsidies={mockSubsidies}
        batches={mockBatches}
        onNext={(allocations) => console.log('Allocations:', allocations)}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
