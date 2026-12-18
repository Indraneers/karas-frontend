import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { openEditSheet } from "@/features/edit-sheet/store";

/** Old link: the form now lives in a sheet over the customer list. */
export const Route = createFileRoute("/_protected_layout/_dashboard_layout/customers/create")({
  component: () => <OpenNewCustomer />,
});

function OpenNewCustomer() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/customers", replace: true });
    openEditSheet({ kind: "customer" });
  }, [navigate]);
  return null;
}
