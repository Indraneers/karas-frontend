import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  children?: React.ReactNode;
  className?: string;
}

/**
 * Page header bar from the design language: 60px, full panel width, hairline
 * under it, sticky while the page scrolls. The page title (an H1 inside) is
 * set small and bold here; actions sit at the right (`justify-between`).
 */
export function SectionHeader({ className, children }: SectionHeaderProps) {
  return (
    <div
      data-section-header
      className={cn(
        "sticky -top-4 lg:-top-6 z-20 -mx-4 -mt-4 mb-6 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b bg-card/90 px-4 backdrop-blur-md lg:-mx-6 lg:-mt-6 lg:px-6",
        "[&_p]:hidden [&_h1]:text-[15px] [&_h1]:font-semibold [&_h1]:tracking-normal [&_h1]:lg:text-[15px]",
        className
      )}
    >
      {children}
    </div>
  );
}
