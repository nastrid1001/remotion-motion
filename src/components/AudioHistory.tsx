import React from "react";

/** Build SVG path for a single frame's waveform */
function buildWavePath(timeDomain: number[], midY = 50): string {
  const SAMPLE_SKIP = 3;
  const points: string[] = [];
  for (let i = 0; i < timeDomain.length; i += SAMPLE_SKIP) {
    const x = (i / (timeDomain.length - 1)) * 200;
    const v = ((timeDomain[i] - 128) / 128) * 3;
    const y = midY + v * midY;
    points.push(`${x},${y}`);
  }
  return points.length > 0 ? `M ${points.join(' L ')}` : '';
}

export interface AudioHistoryProps {
  /** Array of time-domain PCM arrays (uint8 0-255), newest first. */
  waveformFrames: number[][];
  height?: number;
  active?: boolean;
  /** Single color or gradient stops for the lines. */
  colors?: string | string[];
  /** Background fill color */
  backgroundColor?: string;
}

export const AudioHistory: React.FC<AudioHistoryProps> = ({
  waveformFrames,
  height = 120,
  active = true,
  colors = "#00f0ff",
  backgroundColor = "#050a10",
}) => {
  const waveColorStops: string[] = Array.isArray(colors) ? colors : [colors, colors];

  // Stack each frame vertically with fading opacity (newest is brightest)
  const lineSpacing = height / Math.max(waveformFrames.length, 1) - 2;

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 200 ${height}`}
      preserveAspectRatio="none"
      style={{ display: 'block', background: backgroundColor }}
    >
      {/* Stacked waveform lines — oscilloscope persistence effect */}
      {waveformFrames.map((timeDomain, i) => {
        if (!active && timeDomain.length === 0) return null;
        const pathD = buildWavePath(timeDomain, height / 2);
        // Newest frame (i=0) is brightest, oldest fades to near invisible
        const opacity = Math.max(0.05, 1 - (i / waveformFrames.length) * 0.9);
        const yPos = i * lineSpacing;

        return (
          <g key={i} transform={`translate(0, ${yPos})`} opacity={opacity}>
            <path
              d={active ? pathD : ''}
              fill="none"
              stroke={waveColorStops[0]}
              strokeWidth={0.5 + (1 - i / waveformFrames.length) * 0.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {/* Subtle baseline at bottom to ground the visualization */}
      <line x1="0" y1={height - 2} x2="200" y2={height - 2} stroke="#1a3a4a" strokeWidth="0.1" opacity="0.2" />
    </svg>
  );
};
