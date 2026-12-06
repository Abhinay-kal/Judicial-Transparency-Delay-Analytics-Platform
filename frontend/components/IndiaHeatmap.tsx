'use client';

import { useState, useEffect } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { scaleLinear } from "d3-scale";

const INDIA_TOPO_JSON = "https://raw.githubusercontent.com/udit-001/india-maps-data/master/topojson/india/india-states.json";

// For coloring
const colorScale = scaleLinear<string>()
  .domain([0, 1])
  .range(["#e0f2fe", "#0284c7"]); // from light blue to dark blue

type HeatmapProps = {
  data: Array<{ court_name: string; backlog_ratio: number }>;
};

export default function IndiaHeatmap({ data }: HeatmapProps) {
  const [tooltipContent, setTooltipContent] = useState("");

  const dataMap = data.reduce((acc, row) => {
    // We try to extract the state name from the court name, e.g., "High Court of Delhi" -> "delhi"
    const name = row.court_name.toLowerCase().replace("high court of ", "").replace("high court", "").trim();
    acc[name] = row.backlog_ratio;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="relative w-full h-[500px] bg-ink/5 dark:bg-gray-800 rounded-lg overflow-hidden border border-ink/10 dark:border-white/10 flex flex-col items-center justify-center">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: 1000,
          center: [80, 22] // Center of India approximately
        }}
        width={800}
        height={500}
        style={{ width: "100%", height: "100%" }}
      >
        <Geographies geography={INDIA_TOPO_JSON}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const stateName = geo.properties.name || geo.properties.st_nm || "";
              const ratio = dataMap[stateName.toLowerCase()] || 0;
              
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={ratio ? colorScale(ratio) : "#e2e8f0"} // Use lighter grey for no data
                  stroke="#ffffff"
                  strokeWidth={0.5}
                  onMouseEnter={() => {
                    setTooltipContent(`${stateName}: ${ratio ? (ratio * 100).toFixed(1) + '%' : 'No Data'}`);
                  }}
                  onMouseLeave={() => {
                    setTooltipContent("");
                  }}
                  style={{
                    default: { outline: "none" },
                    hover: { fill: "#facc15", outline: "none", cursor: "pointer" },
                    pressed: { outline: "none" },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>
      {tooltipContent && (
        <div className="absolute bottom-4 right-4 bg-ink dark:bg-white text-white dark:text-ink px-3 py-1 rounded shadow text-sm font-medium">
          {tooltipContent}
        </div>
      )}
    </div>
  );
}
