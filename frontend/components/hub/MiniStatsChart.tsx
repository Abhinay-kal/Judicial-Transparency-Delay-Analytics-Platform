"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

interface MiniStatsChartProps {
  value: number;
  average: number;
  label?: string;
  isPercentage?: boolean;
}

export function MiniStatsChart({ value, average, label, isPercentage = false }: MiniStatsChartProps) {
  const data = [
    {
      name: "Subject",
      val: value,
      fill: value > average ? "#e11d48" : "#0ea5e9", // Red if higher (assuming higher is worse for delays), blue otherwise
    },
    {
      name: "Avg",
      val: average,
      fill: "#94a3b8", // Slate
    },
  ];

  const formatTick = (val: number) => {
    if (isPercentage) return `${(val * 100).toFixed(0)}%`;
    return val.toString();
  };

  return (
    <div className="h-20 w-full relative">
      {label && <p className="text-[10px] text-ink/50 absolute -top-4 left-0">{label}</p>}
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <XAxis type="number" hide domain={[0, 'dataMax + 0.1']} />
          <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#64748b" }} />
          <Tooltip 
            cursor={{ fill: 'transparent' }} 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-white border border-ink/10 rounded shadow-sm p-1 text-xs">
                    <span className="font-semibold">{data.name}: </span>
                    {isPercentage ? `${(data.val * 100).toFixed(1)}%` : data.val}
                  </div>
                );
              }
              return null;
            }} 
          />
          <Bar dataKey="val" radius={[0, 4, 4, 0]} barSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
