import BeneficiaryBatchSelection from '../BeneficiaryBatchSelection';

export default function BeneficiaryBatchSelectionExample() {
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
    },
    {
      id: 4,
      name: 'Anna Garcia',
      rsbsaNumber: 'RSBSA-10-43-21-004-001012',
      barangay: 'Bonbon',
      contactNumber: '09456789012',
      commodities: ['Swine', 'Native Chicken']
    }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <BeneficiaryBatchSelection
        beneficiaries={mockBeneficiaries}
        onNext={(batches) => console.log('Batches:', batches)}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
