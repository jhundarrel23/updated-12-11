function BeneficiarySelector({ selectedBeneficiaries, onSelectionChange }) {
  try {
    const beneficiaries = mockBeneficiaries;
    const [searchTerm, setSearchTerm] = React.useState('');

    const filteredBeneficiaries = beneficiaries.filter(b => 
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.barangay.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const toggleBeneficiary = (id) => {
      if (selectedBeneficiaries.includes(id)) {
        onSelectionChange(selectedBeneficiaries.filter(bid => bid !== id));
      } else {
        onSelectionChange([...selectedBeneficiaries, id]);
      }
    };

    const toggleAll = () => {
      if (selectedBeneficiaries.length === beneficiaries.length) {
        onSelectionChange([]);
      } else {
        onSelectionChange(beneficiaries.map(b => b.id));
      }
    };

    return (
      <div data-name="beneficiary-selector" data-file="components/BeneficiarySelector.js">
        <div className="mb-4 flex gap-3">
          <div className="flex-1 relative">
            <div className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></div>
            <input 
              type="text" 
              className="input-field pl-10" 
              placeholder="Search beneficiaries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button onClick={toggleAll} className="btn-secondary">
            {selectedBeneficiaries.length === beneficiaries.length ? 'Deselect All' : 'Select All'}
          </button>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredBeneficiaries.map(beneficiary => (
            <div 
              key={beneficiary.id} 
              onClick={() => toggleBeneficiary(beneficiary.id)}
              className={`card cursor-pointer transition-all ${
                selectedBeneficiaries.includes(beneficiary.id) 
                  ? 'border-[var(--primary-color)] bg-blue-50' 
                  : 'hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                  selectedBeneficiaries.includes(beneficiary.id) 
                    ? 'bg-[var(--primary-color)] border-[var(--primary-color)]' 
                    : 'border-gray-300'
                }`}>
                  {selectedBeneficiaries.includes(beneficiary.id) && (
                    <div className="icon-check text-xs text-white"></div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{beneficiary.name}</p>
                  <p className="text-sm text-gray-600">{beneficiary.rsbsa} • {beneficiary.barangay}</p>
                </div>
                <div className="text-sm text-gray-500">{beneficiary.contact}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-[var(--primary-color)]">
            {selectedBeneficiaries.length} beneficiaries selected
          </p>
        </div>
      </div>
    );
  } catch (error) {
    console.error('BeneficiarySelector component error:', error);
    return null;
  }
}