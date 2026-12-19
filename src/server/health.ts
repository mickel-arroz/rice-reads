import "server-only";

export type HealthReport = {
  status: "ok";
  service: "rice-reads-server";
  checkedAt: string;
};

export function checkHealth(): HealthReport {
  return { status: "ok", service: "rice-reads-server", checkedAt: new Date().toISOString() };
}
