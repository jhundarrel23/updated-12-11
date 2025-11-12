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
import { Search, Filter, Plus, Trash2, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Beneficiary {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
  commodities: string[];
}

interface Subsidy {
  id: number;
  name: string;
  unit: string;
  unitCost: number;
}

interface AllocatedItem {
  subsidyId: number;
  subsidyName: string;
  quantity: number;
  unit: string;
  unitCost: number;
}

interface BeneficiaryAllocation {
  beneficiaryId: number;
  items: AllocatedItem[];
}

interface BeneficiaryAllocationProps {
  beneficiaries: Beneficiary[];
  subsidies: Subsidy[];
  onNext: (allocations: BeneficiaryAllocation[]) => void;
  onBack: () => void;
}

export default function BeneficiaryAllocation({
  beneficiaries,
  subsidies,
  onNext,
  onBack,
}: BeneficiaryAllocationProps) {
  const [allocations, setAllocations] = useState<BeneficiaryAllocation[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<number | null>(null);
  const [currentSubsidy, setCurrentSubsidy] = useState("");
  const [quantity, setQuantity] = useState("");

  const getBeneficiaryAllocation = (beneficiaryId: number) => {
    return allocations.find((a) => a.beneficiaryId === beneficiaryId);
  };

  const openAllocationDialog = (beneficiaryId: number) => {
    setSelectedBeneficiary(beneficiaryId);
    setCurrentSubsidy("");
    setQuantity("");
  };

  const addItemToBeneficiary = () => {
    if (!selectedBeneficiary || !currentSubsidy || !quantity) return;

    const subsidy = subsidies.find((s) => s.id.toString() === currentSubsidy);
    if (!subsidy) return;

    const newItem: AllocatedItem = {
      subsidyId: subsidy.id,
      subsidyName: subsidy.name,
      quantity: parseFloat(quantity),
      unit: subsidy.unit,
      unitCost: subsidy.unitCost,
    };

    setAllocations((prev) => {
      const existing = prev.find((a) => a.beneficiaryId === selectedBeneficiary);
      if (existing) {
        return prev.map((a) =>
          a.beneficiaryId === selectedBeneficiary
            ? { ...a, items: [...a.items, newItem] }
            : a
        );
      } else {
        return [...prev, { beneficiaryId: selectedBeneficiary, items: [newItem] }];
      }
    });

    setCurrentSubsidy("");
    setQuantity("");
  };

  const removeItemFromBeneficiary = (beneficiaryId: number, subsidyId: number) => {
    setAllocations((prev) =>
      prev.map((a) =>
        a.beneficiaryId === beneficiaryId
          ? { ...a, items: a.items.filter((item) => item.subsidyId !== subsidyId) }
          : a
      ).filter((a) => a.items.length > 0)
    );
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

  const getBeneficiaryTotal = (beneficiaryId: number) => {
    const allocation = getBeneficiaryAllocation(beneficiaryId);
    if (!allocation) return 0;
    return allocation.items.reduce(
      (sum, item) => sum + item.quantity * item.unitCost,
      0
    );
  };

  const grandTotal = allocations.reduce((sum, allocation) => {
    return (
      sum +
      allocation.items.reduce((itemSum, item) => itemSum + item.quantity * item.unitCost, 0)
    );
  }, 0);

  const totalBeneficiariesWithItems = allocations.filter(a => a.items.length > 0).length;

  const selectedBeneficiaryData = beneficiaries.find(
    (b) => b.id === selectedBeneficiary
  );

  const selectedBeneficiaryAllocation = selectedBeneficiary
    ? getBeneficiaryAllocation(selectedBeneficiary)
    : null;

  return (
    <div className="space-y-6">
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
          <SelectTrigger className="w-full md:w-48" data-testid="select-barangay-filter">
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

      <div className="flex items-center justify-between p-4 bg-muted rounded-md">
        <div className="text-sm">
          <span className="font-medium">{totalBeneficiariesWithItems}</span> beneficiaries with allocations
          <span className="text-muted-foreground ml-2">
            • Total: ₱{grandTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {filteredBeneficiaries.map((beneficiary) => {
          const allocation = getBeneficiaryAllocation(beneficiary.id);
          const total = getBeneficiaryTotal(beneficiary.id);
          const initials = beneficiary.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);

          return (
            <Card
              key={beneficiary.id}
              className="hover-elevate"
              data-testid={`card-beneficiary-${beneficiary.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm" data-testid={`text-name-${beneficiary.id}`}>
                          {beneficiary.name}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {beneficiary.rsbsaNumber}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span>{beneficiary.barangay}</span>
                          <span>{beneficiary.contactNumber}</span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => openAllocationDialog(beneficiary.id)}
                        data-testid={`button-allocate-${beneficiary.id}`}
                      >
                        <Package className="h-3 w-3 mr-1" />
                        Allocate Items
                      </Button>
                    </div>

                    {allocation && allocation.items.length > 0 && (
                      <div className="mt-3 p-3 bg-muted rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium">Allocated Items</span>
                          <Badge variant="secondary" className="text-xs">
                            ₱{total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </Badge>
                        </div>
                        <div className="space-y-1">
                          {allocation.items.map((item) => (
                            <div
                              key={item.subsidyId}
                              className="flex items-center justify-between text-xs"
                              data-testid={`item-${beneficiary.id}-${item.subsidyId}`}
                            >
                              <span>
                                {item.quantity} {item.unit} {item.subsidyName}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-muted-foreground">
                                  ₱{(item.quantity * item.unitCost).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5"
                                  onClick={() =>
                                    removeItemFromBeneficiary(beneficiary.id, item.subsidyId)
                                  }
                                  data-testid={`button-remove-${beneficiary.id}-${item.subsidyId}`}
                                >
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredBeneficiaries.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No beneficiaries found matching your criteria.
        </div>
      )}

      <Dialog
        open={selectedBeneficiary !== null}
        onOpenChange={(open) => !open && setSelectedBeneficiary(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Allocate Items to {selectedBeneficiaryData?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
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
                <Label htmlFor="quantity-input">Quantity</Label>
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
                  onClick={addItemToBeneficiary}
                  disabled={!currentSubsidy || !quantity}
                  className="w-full"
                  data-testid="button-add-item"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {selectedBeneficiaryAllocation && selectedBeneficiaryAllocation.items.length > 0 && (
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Unit Cost</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedBeneficiaryAllocation.items.map((item) => (
                      <TableRow key={item.subsidyId}>
                        <TableCell className="font-medium">{item.subsidyName}</TableCell>
                        <TableCell className="text-right">
                          {item.quantity} {item.unit}
                        </TableCell>
                        <TableCell className="text-right">
                          ₱{item.unitCost.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          ₱{(item.quantity * item.unitCost).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              removeItemFromBeneficiary(selectedBeneficiary!, item.subsidyId)
                            }
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(allocations.filter((a) => a.items.length > 0))}
          disabled={allocations.filter((a) => a.items.length > 0).length === 0}
          data-testid="button-next"
        >
          Next: Review & Submit ({totalBeneficiariesWithItems})
        </Button>
      </div>
    </div>
  );
}
