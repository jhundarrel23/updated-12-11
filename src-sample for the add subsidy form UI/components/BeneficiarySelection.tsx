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
import { Search, Filter } from "lucide-react";
import BeneficiaryCard from "./BeneficiaryCard";

interface Beneficiary {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
  commodities: string[];
}

interface BeneficiarySelectionProps {
  beneficiaries: Beneficiary[];
  onNext: (selectedIds: number[]) => void;
  onBack: () => void;
}

export default function BeneficiarySelection({
  beneficiaries,
  onNext,
  onBack,
}: BeneficiarySelectionProps) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");

  const toggleBeneficiary = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAll = () => {
    setSelectedIds(new Set(filteredBeneficiaries.map((b) => b.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.rsbsaNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBarangay = barangayFilter === "all" || b.barangay === barangayFilter;
    return matchesSearch && matchesBarangay;
  });

  const barangays = Array.from(new Set(beneficiaries.map((b) => b.barangay)));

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

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={selectAll}
            data-testid="button-select-all"
          >
            Select All
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearSelection}
            data-testid="button-clear-selection"
          >
            Clear Selection
          </Button>
        </div>
        <Badge variant="secondary" className="text-sm" data-testid="text-selection-count">
          {selectedIds.size} selected
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBeneficiaries.map((beneficiary) => (
          <BeneficiaryCard
            key={beneficiary.id}
            {...beneficiary}
            isSelected={selectedIds.has(beneficiary.id)}
            onToggle={toggleBeneficiary}
          />
        ))}
      </div>

      {filteredBeneficiaries.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No beneficiaries found matching your criteria.
        </div>
      )}

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(Array.from(selectedIds))}
          disabled={selectedIds.size === 0}
          data-testid="button-next"
        >
          Next: Allocate Items ({selectedIds.size})
        </Button>
      </div>
    </div>
  );
}
