function Modal({ isOpen, onClose, title, children, size = 'large' }) {
  try {
    if (!isOpen) return null;

    const sizeClasses = {
      small: 'max-w-md',
      medium: 'max-w-2xl',
      large: 'max-w-4xl',
      xlarge: 'max-w-6xl'
    };

    return (
      <div className="fixed inset-0 z-50 overflow-y-auto" data-name="modal" data-file="components/Modal.js">
        <div className="flex items-center justify-center min-h-screen px-4">
          <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={onClose}></div>
          
          <div className={`relative bg-white rounded-lg shadow-xl w-full ${sizeClasses[size]} max-h-[90vh] overflow-y-auto`}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{title}</h2>
              <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <div className="icon-x text-xl text-gray-600"></div>
              </button>
            </div>
            
            <div className="px-6 py-4">
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Modal component error:', error);
    return null;
  }
}