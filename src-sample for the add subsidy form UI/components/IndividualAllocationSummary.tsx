import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Package, DollarSign, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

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

interface Beneficiary {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
}

interface SummaryData {
  programName: string;
  distributionDate: Date;
  beneficiaries: Beneficiary[];
  allocations: BeneficiaryAllocation[];
  remarks?: string;
}

interface IndividualAllocationSummaryProps {
  data: SummaryData;
  onSubmit: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
}

export default function IndividualAllocationSummary({
  data,
  onSubmit,
  onBack,
  isSubmitting = false,
}: IndividualAllocationSummaryProps) {
  const totalCost = data.allocations.reduce((sum, allocation) => {
    return (
      sum +
      allocation.items.reduce((itemSum, item) => itemSum + item.quantity * item.unitCost, 0)
    );
  }, 0);

  const totalItems = data.allocations.reduce((sum, allocation) => {
    return sum + allocation.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);

  const getBeneficiaryData = (beneficiaryId: number) => {
    return data.beneficiaries.find((b) => b.id === beneficiaryId);
  };

  const getBeneficiaryTotal = (allocation: BeneficiaryAllocation) => {
    return allocation.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Beneficiaries</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-beneficiaries">
              {data.allocations.length}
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
          <CardTitle>Individual Allocations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.allocations.map((allocation) => {
            const beneficiary = getBeneficiaryData(allocation.beneficiaryId);
            if (!beneficiary) return null;

            const initials = beneficiary.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2);

            const total = getBeneficiaryTotal(allocation);

            return (
              <Card key={allocation.beneficiaryId} data-testid={`allocation-${allocation.beneficiaryId}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary font-medium">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-medium text-sm">{beneficiary.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {beneficiary.rsbsaNumber}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          ₱{total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </Badge>
                      </div>
                      <div className="mt-3 space-y-1">
                        {allocation.items.map((item) => (
                          <div
                            key={item.subsidyId}
                            className="flex items-center justify-between text-sm p-2 bg-muted rounded"
                          >
                            <span>
                              {item.quantity} {item.unit} {item.subsidyName}
                            </span>
                            <span className="text-muted-foreground">
                              ₱
                              {(item.quantity * item.unitCost).toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex items-center justify-center p-4 bg-muted rounded-md">
        <Badge variant="secondary" className="text-sm">
          Ready to create individual allocation distribution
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
