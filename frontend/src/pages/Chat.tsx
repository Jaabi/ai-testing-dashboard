import { FormEvent, useState } from "react";
import { api, type ChatResponse } from "../api/client";
import { ChatPanel } from "../components/ChatPanel";

const DEFAULT_QUERY = "Why are my login tests failing on Chrome?";

export function Chat() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setFeedbackMessage(null);
    try {
      const result = await api.chat(query);
      setResponse(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Chat</h2>
        <p className="text-sm text-slate-400">Ask natural-language questions about your uploaded test failures.</p>
      </div>
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <label className="text-sm text-slate-400">Investigation query</label>
        <div className="mt-2 flex flex-col gap-3 md:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
          >
            {loading ? "Analyzing..." : "Ask AI"}
          </button>
        </div>
      </form>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {response && (
        <ChatPanel
          response={response}
          onFeedback={async (helpful) => {
            await api.feedback(response.id, helpful);
            setFeedbackMessage(helpful ? "Marked as helpful." : "Marked as not helpful.");
          }}
        />
      )}
      {feedbackMessage && <p className="text-sm text-emerald-400">{feedbackMessage}</p>}
    </div>
  );
}
