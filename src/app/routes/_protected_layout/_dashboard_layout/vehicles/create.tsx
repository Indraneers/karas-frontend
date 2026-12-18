import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { openEditSheet } from "@/features/edit-sheet/store";

/** Old link: the form now lives in a sheet over the vehicle list. */
export const Route = createFileRoute("/_protected_layout/_dashboard_layout/vehicles/create")({
  component: () => <OpenNewVehicle />,
});

function OpenNewVehicle() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/vehicles", replace: true });
    openEditSheet({ kind: "vehicle" });
  }, [navigate]);
  return null;
}
