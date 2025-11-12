import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, Package, DollarSign, Calendar } from "lucide-react";
import { format } from "date-fns";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface SubsidyItem {
  id: string;
  subsidyName: string;
  quantity: number;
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

interface SummaryData {
  programName: string;
  distributionDate: Date;
  batches: Batch[];
  allocations: BatchAllocation[];
  remarks?: string;
}

interface BatchDistributionSummaryProps {
  data: SummaryData;
  onSubmit: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
}

export default function BatchDistributionSummary({
  data,
  onSubmit,
  onBack,
  isSubmitting = false,
}: BatchDistributionSummaryProps) {
  const totalBeneficiaries = data.batches.reduce(
    (sum, batch) => sum + batch.beneficiaryIds.length,
    0
  );

  const getBatchTotal = (batchId: string) => {
    const batch = data.batches.find((b) => b.id === batchId);
    const allocation = data.allocations.find((a) => a.batchId === batchId);
    if (!batch || !allocation) return 0;
    return allocation.items.reduce(
      (sum, item) => sum + item.quantity * item.unitCost * batch.beneficiaryIds.length,
      0
    );
  };

  const totalCost = data.batches.reduce((sum, batch) => sum + getBatchTotal(batch.id), 0);

  const totalItems = data.allocations.reduce((sum, allocation) => {
    const batch = data.batches.find((b) => b.id === allocation.batchId);
    if (!batch) return sum;
    return (
      sum +
      allocation.items.reduce(
        (itemSum, item) => itemSum + item.quantity * batch.beneficiaryIds.length,
        0
      )
    );
  }, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Beneficiaries</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-beneficiaries">
              {totalBeneficiaries}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {data.batches.length} batches
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-items">
              {totalItems.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-cost">
              ₱{totalCost.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Date</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {format(data.distributionDate, "MMM d, yyyy")}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Program Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <span className="text-sm text-muted-foreground">Program Name</span>
            <p className="font-medium">{data.programName}</p>
          </div>
          {data.remarks && (
            <div>
              <span className="text-sm text-muted-foreground">Remarks</span>
              <p className="text-sm">{data.remarks}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Batch Allocations</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {data.batches.map((batch) => {
              const allocation = data.allocations.find((a) => a.batchId === batch.id);
              if (!allocation || allocation.items.length === 0) return null;

              return (
                <AccordionItem key={batch.id} value={batch.id}>
                  <AccordionTrigger data-testid={`accordion-batch-${batch.id}`}>
                    <div className="flex items-center gap-3 flex-1">
                      <span className="font-medium">{batch.name}</span>
                      <Badge variant="secondary">
                        {batch.beneficiaryIds.length} beneficiaries
                      </Badge>
                      <Badge variant="outline">
                        ₱{getBatchTotal(batch.id).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead className="text-right">Per Beneficiary</TableHead>
                          <TableHead className="text-right">Total Qty</TableHead>
                          <TableHead className="text-right">Unit Cost</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allocation.items.map((item) => (
                          <TableRow key={item.id}>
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
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center p-4 bg-muted rounded-md">
        <Badge variant="secondary" className="text-sm">
          Ready to create batch distribution record
        </Badge>
      </div>

      <div className="flex justify-between pt-4 border-t">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          data-testid="button-back"
        >
          Back
        </Button>
        <Button onClick={onSubmit} disabled={isSubmitting} data-testid="button-submit">
          {isSubmitting ? "Creating..." : "Create Distribution"}
        </Button>
      </div>
    </div>
  );
}
