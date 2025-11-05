function Step1SelectItem({ searchQuery, setSearchQuery, filteredItems, handleSelectExisting, handleCreateNew }) {
  try {
    return (
      <div className="p-6">
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search existing items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {filteredItems.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Existing Items</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {filteredItems.map((item) => (
                <button
                  key={item.objectId}
                  onClick={() => handleSelectExisting(item)}
                  className="w-full text-left p-3 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
                >
                  <p className="font-medium text-gray-900">{item.objectData.name}</p>
                  <p className="text-sm text-gray-600">Code: {item.objectData.code} • {item.objectData.category}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-gray-200 pt-6">
          <button
            onClick={handleCreateNew}
            className="w-full btn-primary flex items-center justify-center space-x-2"
          >
            <div className="icon-plus text-lg"></div>
            <span>Create New Item</span>
          </button>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Step1SelectItem error:', error);
    return null;
  }
}