import IndividualAllocationSummary from '../IndividualAllocationSummary';

export default function IndividualAllocationSummaryExample() {
  const mockBeneficiaries = [
    {
      id: 1,
      name: 'Juan Dela Cruz',
      rsbsaNumber: 'RSBSA-10-43-21-001-000123',
      barangay: 'Awang',
      contactNumber: '09123456789'
    },
    {
      id: 2,
      name: 'Maria Santos',
      rsbsaNumber: 'RSBSA-10-43-21-002-000456',
      barangay: 'Bonbon',
      contactNumber: '09234567890'
    }
  ];

  const mockAllocations = [
    {
      beneficiaryId: 1,
      items: [
        { subsidyId: 1, subsidyName: 'Hybrid Rice Seeds', quantity: 5, unit: 'kg', unitCost: 45.00 },
        { subsidyId: 2, subsidyName: 'Organic Fertilizer', quantity: 2, unit: 'bag', unitCost: 350.00 }
      ]
    },
    {
      beneficiaryId: 2,
      items: [
        { subsidyId: 4, subsidyName: 'Tilapia Fingerlings', quantity: 100, unit: 'pcs', unitCost: 2.50 }
      ]
    }
  ];

  const mockData = {
    programName: 'Rice Production Enhancement Program 2025',
    distributionDate: new Date('2025-12-15'),
    beneficiaries: mockBeneficiaries,
    allocations: mockAllocations,
    remarks: 'Individual allocation based on farmer needs and commodities.'
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <IndividualAllocationSummary
        data={mockData}
        onSubmit={() => console.log('Submit clicked')}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
