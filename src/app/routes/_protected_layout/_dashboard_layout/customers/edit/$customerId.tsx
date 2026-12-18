import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { openEditSheet } from "@/features/edit-sheet/store";

/** Old link: editing now happens in a sheet over the customer page. */
export const Route = createFileRoute("/_protected_layout/_dashboard_layout/customers/edit/$customerId")({
  component: () => <OpenEditCustomer />,
});

function OpenEditCustomer() {
  const { customerId } = Route.useParams();
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/customers/$customerId", params: { customerId }, replace: true });
    openEditSheet({ kind: "customer", id: customerId });
  }, [navigate, customerId]);
  return null;
}
