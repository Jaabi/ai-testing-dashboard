import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type TestRun, type TestRunDetail } from "../api/client";

export function Tests() {
  const { id } = useParams();
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [detail, setDetail] = useState<TestRunDetail | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      api
        .getTest(Number(id))
        .then(setDetail)
        .catch((err) => setError(err instanceof Error ? err.message : "Failed to load run"));
      return;
    }
    api
      .listTests()
      .then((data) => setRuns(data.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load tests"));
  }, [id]);

  const filtered = useMemo(
    () => runs.filter((run) => run.filename.toLowerCase().includes(search.toLowerCase())),
    [runs, search],
  );

  if (id && detail) {
    const failures = detail.test_cases.filter((testCase) => testCase.status === "failed");
    return (
      <div className="space-y-6">
        <div>
          <Link to="/tests" className="text-sm text-cyan-400 hover:text-cyan-300">
            Back to tests
          </Link>
          <h2 className="mt-2 text-2xl font-semibold">{detail.filename}</h2>
          <p className="text-sm text-slate-400">
            {detail.passed} passed, {detail.failed} failed, {detail.skipped} skipped
          </p>
        </div>
        <div className="space-y-4">
          {failures.map((testCase) => (
            <div key={testCase.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="font-medium text-red-300">{testCase.name}</p>
              <p className="mt-2 text-sm text-slate-300">{testCase.message}</p>
              {testCase.stack_trace && (
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-300">
                  {testCase.stack_trace}
                </pre>
              )}
            </div>
          ))}
          {!failures.length && <p className="text-slate-400">No failing tests in this run.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Tests</h2>
        <p className="text-sm text-slate-400">Search uploaded test runs and inspect failures.</p>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by filename..."
        className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
      />
      <div className="space-y-3">
        {filtered.map((run) => (
          <Link
            key={run.id}
            to={`/tests/${run.id}`}
            className="block rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-cyan-500/40"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">{run.filename}</p>
                <p className="text-sm text-slate-400">{new Date(run.uploaded_at).toLocaleString()}</p>
              </div>
              <div className="text-sm">
                <span className="text-emerald-400">{run.passed} passed</span>
                <span className="mx-2 text-slate-600">|</span>
                <span className="text-red-400">{run.failed} failed</span>
              </div>
            </div>
          </Link>
        ))}
        {!filtered.length && <p className="text-slate-400">No matching test runs.</p>}
      </div>
    </div>
  );
}
