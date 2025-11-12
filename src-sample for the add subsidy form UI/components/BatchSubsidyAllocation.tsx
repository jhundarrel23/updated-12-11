import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Plus, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SubsidyItem {
  id: string;
  subsidyId: string;
  subsidyName: string;
  quantity: number;
  unit: string;
  unitCost: number;
}

interface Subsidy {
  id: number;
  name: string;
  unit: string;
  unitCost: number;
}

interface Batch {
  id: string;
  name: string;
  beneficiaryIds: number[];
}

interface BatchAllocation {
  batchId: string;
  items: SubsidyItem[];
}

interface BatchSubsidyAllocationProps {
  subsidies: Subsidy[];
  batches: Batch[];
  onNext: (allocations: BatchAllocation[]) => void;
  onBack: () => void;
}

export default function BatchSubsidyAllocation({
  subsidies,
  batches,
  onNext,
  onBack,
}: BatchSubsidyAllocationProps) {
  const [allocations, setAllocations] = useState<BatchAllocation[]>(
    batches.map((batch) => ({ batchId: batch.id, items: [] }))
  );
  const [currentBatchId, setCurrentBatchId] = useState(batches[0]?.id || "");
  const [currentSubsidy, setCurrentSubsidy] = useState("");
  const [quantity, setQuantity] = useState("");

  const currentBatch = batches.find((b) => b.id === currentBatchId);
  const currentAllocation = allocations.find((a) => a.batchId === currentBatchId);

  const addItem = () => {
    if (!currentSubsidy || !quantity || !currentBatchId) return;

    const subsidy = subsidies.find((s) => s.id.toString() === currentSubsidy);
    if (!subsidy) return;

    const newItem: SubsidyItem = {
      id: Date.now().toString(),
      subsidyId: currentSubsidy,
      subsidyName: subsidy.name,
      quantity: parseFloat(quantity),
      unit: subsidy.unit,
      unitCost: subsidy.unitCost,
    };

    setAllocations(
      allocations.map((alloc) =>
        alloc.batchId === currentBatchId
          ? { ...alloc, items: [...alloc.items, newItem] }
          : alloc
      )
    );
    setCurrentSubsidy("");
    setQuantity("");
  };

  const removeItem = (itemId: string) => {
    setAllocations(
      allocations.map((alloc) =>
        alloc.batchId === currentBatchId
          ? { ...alloc, items: alloc.items.filter((item) => item.id !== itemId) }
          : alloc
      )
    );
  };

  const getBatchTotal = (batchId: string) => {
    const allocation = allocations.find((a) => a.batchId === batchId);
    const batch = batches.find((b) => b.id === batchId);
    if (!allocation || !batch) return 0;
    return allocation.items.reduce(
      (sum, item) => sum + item.quantity * item.unitCost * batch.beneficiaryIds.length,
      0
    );
  };

  const grandTotal = batches.reduce((sum, batch) => sum + getBatchTotal(batch.id), 0);

  return (
    <div className="space-y-6">
      <Tabs value={currentBatchId} onValueChange={setCurrentBatchId}>
        <TabsList className="w-full justify-start flex-wrap h-auto">
          {batches.map((batch) => (
            <TabsTrigger
              key={batch.id}
              value={batch.id}
              className="flex items-center gap-2"
              data-testid={`tab-batch-${batch.id}`}
            >
              {batch.name}
              <Badge variant="secondary" className="text-xs">
                {batch.beneficiaryIds.length} farmers
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {batches.map((batch) => {
          const allocation = allocations.find((a) => a.batchId === batch.id);
          return (
            <TabsContent key={batch.id} value={batch.id} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Add Subsidy Items for {batch.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-6">
                      <Label htmlFor="subsidy-select">Subsidy Item</Label>
                      <Select value={currentSubsidy} onValueChange={setCurrentSubsidy}>
                        <SelectTrigger id="subsidy-select" data-testid="select-subsidy">
                          <SelectValue placeholder="Select subsidy item" />
                        </SelectTrigger>
                        <SelectContent>
                          {subsidies.map((subsidy) => (
                            <SelectItem key={subsidy.id} value={subsidy.id.toString()}>
                              {subsidy.name} - ₱{subsidy.unitCost.toFixed(2)}/{subsidy.unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-4">
                      <Label htmlFor="quantity-input">Quantity per Beneficiary</Label>
                      <Input
                        id="quantity-input"
                        type="number"
                        placeholder="0"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        min="0"
                        step="0.01"
                        data-testid="input-quantity"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-end">
                      <Button
                        onClick={addItem}
                        disabled={!currentSubsidy || !quantity}
                        className="w-full"
                        data-testid="button-add-item"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {allocation && allocation.items.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Allocated Items ({allocation.items.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead className="text-right">Qty/Beneficiary</TableHead>
                          <TableHead className="text-right">Total Qty</TableHead>
                          <TableHead className="text-right">Unit Cost</TableHead>
                          <TableHead className="text-right">Total Cost</TableHead>
                          <TableHead className="w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allocation.items.map((item) => (
                          <TableRow key={item.id} data-testid={`row-item-${item.id}`}>
                            <TableCell className="font-medium">{item.subsidyName}</TableCell>
                            <TableCell className="text-right">
                              {item.quantity} {item.unit}
                            </TableCell>
                            <TableCell className="text-right">
                              {(item.quantity * batch.beneficiaryIds.length).toLocaleString()}{" "}
                              {item.unit}
                            </TableCell>
                            <TableCell className="text-right">
                              ₱{item.unitCost.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right">
                              ₱
                              {(
                                item.quantity *
                                item.unitCost *
                                batch.beneficiaryIds.length
                              ).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.id)}
                                data-testid={`button-remove-${item.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow>
                          <TableCell colSpan={4} className="font-bold text-right">
                            Batch Total
                          </TableCell>
                          <TableCell className="font-bold text-right">
                            ₱
                            {getBatchTotal(batch.id).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ) : (
                <div className="text-center py-12 text-muted-foreground border rounded-md">
                  No items allocated to this batch yet.
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      <Card className="bg-muted">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Grand Total (All Batches)</span>
            <span className="text-2xl font-bold" data-testid="text-grand-total">
              ₱{grandTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(allocations.filter((a) => a.items.length > 0))}
          disabled={allocations.every((a) => a.items.length === 0)}
          data-testid="button-next"
        >
          Next: Review & Submit
        </Button>
      </div>
    </div>
  );
}
