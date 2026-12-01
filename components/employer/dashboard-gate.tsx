"use client";

import { RequireSession } from "@/components/demo/require-session";
import { EmployerDashboard } from "./dashboard";

export function EmployerDashboardGate() {
  return (
    <RequireSession roles={["employer_admin"]} next="/employer">
      {(session) => <EmployerDashboard session={session} />}
    </RequireSession>
  );
}
