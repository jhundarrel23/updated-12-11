import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Plus, Trash2 } from "lucide-react";
import BeneficiaryCard from "./BeneficiaryCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Beneficiary {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
  commodities: string[];
}

interface Batch {
  id: string;
  name: string;
  beneficiaryIds: number[];
}

interface BeneficiaryBatchSelectionProps {
  beneficiaries: Beneficiary[];
  onNext: (batches: Batch[]) => void;
  onBack: () => void;
}

export default function BeneficiaryBatchSelection({
  beneficiaries,
  onNext,
  onBack,
}: BeneficiaryBatchSelectionProps) {
  const [batches, setBatches] = useState<Batch[]>([
    { id: "1", name: "Batch 1", beneficiaryIds: [] },
  ]);
  const [currentBatchId, setCurrentBatchId] = useState("1");
  const [searchTerm, setSearchTerm] = useState("");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");
  const [newBatchName, setNewBatchName] = useState("");
  const [isAddingBatch, setIsAddingBatch] = useState(false);

  const currentBatch = batches.find((b) => b.id === currentBatchId);

  const toggleBeneficiary = (id: number) => {
    setBatches(
      batches.map((batch) => {
        if (batch.id === currentBatchId) {
          const ids = new Set(batch.beneficiaryIds);
          if (ids.has(id)) {
            ids.delete(id);
          } else {
            ids.add(id);
          }
          return { ...batch, beneficiaryIds: Array.from(ids) };
        }
        return batch;
      })
    );
  };

  const addBatch = () => {
    if (!newBatchName.trim()) return;
    const newId = (batches.length + 1).toString();
    setBatches([
      ...batches,
      { id: newId, name: newBatchName, beneficiaryIds: [] },
    ]);
    setCurrentBatchId(newId);
    setNewBatchName("");
    setIsAddingBatch(false);
  };

  const removeBatch = (batchId: string) => {
    if (batches.length === 1) return;
    const newBatches = batches.filter((b) => b.id !== batchId);
    setBatches(newBatches);
    if (currentBatchId === batchId) {
      setCurrentBatchId(newBatches[0].id);
    }
  };

  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.rsbsaNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBarangay =
      barangayFilter === "all" || b.barangay === barangayFilter;
    return matchesSearch && matchesBarangay;
  });

  const barangays = Array.from(new Set(beneficiaries.map((b) => b.barangay)));

  const totalSelected = batches.reduce(
    (sum, batch) => sum + batch.beneficiaryIds.length,
    0
  );

  const isInCurrentBatch = (beneficiaryId: number) => {
    return currentBatch?.beneficiaryIds.includes(beneficiaryId) || false;
  };

  const getBatchForBeneficiary = (beneficiaryId: number) => {
    return batches.find((b) => b.beneficiaryIds.includes(beneficiaryId));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {batches.map((batch) => (
            <div key={batch.id} className="flex items-center gap-1">
              <Button
                variant={currentBatchId === batch.id ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentBatchId(batch.id)}
                data-testid={`button-batch-${batch.id}`}
              >
                {batch.name}
                <Badge
                  variant="secondary"
                  className="ml-2 bg-background/50"
                >
                  {batch.beneficiaryIds.length}
                </Badge>
              </Button>
              {batches.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => removeBatch(batch.id)}
                  data-testid={`button-remove-batch-${batch.id}`}
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              )}
            </div>
          ))}
          <Dialog open={isAddingBatch} onOpenChange={setIsAddingBatch}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-add-batch">
                <Plus className="h-4 w-4 mr-1" />
                Add Batch
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Batch</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Input
                    placeholder="Enter batch name (e.g., Batch 2, Rice Farmers, etc.)"
                    value={newBatchName}
                    onChange={(e) => setNewBatchName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addBatch()}
                    data-testid="input-batch-name"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsAddingBatch(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={addBatch} data-testid="button-create-batch">
                    Create Batch
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Selecting for: {currentBatch?.name}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or RSBSA number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-search-beneficiary"
              />
            </div>
            <Select value={barangayFilter} onValueChange={setBarangayFilter}>
              <SelectTrigger
                className="w-full md:w-48"
                data-testid="select-barangay-filter"
              >
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by barangay" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Barangays</SelectItem>
                {barangays.map((barangay) => (
                  <SelectItem key={barangay} value={barangay}>
                    {barangay}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBeneficiaries.map((beneficiary) => {
              const assignedBatch = getBatchForBeneficiary(beneficiary.id);
              const isInOtherBatch =
                assignedBatch && assignedBatch.id !== currentBatchId;

              return (
                <div key={beneficiary.id} className="relative">
                  <BeneficiaryCard
                    {...beneficiary}
                    isSelected={isInCurrentBatch(beneficiary.id)}
                    onToggle={toggleBeneficiary}
                  />
                  {isInOtherBatch && (
                    <Badge
                      variant="secondary"
                      className="absolute top-2 right-2 text-xs"
                    >
                      {assignedBatch.name}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>

          {filteredBeneficiaries.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No beneficiaries found matching your criteria.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between p-4 bg-muted rounded-md">
        <div className="text-sm">
          <span className="font-medium">{currentBatch?.beneficiaryIds.length}</span> in{" "}
          {currentBatch?.name}
          <span className="text-muted-foreground ml-2">
            • {totalSelected} total selected
          </span>
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(batches.filter((b) => b.beneficiaryIds.length > 0))}
          disabled={totalSelected === 0}
          data-testid="button-next"
        >
          Next: Add Subsidies ({totalSelected})
        </Button>
      </div>
    </div>
  );
}
