function DamageReportModal({ batch, itemName, onClose, onSubmit }) {
  try {
    const [formData, setFormData] = React.useState({
      damagedQuantity: '',
      damageType: 'physical',
      damageReason: '',
      reportedBy: '',
      notes: ''
    });
    const [attachments, setAttachments] = React.useState([]);

    const handleFileSelect = (e) => {
      const files = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...files]);
    };

    const removeAttachment = (index) => {
      setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      
      if (!formData.damagedQuantity || !formData.damageReason || !formData.reportedBy) {
        alert('Please fill in all required fields');
        return;
      }

      const damageData = {
        ...formData,
        batchNumber: batch.batchNumber,
        itemName: itemName,
        attachments: attachments,
        reportedAt: new Date().toISOString()
      };

      await onSubmit(damageData);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4" onClick={onClose}>
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Report Damage</h2>
                <p className="text-sm text-gray-600 mt-1">{itemName} - Batch {batch.batchNumber}</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                <div className="icon-x text-xl text-gray-600"></div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Damaged Quantity *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={batch.quantity}
                    value={formData.damagedQuantity}
                    onChange={(e) => setFormData({...formData, damagedQuantity: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    placeholder="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">Available: {batch.quantity}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Damage Type *</label>
                  <select
                    value={formData.damageType}
                    onChange={(e) => setFormData({...formData, damageType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  >
                    <option value="physical">Physical Damage</option>
                    <option value="expired">Expired</option>
                    <option value="contaminated">Contaminated</option>
                    <option value="packaging">Packaging Issue</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Damage Reason *</label>
                <textarea
                  required
                  value={formData.damageReason}
                  onChange={(e) => setFormData({...formData, damageReason: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  rows="3"
                  placeholder="Describe what happened..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reported By *</label>
                <input
                  type="text"
                  required
                  value={formData.reportedBy}
                  onChange={(e) => setFormData({...formData, reportedBy: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  rows="2"
                  placeholder="Any additional information..."
                ></textarea>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Photo Evidence</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="damage-photo-upload"
                />
                <label
                  htmlFor="damage-photo-upload"
                  className="flex items-center justify-center space-x-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-red-500 cursor-pointer"
                >
                  <div className="icon-camera text-lg text-gray-400"></div>
                  <span className="text-sm text-gray-600">Click to attach photos</span>
                </label>
                {attachments.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="relative group">
                        <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                          <img 
                            src={URL.createObjectURL(file)} 
                            alt={file.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <div className="icon-x text-xs"></div>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 font-medium">
                Submit Damage Report
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  } catch (error) {
    console.error('DamageReportModal error:', error);
    return null;
  }
}