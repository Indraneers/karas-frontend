import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { openEditSheet } from "@/features/edit-sheet/store";

/** Old link: editing now happens in a sheet over the vehicle page. */
export const Route = createFileRoute("/_protected_layout/_dashboard_layout/vehicles/edit/$vehicleId")({
  component: () => <OpenEditVehicle />,
});

function OpenEditVehicle() {
  const { vehicleId } = Route.useParams();
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/vehicles/$vehicleId", params: { vehicleId }, replace: true });
    openEditSheet({ kind: "vehicle", id: vehicleId });
  }, [navigate, vehicleId]);
  return null;
}
