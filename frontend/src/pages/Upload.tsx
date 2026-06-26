import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { FileDropzone } from "../components/FileDropzone";

export function Upload() {
  const [result, setResult] = useState<{ run_id: number; message: string } | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Upload</h2>
        <p className="text-sm text-slate-400">Drop JUnit XML or JSON test results to index failures for AI chat.</p>
      </div>
      <FileDropzone
        onUpload={async (file) => {
          const response = await api.upload(file);
          setResult({ run_id: response.run_id, message: response.message });
        }}
      />
      {result && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="font-medium text-emerald-300">Upload complete</p>
          <p className="mt-2 text-sm text-slate-200">{result.message}</p>
          <div className="mt-4 flex gap-3">
            <Link to="/chat" className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950">
              Investigate in Chat
            </Link>
            <Link
              to={`/tests/${result.run_id}`}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"
            >
              View run details
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
