"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface TrendPoint {
  date: string;
  production: number;
  dispatch: number;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export default function TrendChart({ data }: { data: TrendPoint[] }) {
  const chartData = [...data]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((d) => ({ ...d, label: formatDate(d.date) }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1A1D2310" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#1A1D2399" }}
            tickLine={false}
            axisLine={{ stroke: "#1A1D2315" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#1A1D2399" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #1A1D2315",
              fontSize: 12,
              fontFamily: "var(--font-sans)",
            }}
          />
          <Line
            type="monotone"
            dataKey="production"
            name="Production"
            stroke="#3B6EA8"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="dispatch"
            name="Dispatch"
            stroke="#5C8A6B"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}