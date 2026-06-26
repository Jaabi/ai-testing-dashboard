import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type DashboardSummary, type TrendPoint } from "../api/client";
import { TrendChart } from "../components/TrendChart";

export function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.summary(), api.trends(7)])
      .then(([summaryData, trendData]) => {
        setSummary(summaryData);
        setTrends(trendData.points);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard"));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Dashboard</h2>
        <p className="text-sm text-slate-400">Recent test runs and pass/fail trends.</p>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {summary && (
        <div className="grid gap-4 md:grid-cols-4">
          {[
            ["Runs", summary.total_runs],
            ["Tests", summary.total_tests],
            ["Passed", summary.total_passed],
            ["Failed", summary.total_failed],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-2 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}
      <TrendChart points={trends} title="Last 7 days" />
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Recent runs</h3>
          <Link to="/upload" className="text-sm text-cyan-400 hover:text-cyan-300">
            Upload results
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="pb-3 pr-4">File</th>
                <th className="pb-3 pr-4">Passed</th>
                <th className="pb-3 pr-4">Failed</th>
                <th className="pb-3">Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {summary?.recent_runs.map((run) => (
                <tr key={run.id} className="border-t border-slate-800">
                  <td className="py-3 pr-4">
                    <Link to={`/tests/${run.id}`} className="text-cyan-400 hover:text-cyan-300">
                      {run.filename}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-emerald-400">{run.passed}</td>
                  <td className="py-3 pr-4 text-red-400">{run.failed}</td>
                  <td className="py-3">{new Date(run.uploaded_at).toLocaleString()}</td>
                </tr>
              ))}
              {!summary?.recent_runs.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-slate-400">
                    No test runs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
