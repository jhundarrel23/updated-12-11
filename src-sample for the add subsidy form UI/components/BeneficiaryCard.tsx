import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

interface BeneficiaryCardProps {
  id: number;
  name: string;
  rsbsaNumber: string;
  barangay: string;
  contactNumber: string;
  commodities: string[];
  isSelected: boolean;
  onToggle: (id: number) => void;
}

export default function BeneficiaryCard({
  id,
  name,
  rsbsaNumber,
  barangay,
  contactNumber,
  commodities,
  isSelected,
  onToggle,
}: BeneficiaryCardProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card
      className={cn(
        "p-4 cursor-pointer transition-all hover-elevate",
        isSelected && "border-primary"
      )}
      onClick={() => onToggle(id)}
      data-testid={`card-beneficiary-${id}`}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggle(id)}
          onClick={(e) => e.stopPropagation()}
          data-testid={`checkbox-beneficiary-${id}`}
        />
        <Avatar className="h-10 w-10">
          <AvatarFallback className="bg-primary/10 text-primary font-medium">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate" data-testid={`text-beneficiary-name-${id}`}>
            {name}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{rsbsaNumber}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {barangay}
            </span>
            <span className="flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {contactNumber}
            </span>
          </div>
          <div className="flex flex-wrap gap-1 mt-2">
            {commodities.slice(0, 2).map((commodity, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {commodity}
              </Badge>
            ))}
            {commodities.length > 2 && (
              <Badge variant="secondary" className="text-xs">
                +{commodities.length - 2}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
