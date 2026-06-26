import type { ChatResponse } from "../api/client";

type Props = {
  response: ChatResponse;
  onFeedback: (helpful: boolean) => void;
};

export function ChatPanel({ response, onFeedback }: Props) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="text-lg font-semibold">Investigation Result</h3>
        <span className="rounded-full bg-cyan-500/20 px-3 py-1 text-xs text-cyan-300">
          Confidence {(response.confidence * 100).toFixed(0)}%
        </span>
      </div>
      <section className="space-y-4 text-sm leading-6 text-slate-200">
        <div>
          <p className="mb-1 font-medium text-slate-400">Root cause</p>
          <p>{response.root_cause}</p>
        </div>
        <div>
          <p className="mb-1 font-medium text-slate-400">Likely culprits</p>
          <ul className="list-disc pl-5">
            {response.likely_culprits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1 font-medium text-slate-400">Suggested fix</p>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-cyan-100">
            {response.suggested_fix}
          </pre>
        </div>
        {response.sources.length > 0 && (
          <div>
            <p className="mb-1 font-medium text-slate-400">Sources</p>
            <div className="space-y-2">
              {response.sources.map((source) => (
                <div key={`${source.run_id}-${source.test_name}`} className="rounded-lg bg-slate-950 p-3">
                  <p className="font-medium">{source.test_name}</p>
                  <p className="text-xs text-slate-400">Run #{source.run_id}</p>
                  <p className="mt-2 text-xs text-slate-300">{source.excerpt}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      <div className="mt-6 flex gap-3">
        <button
          onClick={() => onFeedback(true)}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400"
        >
          Helpful
        </button>
        <button
          onClick={() => onFeedback(false)}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          Not helpful
        </button>
      </div>
    </div>
  );
}
