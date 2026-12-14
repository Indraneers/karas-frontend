import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

// One tag shape everywhere (design language): square 5px, 24px tall, soft fill,
// no border, no pill, no dot. Colour says the meaning, never decoration.
const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-[5px] border-0 px-2 text-xs font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-danger-soft text-destructive",
        outline: "bg-secondary text-foreground",
        "info-primary": "bg-secondary text-foreground",
        "info-green": "bg-success-soft text-success",
        "info-dark-green": "bg-success-soft text-success",
        "info-amber-dark": "bg-warning-soft text-warning",
        "info-amber": "bg-warning-soft text-warning",
        "info-orange": "bg-warning-soft text-warning",
        "info-blue": "bg-secondary text-foreground",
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
