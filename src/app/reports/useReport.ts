"use client";

// Loads one accounting report for the organisation being worked in. `run`
// fetches with the filters given; the first run happens on load.
import { useCallback, useEffect, useState } from "react";
import apiService from "../../services/axiosService";

export default function useReport(url: string, initialParams: () => Record<string, any>, errorText: string) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState<string>("");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(localStorage.getItem("organization_id"));
  }, []);

  const run = useCallback(
    async (params: Record<string, any>) => {
      if (!orgId) return;
      setLoading(true);
      setError("");
      try {
        const res = await apiService({ method: "GET", url, params: { org_id: orgId, ...params } });
        setReport(res.data?.data || null);
      } catch (err: any) {
        setReport(null);
        setError(err?.message || errorText);
      } finally {
        setLoading(false);
      }
    },
    [orgId, url, errorText]
  );

  useEffect(() => {
    if (!orgId) return;
    run(initialParams());
    apiService({ method: "GET", url: `/api/v1/organization/${orgId}` })
      .then((res) => setOrgName(res.data?.data?.org_name || ""))
      .catch(() => {});
    // Only on first load; later runs come from the Run Report button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  return { orgId, orgName, report, loading, error, run };
}
