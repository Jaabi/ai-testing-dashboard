const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export type User = {
  id: number;
  email: string;
  created_at: string;
};

export type TestRun = {
  id: number;
  filename: string;
  framework: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  uploaded_at: string;
};

export type TestCase = {
  id: number;
  name: string;
  status: string;
  duration_ms?: number | null;
  message?: string | null;
  stack_trace?: string | null;
};

export type TestRunDetail = TestRun & {
  test_cases: TestCase[];
};

export type ChatResponse = {
  id: number;
  query: string;
  root_cause: string;
  likely_culprits: string[];
  suggested_fix: string;
  confidence: number;
  sources: Array<{
    test_name: string;
    run_id: number;
    status: string;
    excerpt: string;
  }>;
  raw_response: string;
};

export type TrendPoint = {
  date: string;
  passed: number;
  failed: number;
};

export type DashboardSummary = {
  total_runs: number;
  total_tests: number;
  total_passed: number;
  total_failed: number;
  recent_runs: TestRun[];
};

function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem("token", token);
  } else {
    localStorage.removeItem("token");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || response.statusText);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text() as T;
}

export const api = {
  register: (email: string, password: string) =>
    request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: async (email: string, password: string) => {
    const data = await request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(data.access_token);
    return data;
  },
  me: () => request<User>("/auth/me"),
  logout: () => {
    setToken(null);
  },
  upload: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<{ run_id: number; message: string; total: number; passed: number; failed: number }>(
      "/upload",
      { method: "POST", body },
    );
  },
  listTests: () => request<{ items: TestRun[]; total: number }>("/tests"),
  getTest: (id: number) => request<TestRunDetail>(`/tests/${id}`),
  summary: () => request<DashboardSummary>("/tests/summary"),
  chat: (query: string) =>
    request<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify({ query }),
    }),
  feedback: (id: number, helpful: boolean) =>
    request<{ status: string }>(`/chat/${id}/feedback`, {
      method: "POST",
      body: JSON.stringify({ helpful }),
    }),
  trends: (days = 30) => request<{ points: TrendPoint[] }>(`/reports/trends?days=${days}`),
  exportReport: (runId: number) => request<string>(`/reports/export/${runId}`),
};
