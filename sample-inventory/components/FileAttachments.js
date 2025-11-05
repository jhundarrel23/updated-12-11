function FileAttachments({ attachments, handleFileSelect, removeAttachment }) {
  try {
    return (
      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Attachments (Optional)</h3>
        <input
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          id="file-upload"
        />
        <label
          htmlFor="file-upload"
          className="flex items-center justify-center space-x-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 cursor-pointer transition-colors"
        >
          <div className="icon-paperclip text-lg text-gray-400"></div>
          <span className="text-sm text-gray-600">Click to attach files (images, documents, etc.)</span>
        </label>
        {attachments.length > 0 && (
          <div className="mt-3 space-y-2">
            {attachments.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm text-gray-700">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="text-red-600 hover:text-red-700"
                >
                  <div className="icon-x text-sm"></div>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  } catch (error) {
    console.error('FileAttachments error:', error);
    return null;
  }
}