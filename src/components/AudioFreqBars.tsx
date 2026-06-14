import React from "react";

/** Interpolate between two hex colors */
function lerpColor(c1: string, c2: string, t: number): string {
  const r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
  const r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

/** Pick color from gradient stops based on amplitude (0-1) */
function pickColor(stops: string[], t: number): string {
  if (stops.length === 1) return stops[0];
  const idx = Math.min(t * (stops.length - 1), stops.length - 1.99);
  const i = Math.floor(idx);
  const frac = idx - i;
  return lerpColor(stops[Math.min(i, stops.length - 1)], stops[Math.min(i + 1, stops.length - 1)], frac);
}

export interface AudioFreqBarsProps {
  /** Frequency band magnitudes [0-1], from low to high frequency. */
  frequencies: number[];
  height?: number;
  active?: boolean;
  /** Single color or gradient stops for the bars. Low amp = first, high = last. */
  colors?: string | string[];
  /** Number of bands to display (default: all provided). */
  bandCount?: number;
  /** Gap between bars as fraction of bar width (0 = touching, 0.3 = default spacing) */
  gapRatio?: number;
  /** Background fill color */
  backgroundColor?: string;
}

export const AudioFreqBars: React.FC<AudioFreqBarsProps> = ({
  frequencies,
  height = 60,
  active = true,
  colors = ["#00f0ff", "#ff006e"],
  bandCount,
  gapRatio = 0.3,
  backgroundColor = "#050a10",
}) => {
  const svgWidth = 200;
  const padding = 3;

  const barColorStops: string[] = Array.isArray(colors) ? colors : [colors, colors];
  const numBands = bandCount ?? frequencies.length;

  const totalBarUnits = svgWidth - padding * 2;
  const barW = Math.max(0.5, totalBarUnits / (numBands * (1 + gapRatio)));
  const gapW = barW * gapRatio;

  // Average amplitude for glow overlay
  let ampSum = 0;
  for (let b = 0; b < numBands && b < frequencies.length; b++) {
    ampSum += Math.min(1, Math.max(0, frequencies[b]));
  }
  const avgAmp = numBands > 0 ? ampSum / numBands : 0;

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${svgWidth} ${height}`}
      preserveAspectRatio="none"
      style={{ display: 'block', background: backgroundColor }}
    >
      {/* Frequency bars — grow upward from baseline */}
      <g>
        {frequencies.slice(0, numBands).map((amp, b) => {
          const x = padding + b * (barW + gapW);
          const barH = Math.max(0.3, amp * (height - padding * 2));
          const y = height - padding - barH;

          return active || amp > 0.01 ? (
            <rect
              key={b}
              x={x.toFixed(2)}
              y={y.toFixed(2)}
              width={barW.toFixed(2)}
              height={barH.toFixed(2)}
              fill={pickColor(barColorStops, amp)}
              rx="0.1"
            />
          ) : null;
        })}
      </g>

      {/* Subtle baseline */}
      <line x1={padding} y1={height - padding + 0.01} x2={svgWidth - padding} y2={height - padding + 0.01} stroke={barColorStops[0]} strokeWidth="0.05" opacity="0.1" />

      {/* Glow overlay on high activity */}
      {avgAmp > 0.3 && (
        <rect
          x={padding} y={padding}
          width={svgWidth - padding * 2}
          height={(height - padding * 2) * avgAmp * 0.4}
          fill={barColorStops[barColorStops.length - 1]}
          opacity={(avgAmp - 0.3) * 0.06}
        />
      )}
    </svg>
  );
};
