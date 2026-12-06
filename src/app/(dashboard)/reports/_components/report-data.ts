import { getOverviewTotals, getReportTotals } from "@/lib/backend-dashboard";

export function getAdminReport(accessToken: string) {
  return Promise.all([getReportTotals(accessToken), getOverviewTotals(accessToken)]);
}
