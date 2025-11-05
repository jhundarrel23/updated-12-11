function CreateProgramModal({ isOpen, onClose, onSubmit }) {
  try {
    const [currentStep, setCurrentStep] = React.useState(1);
    const [formData, setFormData] = React.useState({
      title: '',
      description: '',
      startDate: '',
      endDate: '',
      barangay: '',
      selectedBeneficiaries: [],
      itemAllocations: []
    });

    const steps = [
      { title: 'Program Info', description: 'Basic details' },
      { title: 'Select Beneficiaries', description: 'Choose recipients' },
      { title: 'Allocate Items', description: 'Assign item batches' },
      { title: 'Review', description: 'Confirm details' }
    ];

    const handleNext = () => {
      if (currentStep < 4) setCurrentStep(currentStep + 1);
    };

    const handleBack = () => {
      if (currentStep > 1) setCurrentStep(currentStep - 1);
    };

    const handleSubmit = () => {
      onSubmit(formData);
      setCurrentStep(1);
      setFormData({
        title: '', description: '', startDate: '', endDate: '', 
        barangay: '', selectedBeneficiaries: [], itemAllocations: []
      });
    };

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Create New Subsidy Program" size="xlarge">
        <StepIndicator currentStep={currentStep} steps={steps} />
        
        {currentStep === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Program Title</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g., Rice Distribution Program 2025"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea 
                className="input-field" 
                rows="3" 
                placeholder="Program description..."
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              ></textarea>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input type="date" className="input-field" value={formData.startDate}
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input type="date" className="input-field" value={formData.endDate}
                  onChange={(e) => setFormData({...formData, endDate: e.target.value})} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barangay</label>
              <input type="text" className="input-field" placeholder="Enter barangay name"
                value={formData.barangay}
                onChange={(e) => setFormData({...formData, barangay: e.target.value})} />
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <BeneficiarySelector 
            selectedBeneficiaries={formData.selectedBeneficiaries}
            onSelectionChange={(selected) => setFormData({...formData, selectedBeneficiaries: selected})}
          />
        )}

        {currentStep === 3 && (
          <ItemBatchAllocator 
            selectedBeneficiaries={formData.selectedBeneficiaries}
            itemAllocations={formData.itemAllocations}
            onAllocationChange={(allocations) => setFormData({...formData, itemAllocations: allocations})}
          />
        )}

        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="card">
              <h3 className="font-semibold mb-2">Program Information</h3>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-gray-600">Title:</dt><dd className="font-medium">{formData.title}</dd></div>
                <div><dt className="text-gray-600">Barangay:</dt><dd className="font-medium">{formData.barangay}</dd></div>
                <div><dt className="text-gray-600">Start Date:</dt><dd className="font-medium">{formData.startDate}</dd></div>
                <div><dt className="text-gray-600">End Date:</dt><dd className="font-medium">{formData.endDate}</dd></div>
              </dl>
            </div>
            <div className="card">
              <h3 className="font-semibold mb-2">Selected Beneficiaries: {formData.selectedBeneficiaries.length}</h3>
            </div>
            <div className="card">
              <h3 className="font-semibold mb-2">Item Allocations: {formData.itemAllocations.length}</h3>
            </div>
          </div>
        )}

        <div className="flex justify-between mt-6 pt-4 border-t border-gray-200">
          <button onClick={handleBack} disabled={currentStep === 1} className="btn-secondary disabled:opacity-50">
            Back
          </button>
          {currentStep < 4 ? (
            <button onClick={handleNext} className="btn-primary">Next</button>
          ) : (
            <button onClick={handleSubmit} className="btn-primary">Create Program</button>
          )}
        </div>
      </Modal>
    );
  } catch (error) {
    console.error('CreateProgramModal component error:', error);
    return null;
  }
}