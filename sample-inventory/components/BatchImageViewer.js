function BatchImageViewer({ batch, onClose }) {
  try {
    const [currentIndex, setCurrentIndex] = React.useState(0);

    const nextImage = () => {
      setCurrentIndex((prev) => (prev + 1) % batch.images.length);
    };

    const prevImage = () => {
      setCurrentIndex((prev) => (prev - 1 + batch.images.length) % batch.images.length);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[60]" onClick={onClose}>
        <div className="max-w-5xl w-full p-4" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center mb-4">
            <div className="text-white">
              <p className="text-lg font-semibold">Batch: {batch.batchNumber}</p>
              <p className="text-sm text-gray-300">{currentIndex + 1} of {batch.images.length}</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg text-white">
              <div className="icon-x text-2xl"></div>
            </button>
          </div>

          <div className="relative">
            <img 
              src={batch.images[currentIndex]} 
              alt={`Batch ${batch.batchNumber} - Image ${currentIndex + 1}`}
              className="w-full h-auto max-h-[70vh] object-contain rounded-lg"
            />
            
            {batch.images.length > 1 && (
              <div className="absolute inset-0 flex items-center justify-between px-4">
                <button 
                  onClick={prevImage}
                  className="p-3 bg-black bg-opacity-50 hover:bg-opacity-75 rounded-full text-white"
                >
                  <div className="icon-chevron-left text-2xl"></div>
                </button>
                <button 
                  onClick={nextImage}
                  className="p-3 bg-black bg-opacity-50 hover:bg-opacity-75 rounded-full text-white"
                >
                  <div className="icon-chevron-right text-2xl"></div>
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-center space-x-2 mt-4">
            {batch.images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-2 h-2 rounded-full ${index === currentIndex ? 'bg-white' : 'bg-gray-500'}`}
              ></button>
            ))}
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('BatchImageViewer error:', error);
    return null;
  }
}