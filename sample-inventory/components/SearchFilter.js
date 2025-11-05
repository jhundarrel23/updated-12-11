function SearchFilter({ searchTerm, setSearchTerm, categoryFilter, setCategoryFilter }) {
  try {
    return (
      <div className="card mb-6" data-name="search-filter" data-file="components/SearchFilter.js">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <div className="icon-search text-lg text-gray-400"></div>
              </div>
              <input
                type="text"
                placeholder="Search by item name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Categories</option>
            <option value="medical">Medical Supplies</option>
            <option value="equipment">Equipment</option>
            <option value="consumables">Consumables</option>
          </select>
        </div>
      </div>
    );
  } catch (error) {
    console.error('SearchFilter error:', error);
    return null;
  }
}