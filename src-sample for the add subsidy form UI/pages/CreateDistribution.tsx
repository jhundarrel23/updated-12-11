import { useState } from "react";
import ProgressStepper from "@/components/ProgressStepper";
import ProgramDetailsForm from "@/components/ProgramDetailsForm";
import BeneficiarySelection from "@/components/BeneficiarySelection";
import ItemBatchAllocation from "@/components/ItemBatchAllocation";
import { useToast } from "@/hooks/use-toast";

const steps = [
  { id: 1, title: "Program Info" },
  { id: 2, title: "Select Beneficiaries" },
  { id: 3, title: "Allocate Items" },
  { id: 4, title: "Review" },
];

const mockPrograms = [
  { id: 1, name: "Rice Production Enhancement Program 2025" },
  { id: 2, name: "High-Value Crops Support Initiative" },
  { id: 3, name: "Livestock Development Program" },
  { id: 4, name: "Fisheries Livelihood Assistance" },
];

const mockBeneficiaries = [
  {
    id: 1,
    name: "Juan Dela Cruz",
    rsbsaNumber: "RSBSA-10-43-21-001-000123",
    barangay: "Awang",
    contactNumber: "09123456789",
    commodities: ["Hybrid Rice", "White Corn"],
  },
  {
    id: 2,
    name: "Maria Santos",
    rsbsaNumber: "RSBSA-10-43-21-002-000456",
    barangay: "Bonbon",
    contactNumber: "09234567890",
    commodities: ["Tilapia", "Vegetables"],
  },
  {
    id: 3,
    name: "Pedro Reyes",
    rsbsaNumber: "RSBSA-10-43-21-003-000789",
    barangay: "Awang",
    contactNumber: "09345678901",
    commodities: ["Coffee", "Cacao", "Banana"],
  },
  {
    id: 4,
    name: "Anna Garcia",
    rsbsaNumber: "RSBSA-10-43-21-004-001012",
    barangay: "Bonbon",
    contactNumber: "09456789012",
    commodities: ["Swine", "Native Chicken"],
  },
  {
    id: 5,
    name: "Roberto Mendoza",
    rsbsaNumber: "RSBSA-10-43-21-005-001345",
    barangay: "Awang",
    contactNumber: "09567890123",
    commodities: ["Hybrid Rice", "Tilapia"],
  },
  {
    id: 6,
    name: "Elena Fernandez",
    rsbsaNumber: "RSBSA-10-43-21-006-001678",
    barangay: "Bonbon",
    contactNumber: "09678901234",
    commodities: ["Vegetables", "Coffee"],
  },
];

const mockSubsidies = [
  { id: 1, name: "Rice", unit: "kg", unitCost: 45.0 },
  { id: 2, name: "Fertilizer", unit: "bags", unitCost: 350.0 },
  { id: 3, name: "Corn Seeds", unit: "kg", unitCost: 120.0 },
  { id: 4, name: "Tilapia Fingerlings", unit: "pcs", unitCost: 2.5 },
];

const mockItemBatches = [
  { id: "1", subsidyId: 1, batchCode: "RICE-BATCH-001", location: "Main Warehouse", availableQuantity: 500 },
  { id: "2", subsidyId: 1, batchCode: "RICE-BATCH-002", location: "Branch Storage", availableQuantity: 350 },
  { id: "3", subsidyId: 1, batchCode: "RICE-BATCH-003", location: "Provincial Office", availableQuantity: 200 },
  { id: "4", subsidyId: 2, batchCode: "FERT-BATCH-001", location: "Municipal Stock Room", availableQuantity: 75 },
  { id: "5", subsidyId: 2, batchCode: "FERT-BATCH-002", location: "Main Warehouse", availableQuantity: 120 },
  { id: "6", subsidyId: 2, batchCode: "FERT-BATCH-003", location: "Regional Center", availableQuantity: 90 },
  { id: "7", subsidyId: 3, batchCode: "CORN-BATCH-001", location: "Seed Bank A", availableQuantity: 300 },
  { id: "8", subsidyId: 3, batchCode: "CORN-BATCH-002", location: "Seed Bank B", availableQuantity: 250 },
  { id: "9", subsidyId: 4, batchCode: "TILA-BATCH-001", location: "Hatchery Station", availableQuantity: 5000 },
  { id: "10", subsidyId: 4, batchCode: "TILA-BATCH-002", location: "Fish Farm Cooperative", availableQuantity: 3500 },
];

export default function CreateDistribution() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<any>({});
  const { toast } = useToast();

  const handleProgramNext = (data: any) => {
    setFormData({ ...formData, ...data });
    setCurrentStep(2);
  };

  const handleBeneficiaryNext = (selectedIds: number[]) => {
    const selected = mockBeneficiaries.filter((b) => selectedIds.includes(b.id));
    setFormData({ ...formData, selectedBeneficiaries: selected });
    setCurrentStep(3);
  };

  const handleAllocationNext = (allocations: any[]) => {
    setFormData({ ...formData, allocations });
    console.log("Allocations:", allocations);
    toast({
      title: "Distribution Created Successfully",
      description: `Items allocated to ${allocations.length} beneficiaries.`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Create New Subsidy Program
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Allocate subsidy items from inventory batches to beneficiaries
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <ProgressStepper steps={steps} currentStep={currentStep} />

        <div className="max-w-6xl mx-auto pb-12">
          {currentStep === 1 && (
            <ProgramDetailsForm
              programs={mockPrograms}
              onNext={handleProgramNext}
            />
          )}

          {currentStep === 2 && (
            <BeneficiarySelection
              beneficiaries={mockBeneficiaries}
              onNext={handleBeneficiaryNext}
              onBack={() => setCurrentStep(1)}
            />
          )}

          {currentStep === 3 && formData.selectedBeneficiaries && (
            <ItemBatchAllocation
              subsidies={mockSubsidies}
              itemBatches={mockItemBatches}
              beneficiaries={formData.selectedBeneficiaries}
              onNext={handleAllocationNext}
              onBack={() => setCurrentStep(2)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
