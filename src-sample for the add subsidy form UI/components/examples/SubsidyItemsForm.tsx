import SubsidyItemsForm from '../SubsidyItemsForm';

export default function SubsidyItemsFormExample() {
  const mockSubsidies = [
    { id: 1, name: 'Hybrid Rice Seeds', unit: 'kg', unitCost: 45.00 },
    { id: 2, name: 'Organic Fertilizer', unit: 'bag', unitCost: 350.00 },
    { id: 3, name: 'Corn Seeds (White)', unit: 'kg', unitCost: 120.00 },
    { id: 4, name: 'Tilapia Fingerlings', unit: 'pcs', unitCost: 2.50 },
    { id: 5, name: 'Vegetable Seeds Kit', unit: 'set', unitCost: 200.00 }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <SubsidyItemsForm
        subsidies={mockSubsidies}
        beneficiaryCount={15}
        onNext={(items) => console.log('Subsidy items:', items)}
        onBack={() => console.log('Back clicked')}
      />
    </div>
  );
}
