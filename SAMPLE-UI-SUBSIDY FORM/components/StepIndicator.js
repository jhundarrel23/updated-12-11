function StepIndicator({ currentStep, steps }) {
  try {
    return (
      <div className="mb-8" data-name="step-indicator" data-file="components/StepIndicator.js">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <React.Fragment key={index}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  index + 1 === currentStep 
                    ? 'bg-[var(--primary-color)] text-white' 
                    : index + 1 < currentStep 
                      ? 'bg-[var(--success-color)] text-white' 
                      : 'bg-gray-200 text-gray-500'
                }`}>
                  {index + 1 < currentStep ? (
                    <div className="icon-check text-lg"></div>
                  ) : (
                    index + 1
                  )}
                </div>
                <div>
                  <p className={`font-medium ${index + 1 === currentStep ? 'text-[var(--primary-color)]' : 'text-gray-600'}`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-gray-500">{step.description}</p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-4 ${index + 1 < currentStep ? 'bg-[var(--success-color)]' : 'bg-gray-200'}`}></div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error('StepIndicator component error:', error);
    return null;
  }
}