import BeneficiaryAllocation from '../BeneficiaryAllocation';

export default function BeneficiaryAllocationExample() {
  const mockBeneficiaries = [
    {
      id: 1,
      name: 'Juan Dela Cruz',
      rsbsaNumber: 'RSBSA-10-43-21-001-000123',
      barangay: 'Awang',
      contactNumber: '09123456789',
      commodities: ['Hybrid Rice', 'White Corn']
    },
    {
      id: 2,
      name: 'Maria Santos',
      rsbsaNumber: 'RSBSA-10-43-21-002-000456',
      barangay: 'Bonbon',
      contactNumber: '09234567890',
      commodities: ['Tilapia', 'Vegetables']
    },
    {
      id: 3,
      name: 'Pedro Reyes',
      rsbsaNumber: 'RSBSA-10-43-21-003-000789',
      barangay: 'Awang',
      contactNumber: '09345678901',
      commodities: ['Coffee', 'Cacao', 'Banana']
    }
  ];

  const mockSubsidies = [
    { id: 1, name: 'Hybrid Rice Seeds', unit: 'kg', unitCost: 45.00 },
    { id: 2, name: 'Organic Fertilizer', unit: 'bag', unitCost: 350.00 },
    { id: 3, name: 'Tilapia Fingerlings', unit: 'pcs', unitCost: 2.50 }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <BeneficiaryAllocation
        beneficiaries={mockBeneficiaries}
        subsidies={mockSubsidies}
        onNext={(allocations) => console.log('Allocations:', allocations)}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
