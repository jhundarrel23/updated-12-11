import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface Subsidy {
  id: number;
  name: string;
  unit: string;
  unitCost: number;
}

interface ItemBatch {
  id: string;
  subsidyId: number;
  batchCode: string;
  location: string;
  availableQuantity: number;
}

interface Beneficiary {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
}

interface BeneficiaryItemAllocation {
  batchId: string;
  batchCode: string;
  location: string;
  quantity: number;
  unitCost: number;
}

interface BeneficiaryAllocation {
  beneficiaryId: number;
  items: {
    [subsidyId: number]: BeneficiaryItemAllocation[];
  };
}

interface ItemBatchAllocationProps {
  subsidies: Subsidy[];
  itemBatches: ItemBatch[];
  beneficiaries: Beneficiary[];
  onNext: (allocations: BeneficiaryAllocation[]) => void;
  onBack: () => void;
}

export default function ItemBatchAllocation({
  subsidies,
  itemBatches,
  beneficiaries,
  onNext,
  onBack,
}: ItemBatchAllocationProps) {
  const [selectedSubsidyIds, setSelectedSubsidyIds] = useState<Set<number>>(new Set());
  const [allocations, setAllocations] = useState<BeneficiaryAllocation[]>(
    beneficiaries.map((b) => ({ beneficiaryId: b.id, items: {} }))
  );
  const [openBeneficiaries, setOpenBeneficiaries] = useState<Set<number>>(new Set([beneficiaries[0]?.id]));

  const toggleSubsidy = (subsidyId: number) => {
    const newSelected = new Set(selectedSubsidyIds);
    if (newSelected.has(subsidyId)) {
      newSelected.delete(subsidyId);
    } else {
      newSelected.add(subsidyId);
    }
    setSelectedSubsidyIds(newSelected);
  };

  const toggleBeneficiary = (beneficiaryId: number) => {
    const newOpen = new Set(openBeneficiaries);
    if (newOpen.has(beneficiaryId)) {
      newOpen.delete(beneficiaryId);
    } else {
      newOpen.add(beneficiaryId);
    }
    setOpenBeneficiaries(newOpen);
  };

  const addAllocation = (beneficiaryId: number, subsidyId: number, batchId: string, quantity: number) => {
    const batch = itemBatches.find((b) => b.id === batchId);
    const subsidy = subsidies.find((s) => s.id === subsidyId);
    if (!batch || !subsidy) return;

    setAllocations((prev) =>
      prev.map((alloc) => {
        if (alloc.beneficiaryId === beneficiaryId) {
          const subsidyAllocations = alloc.items[subsidyId] || [];
          return {
            ...alloc,
            items: {
              ...alloc.items,
              [subsidyId]: [
                ...subsidyAllocations,
                {
                  batchId,
                  batchCode: batch.batchCode,
                  location: batch.location,
                  quantity,
                  unitCost: subsidy.unitCost,
                },
              ],
            },
          };
        }
        return alloc;
      })
    );
  };

  const removeAllocation = (beneficiaryId: number, subsidyId: number, batchId: string) => {
    setAllocations((prev) =>
      prev.map((alloc) => {
        if (alloc.beneficiaryId === beneficiaryId) {
          const subsidyAllocations = (alloc.items[subsidyId] || []).filter(
            (item) => item.batchId !== batchId
          );
          const newItems = { ...alloc.items };
          if (subsidyAllocations.length === 0) {
            delete newItems[subsidyId];
          } else {
            newItems[subsidyId] = subsidyAllocations;
          }
          return { ...alloc, items: newItems };
        }
        return alloc;
      })
    );
  };

  const getBeneficiaryTotal = (beneficiaryId: number) => {
    const allocation = allocations.find((a) => a.beneficiaryId === beneficiaryId);
    if (!allocation) return 0;
    return Object.values(allocation.items).reduce((sum, items) => {
      return sum + items.reduce((itemSum, item) => itemSum + item.quantity * item.unitCost, 0);
    }, 0);
  };

  const grandTotal = allocations.reduce((sum, alloc) => {
    return (
      sum +
      Object.values(alloc.items).reduce((allocSum, items) => {
        return allocSum + items.reduce((itemSum, item) => itemSum + item.quantity * item.unitCost, 0);
      }, 0)
    );
  }, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select Items to Distribute</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subsidies.map((subsidy) => {
              const batchCount = itemBatches.filter((b) => b.subsidyId === subsidy.id).length;
              return (
                <Card
                  key={subsidy.id}
                  className={`cursor-pointer transition-all hover-elevate ${
                    selectedSubsidyIds.has(subsidy.id) ? "border-primary" : ""
                  }`}
                  onClick={() => toggleSubsidy(subsidy.id)}
                  data-testid={`card-subsidy-${subsidy.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedSubsidyIds.has(subsidy.id)}
                        onCheckedChange={() => toggleSubsidy(subsidy.id)}
                        onClick={(e) => e.stopPropagation()}
                        data-testid={`checkbox-subsidy-${subsidy.id}`}
                      />
                      <div className="flex-1">
                        <h3 className="font-medium">{subsidy.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {batchCount} batches • {subsidy.unit}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between p-4 bg-muted rounded-md">
        <div className="text-sm">
          <span className="font-medium">{selectedSubsidyIds.size}</span> items selected
        </div>
        <div className="text-sm font-medium">
          Total: ₱{grandTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Beneficiary Allocations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {beneficiaries.map((beneficiary) => {
            const allocation = allocations.find((a) => a.beneficiaryId === beneficiary.id);
            const total = getBeneficiaryTotal(beneficiary.id);
            const initials = beneficiary.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2);
            const isOpen = openBeneficiaries.has(beneficiary.id);

            return (
              <Card key={beneficiary.id} data-testid={`card-beneficiary-${beneficiary.id}`}>
                <CardContent className="p-4">
                  <Collapsible open={isOpen} onOpenChange={() => toggleBeneficiary(beneficiary.id)}>
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary font-medium">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium">{beneficiary.name}</h3>
                            <p className="text-xs text-muted-foreground">{beneficiary.rsbsaNumber} • {beneficiary.barangay}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {total > 0 && (
                              <Badge variant="secondary">
                                ₱{total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                              </Badge>
                            )}
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </Button>
                            </CollapsibleTrigger>
                          </div>
                        </div>

                        <CollapsibleContent className="mt-4 space-y-4">
                          {Array.from(selectedSubsidyIds).map((subsidyId) => (
                            <BeneficiarySubsidyAllocation
                              key={subsidyId}
                              beneficiary={beneficiary}
                              subsidy={subsidies.find((s) => s.id === subsidyId)!}
                              batches={itemBatches.filter((b) => b.subsidyId === subsidyId)}
                              allocations={allocation?.items[subsidyId] || []}
                              onAdd={(batchId, quantity) =>
                                addAllocation(beneficiary.id, subsidyId, batchId, quantity)
                              }
                              onRemove={(batchId) => removeAllocation(beneficiary.id, subsidyId, batchId)}
                            />
                          ))}
                        </CollapsibleContent>
                      </div>
                    </div>
                  </Collapsible>
                </CardContent>
              </Card>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(allocations.filter((a) => Object.keys(a.items).length > 0))}
          disabled={allocations.every((a) => Object.keys(a.items).length === 0)}
          data-testid="button-next"
        >
          Next: Review & Submit
        </Button>
      </div>
    </div>
  );
}

interface BeneficiarySubsidyAllocationProps {
  beneficiary: Beneficiary;
  subsidy: Subsidy;
  batches: ItemBatch[];
  allocations: BeneficiaryItemAllocation[];
  onAdd: (batchId: string, quantity: number) => void;
  onRemove: (batchId: string) => void;
}

function BeneficiarySubsidyAllocation({
  subsidy,
  batches,
  allocations,
  onAdd,
  onRemove,
}: BeneficiarySubsidyAllocationProps) {
  const [selectedBatch, setSelectedBatch] = useState("");
  const [quantity, setQuantity] = useState("");

  const handleAdd = () => {
    if (!selectedBatch || !quantity) return;
    onAdd(selectedBatch, parseFloat(quantity));
    setSelectedBatch("");
    setQuantity("");
  };

  return (
    <div className="p-3 bg-muted rounded-md space-y-3">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-primary" />
        <span className="font-medium text-sm">{subsidy.name}</span>
      </div>

      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-7">
          <Select value={selectedBatch} onValueChange={setSelectedBatch}>
            <SelectTrigger data-testid={`select-batch-${subsidy.id}`}>
              <SelectValue placeholder="Select batch" />
            </SelectTrigger>
            <SelectContent>
              {batches.map((batch) => (
                <SelectItem key={batch.id} value={batch.id}>
                  {batch.batchCode} - {batch.location} ({batch.availableQuantity} {subsidy.unit})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-3">
          <Input
            type="number"
            placeholder="Qty"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            min="0"
            step="0.01"
            data-testid={`input-quantity-${subsidy.id}`}
          />
        </div>
        <div className="col-span-2">
          <Button
            onClick={handleAdd}
            disabled={!selectedBatch || !quantity}
            className="w-full"
            size="icon"
            data-testid={`button-add-${subsidy.id}`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {allocations.length > 0 && (
        <div className="space-y-2">
          {allocations.map((alloc) => (
            <div
              key={alloc.batchId}
              className="flex items-center justify-between text-sm p-2 bg-background rounded"
            >
              <div>
                <span className="font-medium">{alloc.batchCode}</span>
                <span className="text-muted-foreground ml-2">• {alloc.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {alloc.quantity} {subsidy.unit}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => onRemove(alloc.batchId)}
                  data-testid={`button-remove-${alloc.batchId}`}
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
