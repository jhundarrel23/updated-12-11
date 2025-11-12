import BatchDistributionSummary from '../BatchDistributionSummary';

export default function BatchDistributionSummaryExample() {
  const mockData = {
    programName: 'Rice Production Enhancement Program 2025',
    distributionDate: new Date('2025-12-15'),
    batches: [
      { id: '1', name: 'Batch 1 - Rice Farmers', beneficiaryIds: [1, 3, 5] },
      { id: '2', name: 'Batch 2 - Fish Farmers', beneficiaryIds: [2, 4] }
    ],
    allocations: [
      {
        batchId: '1',
        items: [
          { id: '1', subsidyName: 'Hybrid Rice Seeds', quantity: 5, unit: 'kg', unitCost: 45.00 },
          { id: '2', subsidyName: 'Organic Fertilizer', quantity: 2, unit: 'bag', unitCost: 350.00 }
        ]
      },
      {
        batchId: '2',
        items: [
          { id: '3', subsidyName: 'Tilapia Fingerlings', quantity: 100, unit: 'pcs', unitCost: 2.50 }
        ]
      }
    ],
    remarks: 'Batch distribution for rice and fish farmers in Awang and Bonbon barangays.'
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <BatchDistributionSummary
        data={mockData}
        onSubmit={() => console.log('Submit clicked')}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
