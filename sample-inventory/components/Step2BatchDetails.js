function Step2BatchDetails({ formData, setFormData, selectedExisting, attachments, handleFileSelect, removeAttachment, handleSubmit, setStep, onClose }) {
  try {
    return (
      <form onSubmit={handleSubmit} className="p-6">
        <div className="space-y-6">
          {!selectedExisting ? (
            <ItemInformation formData={formData} setFormData={setFormData} />
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-900">Adding batch to: {selectedExisting.objectData.name}</p>
              <p className="text-xs text-gray-600">Code: {selectedExisting.objectData.code}</p>
            </div>
          )}

          <BatchInformation formData={formData} setFormData={setFormData} />
          <FileAttachments 
            attachments={attachments}
            handleFileSelect={handleFileSelect}
            removeAttachment={removeAttachment}
          />
        </div>

        <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
          <button type="button" onClick={() => setStep(1)} className="btn-secondary">
            Back
          </button>
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {selectedExisting ? 'Add Batch' : 'Add Item & Batch'}
          </button>
        </div>
      </form>
    );
  } catch (error) {
    console.error('Step2BatchDetails error:', error);
    return null;
  }
}