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

interface SummaryData {
  programName: string;
  distributionDate: Date;
  beneficiaryCount: number;
  items: Array<{
    id: string;
    subsidyName: string;
    quantity: number;
    unit: string;
    unitCost: number;
  }>;
  remarks?: string;
}

interface DistributionSummaryProps {
  data: SummaryData;
  onSubmit: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
}

export default function DistributionSummary({
  data,
  onSubmit,
  onBack,
  isSubmitting = false,
}: DistributionSummaryProps) {
  const totalCost = data.items.reduce(
    (sum, item) => sum + item.quantity * item.unitCost * data.beneficiaryCount,
    0
  );

  const totalItems = data.items.reduce(
    (sum, item) => sum + item.quantity * data.beneficiaryCount,
    0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Beneficiaries</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-beneficiary-count">
              {data.beneficiaryCount}
            </div>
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
            <div className="text-2xl font-bold" data-testid="text-summary-total-cost">
              ₱{totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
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
          <CardTitle>Subsidy Items Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Per Beneficiary</TableHead>
                <TableHead className="text-right">Total Quantity</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead>
                <TableHead className="text-right">Total Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.subsidyName}</TableCell>
                  <TableCell className="text-right">
                    {item.quantity} {item.unit}
                  </TableCell>
                  <TableCell className="text-right">
                    {(item.quantity * data.beneficiaryCount).toLocaleString()} {item.unit}
                  </TableCell>
                  <TableCell className="text-right">₱{item.unitCost.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    ₱{(item.quantity * item.unitCost * data.beneficiaryCount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center p-4 bg-muted rounded-md">
        <Badge variant="secondary" className="text-sm">
          Ready to create distribution record
        </Badge>
      </div>

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={onBack} disabled={isSubmitting} data-testid="button-back">
          Back
        </Button>
        <Button onClick={onSubmit} disabled={isSubmitting} data-testid="button-submit">
          {isSubmitting ? "Creating..." : "Create Distribution"}
        </Button>
      </div>
    </div>
  );
}
