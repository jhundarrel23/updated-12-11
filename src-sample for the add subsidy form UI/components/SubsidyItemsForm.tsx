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

interface SubsidyItemsFormProps {
  subsidies: Subsidy[];
  beneficiaryCount: number;
  onNext: (items: SubsidyItem[]) => void;
  onBack: () => void;
}

export default function SubsidyItemsForm({
  subsidies,
  beneficiaryCount,
  onNext,
  onBack,
}: SubsidyItemsFormProps) {
  const [items, setItems] = useState<SubsidyItem[]>([]);
  const [currentSubsidy, setCurrentSubsidy] = useState("");
  const [quantity, setQuantity] = useState("");

  const addItem = () => {
    if (!currentSubsidy || !quantity) return;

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

    setItems([...items, newItem]);
    setCurrentSubsidy("");
    setQuantity("");
  };

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const totalCost = items.reduce(
    (sum, item) => sum + item.quantity * item.unitCost * beneficiaryCount,
    0
  );

  return (
    <div className="space-y-6">
      <div className="p-4 bg-muted rounded-md">
        <p className="text-sm text-muted-foreground">
          Distribution for <span className="font-medium text-foreground">{beneficiaryCount}</span> beneficiaries
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 border rounded-md">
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

      {items.length > 0 ? (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subsidy Item</TableHead>
                <TableHead className="text-right">Qty/Beneficiary</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead>
                <TableHead className="text-right">Total Cost</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} data-testid={`row-subsidy-item-${item.id}`}>
                  <TableCell className="font-medium">{item.subsidyName}</TableCell>
                  <TableCell className="text-right">
                    {item.quantity} {item.unit}
                  </TableCell>
                  <TableCell className="text-right">
                    ₱{item.unitCost.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    ₱{(item.quantity * item.unitCost * beneficiaryCount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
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
                <TableCell colSpan={3} className="font-bold text-right">
                  Grand Total
                </TableCell>
                <TableCell className="font-bold text-right" data-testid="text-total-cost">
                  ₱{totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground border rounded-md">
          No subsidy items added yet. Add items above to continue.
        </div>
      )}

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          Back
        </Button>
        <Button
          onClick={() => onNext(items)}
          disabled={items.length === 0}
          data-testid="button-next"
        >
          Next: Review & Submit
        </Button>
      </div>
    </div>
  );
}
