import { createFileRoute } from "@tanstack/react-router";
import { RestockScreen } from "@/features/restock/components/restock-screen";

export const Route = createFileRoute("/_protected_layout/_dashboard_layout/inventory/restock/")({
  component: RestockScreen
});
