import DistributionSummary from '../DistributionSummary';

export default function DistributionSummaryExample() {
  const mockData = {
    programName: 'Rice Production Enhancement Program 2025',
    distributionDate: new Date('2025-12-15'),
    beneficiaryCount: 15,
    items: [
      { id: '1', subsidyName: 'Hybrid Rice Seeds', quantity: 5, unit: 'kg', unitCost: 45.00 },
      { id: '2', subsidyName: 'Organic Fertilizer', quantity: 2, unit: 'bag', unitCost: 350.00 }
    ],
    remarks: 'First batch of distribution for the year 2025. Priority given to registered farmers in Awang and Bonbon barangays.'
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <DistributionSummary
        data={mockData}
        onSubmit={() => console.log('Submit clicked')}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
