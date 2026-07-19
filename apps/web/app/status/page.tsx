import { ApiHealthStatus } from "@/components/api-health-status";

export default function StatusPage() {
  return (
    <main className="page">
      <h1>System status</h1>
      <p>This page checks the versioned SRAS API liveness endpoint.</p>
      <ApiHealthStatus />
    </main>
  );
}
