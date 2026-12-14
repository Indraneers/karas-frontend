import { InvoiceDocument } from "@/features/invoice/components/invoice-document";
import { getSaleById } from "@/features/sale/api/sale";
import { useQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { getConfig } from "@/features/app-config/api/app-config";
import { useTr } from "@/lib/i18n";

interface InvoiceSearch {
  print: boolean;
}

export const Route = createFileRoute("/_protected_layout/invoice/$saleId")({
  component: () => <InvoicePage />,
  validateSearch: (search: Record<string, unknown>): InvoiceSearch => {
    return {
      print: Boolean(search.print) || false,
    };
  },
});

export function InvoicePage() {
  const { saleId } = Route.useParams();
  const { print } = Route.useSearch();
  const tr = useTr();

  const [saleQuery, configQuery] = useQueries({
    queries: [
      {
        queryKey: ["sale-" + saleId],
        queryFn: () => getSaleById(saleId),
      },
      {
        queryKey: ["config"],
        queryFn: () => getConfig(),
      },
    ],
  });

  const contentRef = useRef<HTMLDivElement>(null);
  const reactToPrintFn = useReactToPrint({
    contentRef,
    onAfterPrint: () => {
      window.close();
    },
  });

  const [isReadyToPrint, setIsReadyToPrint] = useState(false);

  useEffect(() => {
    if (print && saleQuery.isSuccess && configQuery.isSuccess) {
      const raf = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          setIsReadyToPrint(true);
        });
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [configQuery.isSuccess, print, saleQuery.isSuccess]);

  useEffect(() => {
    if (isReadyToPrint) {
      reactToPrintFn();
    }
  }, [isReadyToPrint, reactToPrintFn]);

  if (saleQuery.isError || configQuery.isError) {
    return tr("error");
  }

  if (saleQuery.isLoading || configQuery.isError) {
    return tr("loading");
  }

  if (!saleQuery.data || !configQuery.data) {
    return tr("empty");
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-neutral-100 py-8 text-black print:bg-white print:py-0">
      <div className="shadow-[0_2px_24px_rgba(0,0,0,0.08)] print:shadow-none">
        <InvoiceDocument ref={contentRef} sale={saleQuery.data} config={configQuery.data} />
      </div>
    </div>
  );
}
