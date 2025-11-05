function AddItemModal({ onClose, onSave }) {
  try {
    const [step, setStep] = React.useState(1);
    const [selectedExisting, setSelectedExisting] = React.useState(null);
    const [existingItems, setExistingItems] = React.useState([]);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [attachments, setAttachments] = React.useState([]);
    const [formData, setFormData] = React.useState({
      code: '',
      name: '',
      category: 'medical',
      unit: 'boxes',
      batchNumber: '',
      quantity: '',
      location: 'Warehouse A',
      expiryDate: '',
      value: ''
    });

    React.useEffect(() => {
      loadExistingItems();
    }, []);

    const loadExistingItems = async () => {
      try {
        const result = await trickleListObjects('inventory_item', 100, true);
        setExistingItems(result.items || []);
      } catch (error) {
        console.error('Error loading items:', error);
      }
    };

    const filteredItems = existingItems.filter(item => 
      item.objectData.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.objectData.code?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleFileSelect = (e) => {
      const files = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...files]);
    };

    const removeAttachment = (index) => {
      setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSelectExisting = (item) => {
      setSelectedExisting(item);
      setFormData(prev => ({
        ...prev,
        code: item.objectData.code,
        name: item.objectData.name,
        category: item.objectData.category,
        unit: item.objectData.unit
      }));
      setStep(2);
    };

    const handleCreateNew = () => {
      setSelectedExisting(null);
      setStep(2);
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      
      if (!formData.batchNumber || !formData.quantity) {
        alert('Please fill in batch number and quantity');
        return;
      }

      if (!selectedExisting && (!formData.name || !formData.code)) {
        alert('Please fill in item name and code');
        return;
      }

      try {
        await onSave(formData, selectedExisting, attachments);
        onClose();
      } catch (error) {
        console.error('Error saving:', error);
        alert('Failed to save. Please try again.');
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {step === 1 ? 'Select or Create Item' : 'Add Batch Details'}
                </h2>
                <p className="text-sm text-gray-500 mt-1">Step {step} of 2</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                <div className="icon-x text-xl text-gray-600"></div>
              </button>
            </div>
          </div>

          {step === 1 ? (
            <Step1SelectItem 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filteredItems={filteredItems}
              handleSelectExisting={handleSelectExisting}
              handleCreateNew={handleCreateNew}
            />
          ) : (
            <Step2BatchDetails 
              formData={formData}
              setFormData={setFormData}
              selectedExisting={selectedExisting}
              attachments={attachments}
              handleFileSelect={handleFileSelect}
              removeAttachment={removeAttachment}
              handleSubmit={handleSubmit}
              setStep={setStep}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    );
  } catch (error) {
    console.error('AddItemModal error:', error);
    return null;
  }
}