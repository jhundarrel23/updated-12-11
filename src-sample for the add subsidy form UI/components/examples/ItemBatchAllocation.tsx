import ItemBatchAllocation from '../ItemBatchAllocation';

export default function ItemBatchAllocationExample() {
  const mockSubsidies = [
    { id: 1, name: 'Rice', unit: 'kg', unitCost: 45.00 },
    { id: 2, name: 'Fertilizer', unit: 'bags', unitCost: 350.00 }
  ];

  const mockBatches = [
    { id: '1', subsidyId: 1, batchCode: 'RICE-BATCH-001', location: 'Main Warehouse', availableQuantity: 500 },
    { id: '2', subsidyId: 1, batchCode: 'RICE-BATCH-002', location: 'Branch Storage', availableQuantity: 350 },
    { id: '3', subsidyId: 2, batchCode: 'FERT-BATCH-001', location: 'Municipal Stock Room', availableQuantity: 75 },
    { id: '4', subsidyId: 2, batchCode: 'FERT-BATCH-002', location: 'Main Warehouse', availableQuantity: 120 }
  ];

  const mockBeneficiaries = [
    {
      id: 1,
      name: 'Juan dela Cruz',
      rsbsaNumber: 'RSBSA-001-2025',
      barangay: 'Poblacion',
      contactNumber: '09123456789'
    },
    {
      id: 2,
      name: 'Maria Santos',
      rsbsaNumber: 'RSBSA-002-2025',
      barangay: 'Bonbon',
      contactNumber: '09234567890'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <ItemBatchAllocation
        subsidies={mockSubsidies}
        itemBatches={mockBatches}
        beneficiaries={mockBeneficiaries}
        onNext={(allocations) => console.log('Allocations:', allocations)}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
