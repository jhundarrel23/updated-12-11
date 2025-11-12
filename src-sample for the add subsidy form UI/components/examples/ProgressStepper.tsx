import ProgressStepper from '../ProgressStepper';

export default function ProgressStepperExample() {
  const steps = [
    { id: 1, title: 'Program Details' },
    { id: 2, title: 'Select Beneficiaries' },
    { id: 3, title: 'Add Subsidies' },
    { id: 4, title: 'Review & Submit' }
  ];

  return <ProgressStepper steps={steps} currentStep={2} />;
}
