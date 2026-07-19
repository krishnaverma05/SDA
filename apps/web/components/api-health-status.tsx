"use client";

import { useEffect, useState } from "react";

type Status = "checking" | "available" | "unavailable";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export function ApiHealthStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiBaseUrl}/health/live`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Service unavailable");
        setStatus("available");
      })
      .catch(() => setStatus("unavailable"));
    return () => controller.abort();
  }, []);

  const labels: Record<Status, string> = {
    checking: "Checking API…",
    available: "API is available.",
    unavailable: "API is unavailable. Start the local API service and try again.",
  };

  return <p className="card" role="status">{labels[status]}</p>;
}
