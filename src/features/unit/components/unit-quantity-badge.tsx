import { T } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { convertVariableQuantityToDiscreteQuantity, convertVariableQuantityToDisplayQuantity } from "../util/convert";

interface UnitQuantityBadgeProps {
  variable: boolean;
  baseUnit: string;
  quantity: number;
  toBaseUnit: number;
}

export function UnitQuantityBadge({ variable, baseUnit, quantity, toBaseUnit }: UnitQuantityBadgeProps) {
  return (
    <Badge variant="outline">
      {
        variable &&
      <>
        <T vars={{ n: convertVariableQuantityToDiscreteQuantity(quantity, toBaseUnit) }}>{"{n} Qty"}</T>
        {' '}({convertVariableQuantityToDisplayQuantity(quantity)}{baseUnit})
      </>
      }
      {
        !variable &&
      <T vars={{ n: convertVariableQuantityToDiscreteQuantity(quantity, toBaseUnit) }}>{"{n} Qty"}</T>
      }
    </Badge>
  );
}
