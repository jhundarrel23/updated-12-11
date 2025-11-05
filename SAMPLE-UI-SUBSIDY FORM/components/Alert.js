function Alert({ type, message, onClose }) {
  try {
    const styles = {
      success: 'bg-green-50 text-green-800 border-green-200',
      error: 'bg-red-50 text-red-800 border-red-200',
      warning: 'bg-yellow-50 text-yellow-800 border-yellow-200',
      info: 'bg-blue-50 text-blue-800 border-blue-200'
    };

    const icons = {
      success: 'check-circle',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    return (
      <div className="fixed top-4 right-4 z-50 animate-slide-in" data-name="alert" data-file="components/Alert.js">
        <div className={`${styles[type]} border rounded-lg shadow-lg p-4 flex items-center gap-3 max-w-md`}>
          <div className={`icon-${icons[type]} text-xl`}></div>
          <p className="flex-1">{message}</p>
          <button onClick={onClose} className="p-1 hover:bg-white hover:bg-opacity-50 rounded">
            <div className="icon-x text-lg"></div>
          </button>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Alert component error:', error);
    return null;
  }
}