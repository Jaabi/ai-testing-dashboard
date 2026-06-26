import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { TrendPoint } from "../api/client";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

type Props = {
  points: TrendPoint[];
  title?: string;
};

export function TrendChart({ points, title = "Pass / Fail Trends" }: Props) {
  const labels = points.map((point) => point.date);
  const data = {
    labels,
    datasets: [
      {
        label: "Passed",
        data: points.map((point) => point.passed),
        borderColor: "#22c55e",
        backgroundColor: "rgba(34,197,94,0.2)",
        tension: 0.3,
      },
      {
        label: "Failed",
        data: points.map((point) => point.failed),
        borderColor: "#ef4444",
        backgroundColor: "rgba(239,68,68,0.2)",
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h3 className="mb-4 text-lg font-semibold">{title}</h3>
      {points.length === 0 ? (
        <p className="text-sm text-slate-400">Upload test runs to see trends.</p>
      ) : (
        <Line
          data={data}
          options={{
            responsive: true,
            plugins: { legend: { labels: { color: "#cbd5e1" } } },
            scales: {
              x: { ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } },
              y: { ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } },
            },
          }}
        />
      )}
    </div>
  );
}
