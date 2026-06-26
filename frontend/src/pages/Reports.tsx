import { useEffect, useState } from "react";
import { api, type TestRun, type TrendPoint } from "../api/client";
import { TrendChart } from "../components/TrendChart";

export function Reports() {
  const [days, setDays] = useState(30);
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [exportText, setExportText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.trends(days), api.listTests()])
      .then(([trendData, testData]) => {
        setPoints(trendData.points);
        setRuns(testData.items);
        if (testData.items[0]) {
          setSelectedRunId(testData.items[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load reports"));
  }, [days]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Reports</h2>
          <p className="text-sm text-slate-400">Track pass/fail trends and export investigation summaries.</p>
        </div>
        <select
          value={days}
          onChange={(event) => setDays(Number(event.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <TrendChart points={points} title={`Trends (${days} days)`} />
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h3 className="text-lg font-semibold">Export report</h3>
        <div className="mt-4 flex flex-col gap-3 md:flex-row">
          <select
            value={selectedRunId ?? ""}
            onChange={(event) => setSelectedRunId(Number(event.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            {runs.map((run) => (
              <option key={run.id} value={run.id}>
                {run.filename}
              </option>
            ))}
          </select>
          <button
            onClick={async () => {
              if (!selectedRunId) return;
              const text = await api.exportReport(selectedRunId);
              setExportText(text);
            }}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400"
          >
            Export markdown
          </button>
        </div>
        {exportText && (
          <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-300">{exportText}</pre>
        )}
      </div>
    </div>
  );
}
