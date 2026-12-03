import { useState } from "react";
import { formatPriceUsd, formatUsd } from "@shared/analytics";
import type { OhlcvCandle } from "@shared/types";

interface PoolOhlcvChartProps {
  candles: OhlcvCandle[];
  fallbackPrice: number;
  priceChange24h: number;
  theme?: "light" | "dark";
  height?: number;
}

export function PoolOhlcvChart({
  candles,
  fallbackPrice,
  priceChange24h,
  theme = "light",
  height = 240,
}: PoolOhlcvChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const isDark = theme === "dark";
  const palette = isDark
    ? {
        bg: "#111824",
        grid: "#233044",
        text: "#94a3b8",
        ink: "#f3efe7",
        up: "#34d399",
        down: "#fb7185",
        vol: "rgba(148, 163, 184, 0.25)",
      }
    : {
        bg: "#faf7f2",
        grid: "#e4dbcb",
        text: "#5a6372",
        ink: "#141923",
        up: "#047857",
        down: "#9f1239",
        vol: "rgba(20, 25, 35, 0.14)",
      };

  const series: OhlcvCandle[] =
    candles.length >= 2
      ? candles
      : [
          {
            timestamp: Math.floor(Date.now() / 1000) - 3600,
            open: fallbackPrice,
            high: fallbackPrice,
            low: fallbackPrice,
            close: fallbackPrice / (1 + priceChange24h / 100 || 1),
            volume: 0,
          },
          {
            timestamp: Math.floor(Date.now() / 1000),
            open: fallbackPrice,
            high: fallbackPrice,
            low: fallbackPrice,
            close: fallbackPrice,
            volume: 0,
          },
        ];

  const width = 640;
  const padL = 12;
  const padR = 72;
  const padT = 18;
  const padB = 26;
  const volH = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB - volH - 8;

  const closes = series.map((c) => c.close);
  const minP = Math.min(...series.map((c) => Math.min(c.low, c.close)));
  const maxP = Math.max(...series.map((c) => Math.max(c.high, c.close)));
  const rangeP = maxP - minP || Math.max(minP * 0.02, 1e-9);
  const maxVol = Math.max(...series.map((c) => c.volume), 1);

  const positive =
    series[series.length - 1].close >= series[0].close || priceChange24h >= 0;
  const stroke = positive ? palette.up : palette.down;

  const xAt = (i: number) =>
    padL + (i / Math.max(1, series.length - 1)) * plotW;
  const yAt = (price: number) =>
    padT + plotH - ((price - minP) / rangeP) * plotH;

  const linePath = series
    .map((c, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(c.close).toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${xAt(series.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const active = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1];
  const activeTime = active
    ? new Date(active.timestamp * 1000).toISOString().replace("T", " ").slice(5, 16) + " UTC"
    : "";

  const barW = Math.max(2, Math.min(10, plotW / series.length - 2));
  const volBaseY = height - padB;
  const gradId = `ohlcvArea_${theme}`;

  return (
    <div>
      <div
        className="mono"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "8px",
          fontSize: "11px",
          color: palette.text,
          marginBottom: "6px",
        }}
      >
        <span>
          {activeTime} · O <strong style={{ color: palette.ink }}>{formatPriceUsd(active.open)}</strong>{" "}
          H <strong style={{ color: palette.ink }}>{formatPriceUsd(active.high)}</strong>{" "}
          L <strong style={{ color: palette.ink }}>{formatPriceUsd(active.low)}</strong>{" "}
          C <strong style={{ color: stroke }}>{formatPriceUsd(active.close)}</strong>
        </span>
        <span>
          Bar Vol: <strong style={{ color: palette.ink }}>{formatUsd(active.volume)}</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          background: palette.bg,
          border: `1px solid ${palette.grid}`,
          borderRadius: "4px",
        }}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Pool OHLCV price and volume chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((frac) => {
          const y = padT + frac * plotH;
          const val = maxP - frac * rangeP;
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke={palette.grid}
                strokeDasharray={frac === 1 ? undefined : "3 3"}
              />
              <text
                x={width - 6}
                y={y + 3}
                textAnchor="end"
                fontFamily="ui-monospace, monospace"
                fontSize="10"
                fill={palette.text}
              >
                {formatPriceUsd(val)}
              </text>
            </g>
          );
        })}

        {/* Volume histogram */}
        {series.map((c, i) => {
          const vh = (c.volume / maxVol) * volH;
          const x = xAt(i) - barW / 2;
          return (
            <rect
              key={`v-${c.timestamp}-${i}`}
              x={x}
              y={volBaseY - vh}
              width={barW}
              height={Math.max(1, vh)}
              fill={hoverIdx === i ? stroke : palette.vol}
              opacity={hoverIdx === i ? 0.65 : 1}
            />
          );
        })}

        {/* Area & Price line */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Hover crosshair */}
        {hoverIdx !== null && series[hoverIdx] && (
          <g>
            <line
              x1={xAt(hoverIdx)}
              y1={padT}
              x2={xAt(hoverIdx)}
              y2={volBaseY}
              stroke={palette.text}
              strokeDasharray="2 2"
              strokeWidth="1"
            />
            <circle
              cx={xAt(hoverIdx)}
              cy={yAt(series[hoverIdx].close)}
              r="4.2"
              fill={stroke}
              stroke={palette.bg}
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Latest point marker */}
        {hoverIdx === null && (
          <circle
            cx={xAt(series.length - 1)}
            cy={yAt(closes[closes.length - 1])}
            r="3.8"
            fill={stroke}
          />
        )}

        {/* Start / End timestamps */}
        <text
          x={padL}
          y={height - 7}
          fontFamily="ui-monospace, monospace"
          fontSize="9.5"
          fill={palette.text}
        >
          {new Date(series[0].timestamp * 1000).toISOString().slice(5, 16).replace("T", " ")}
        </text>
        <text
          x={padL + plotW}
          y={height - 7}
          textAnchor="end"
          fontFamily="ui-monospace, monospace"
          fontSize="9.5"
          fill={palette.text}
        >
          {new Date(series[series.length - 1].timestamp * 1000)
            .toISOString()
            .slice(5, 16)
            .replace("T", " ")}
        </text>

        {/* Invisible interactive hit zones */}
        {series.map((c, i) => {
          const step = plotW / Math.max(1, series.length);
          return (
            <rect
              key={`hit-${c.timestamp}-${i}`}
              x={Math.max(padL, xAt(i) - step / 2)}
              y={padT}
              width={Math.max(4, step)}
              height={volBaseY - padT}
              fill="transparent"
              style={{ cursor: "crosshair" }}
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}
