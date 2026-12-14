import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex bg-card border border-input rounded-[10px] h-10 focus-visible:outline-none focus-visible:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring/40 file:bg-transparent disabled:opacity-50 px-3 py-1.5 file:border-0 w-full file:font-medium placeholder:text-muted-foreground file:text-foreground md:text-sm file:text-sm text-base transition-colors disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}
Input.displayName = "Input";

export { Input };
