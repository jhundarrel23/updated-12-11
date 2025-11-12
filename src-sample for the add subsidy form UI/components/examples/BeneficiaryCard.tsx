import { useState } from 'react';
import BeneficiaryCard from '../BeneficiaryCard';

export default function BeneficiaryCardExample() {
  const [selected, setSelected] = useState(false);

  return (
    <div className="max-w-sm p-4">
      <BeneficiaryCard
        id={1}
        name="Juan Dela Cruz"
        rsbsaNumber="RSBSA-10-43-21-001-000123"
        barangay="Awang"
        contactNumber="09123456789"
        commodities={['Hybrid Rice', 'White Corn', 'Tilapia']}
        isSelected={selected}
        onToggle={() => setSelected(!selected)}
      />
    </div>
  );
}
