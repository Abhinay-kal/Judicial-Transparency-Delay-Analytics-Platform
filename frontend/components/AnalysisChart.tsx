"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface CaseFeatures {
  case_id: number;
  case_number: string;
  adjournment_density: number;
  party_driven_score: number;
  dormancy_cv: number;
  bench_hunting_index: number;
}

interface AnalysisChartProps {
  features: CaseFeatures;
  probability: number;
}

export function AnalysisChart({ features, probability }: AnalysisChartProps) {
  // Prepare data for the chart
  const data = [
    {
      name: "Adjournment\nDensity",
      value: Math.min(features.adjournment_density * 100, 100),
      baseline: 50,
    },
    {
      name: "Party Driven\nScore",
      value: features.party_driven_score * 100,
      baseline: 50,
    },
    {
      name: "Dormancy\nCV",
      value: Math.min(features.dormancy_cv * 100, 100),
      baseline: 50,
    },
    {
      name: "Bench Hunting\nIndex",
      value: Math.min(features.bench_hunting_index * 100, 100),
      baseline: 50,
    },
    {
      name: "Delay\nProbability",
      value: probability,
      baseline: 35, // Average expected probability
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">Feature Analysis</p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 16, right: 24, left: 0, bottom: 56 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="name"
              angle={-35}
              textAnchor="end"
              height={76}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              label={{ value: "Normalized Score (0-100)", angle: -90, position: "insideLeft", style: { fill: "hsl(var(--muted-foreground))", fontSize: 11 } }}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                borderColor: "hsl(var(--border))",
                borderRadius: "8px",
                color: "hsl(var(--popover-foreground))",
                fontSize: "12px",
              }}
              formatter={(value: number) => value.toFixed(2)}
            />
            <Bar dataKey="value" fill="hsl(var(--primary))" name="Observed" radius={[4, 4, 0, 0]} />
            <Bar dataKey="baseline" fill="hsl(var(--muted-foreground) / 0.35)" name="Baseline Avg" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature Insights */}
      <div className="space-y-2 text-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Feature Insights</p>
        <ul className="space-y-1.5 text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-primary mt-1">•</span>
            <span>
              <strong className="text-foreground">Adjournment Density:</strong> <span className="font-mono tabular-nums text-foreground">{features.adjournment_density.toFixed(3)}</span> - Frequency
              of adjournments relative to case age
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-1">•</span>
            <span>
              <strong className="text-foreground">Party Driven Score:</strong> <span className="font-mono tabular-nums text-foreground">{features.party_driven_score.toFixed(3)}</span> - Proportion
              of adjournments requested by counsel
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-1">•</span>
            <span>
              <strong className="text-foreground">Dormancy CV:</strong> <span className="font-mono tabular-nums text-foreground">{features.dormancy_cv.toFixed(3)}</span> - Variability in inactive
              periods between hearings
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-1">•</span>
            <span>
              <strong className="text-foreground">Bench Hunting Index:</strong> <span className="font-mono tabular-nums text-foreground">{features.bench_hunting_index.toFixed(3)}</span> - Pattern of
              reassignments to different benches
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
