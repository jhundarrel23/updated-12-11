class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <button onClick={() => window.location.reload()} className="btn-primary">
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function InventoryListApp() {
  try {
    const [searchTerm, setSearchTerm] = React.useState('');
    const [categoryFilter, setCategoryFilter] = React.useState('all');
    const [showAddModal, setShowAddModal] = React.useState(false);
    const [refreshKey, setRefreshKey] = React.useState(0);

    const handleSaveItem = async (formData, existingItem, attachments) => {
      let itemId;
      
      if (existingItem) {
        itemId = existingItem.objectId;
        const updatedStock = existingItem.objectData.totalStock + parseInt(formData.quantity);
        const updatedValue = existingItem.objectData.totalValue + (formData.value ? parseFloat(formData.value) * parseInt(formData.quantity) : 0);
        
        await trickleUpdateObject('inventory_item', itemId, {
          totalStock: updatedStock,
          totalValue: updatedValue
        });
      } else {
        const itemData = {
          code: formData.code,
          name: formData.name,
          category: formData.category,
          unit: formData.unit,
          totalStock: parseInt(formData.quantity),
          totalValue: formData.value ? parseFloat(formData.value) * parseInt(formData.quantity) : 0
        };
        
        const newItem = await trickleCreateObject('inventory_item', itemData);
        itemId = newItem.objectId;
      }
      
      const batchData = {
        itemId: itemId,
        itemCode: formData.code,
        batchNumber: formData.batchNumber,
        quantity: parseInt(formData.quantity),
        location: formData.location,
        expiryDate: formData.expiryDate || null,
        hasAttachments: attachments.length > 0,
        attachmentCount: attachments.length
      };
      
      await trickleCreateObject('inventory_batch', batchData);
      
      setRefreshKey(prev => prev + 1);
    };

    return (
      <div className="min-h-screen bg-[var(--neutral-bg)]" data-name="inventory-list-app" data-file="inventory-list-app.js">
        <Header />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Inventory List</h2>
              <p className="text-sm text-gray-500 mt-1">Manage and track all inventory items</p>
            </div>
            <button 
              onClick={() => setShowAddModal(true)}
              className="btn-primary flex items-center space-x-2"
            >
              <div className="icon-plus text-lg"></div>
              <span>Add Item</span>
            </button>
          </div>

          <SearchFilter 
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
          />

          <InventoryTable 
            searchTerm={searchTerm}
            categoryFilter={categoryFilter}
            refreshKey={refreshKey}
          />

          {showAddModal && (
            <AddItemModal 
              onClose={() => setShowAddModal(false)}
              onSave={handleSaveItem}
            />
          )}
        </main>
      </div>
    );
  } catch (error) {
    console.error('InventoryListApp error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <InventoryListApp />
  </ErrorBoundary>
);