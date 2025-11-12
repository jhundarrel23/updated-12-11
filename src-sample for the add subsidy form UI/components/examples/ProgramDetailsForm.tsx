import ProgramDetailsForm from '../ProgramDetailsForm';

export default function ProgramDetailsFormExample() {
  const mockPrograms = [
    { id: 1, name: 'Rice Production Enhancement Program 2025' },
    { id: 2, name: 'High-Value Crops Support Initiative' },
    { id: 3, name: 'Livestock Development Program' },
    { id: 4, name: 'Fisheries Livelihood Assistance' }
  ];

  return (
    <div className="max-w-4xl mx-auto p-6">
      <ProgramDetailsForm
        programs={mockPrograms}
        onNext={(data) => console.log('Next clicked', data)}
      />
    </div>
  );
}
