"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ProductRow {
  sku: string;
  balance: number;
}

export default function BalanceBarChart({ data }: { data: ProductRow[] }) {
  const chartData = [...data]
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 8);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1A1D2310" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#1A1D2399" }}
            tickLine={false}
            axisLine={{ stroke: "#1A1D2315" }}
          />
          <YAxis
            type="category"
            dataKey="sku"
            tick={{ fontSize: 11, fill: "#1A1D23CC" }}
            tickLine={false}
            axisLine={false}
            width={100}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #1A1D2315",
              fontSize: 12,
              fontFamily: "var(--font-sans)",
            }}
          />
          <Bar dataKey="balance" name="In stock" fill="#D98E3F" radius={[0, 4, 4, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}