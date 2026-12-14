import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

const badgeVariants = cva(
  "inline-flex items-center px-2.5 py-0.5 border rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 font-semibold text-xs transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        "info-primary":
          "bg-primary/10 border-primary/30 rounded-full text-primary/70",
        "info-green":
          "bg-success-soft border-success rounded-full text-success",
        "info-dark-green":
          "bg-success-soft border-success rounded-full text-success",
        "info-amber-dark":
          "bg-warning-soft border-warning rounded-full text-warning",
        "info-amber":
          "bg-warning-soft border-warning rounded-full text-warning",
        "info-orange":
          "bg-warning-soft border-warning rounded-full text-warning",
        "info-blue": "bg-muted border-foreground rounded-full text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";
  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
