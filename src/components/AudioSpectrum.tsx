import React from "react";

/** Build SVG path from time-domain samples */
function buildWavePath(timeDomain: number[], midY: number): string {
  const SAMPLE_SKIP = 3;
  const points: string[] = [];
  for (let i = 0; i < timeDomain.length; i += SAMPLE_SKIP) {
    const x = (i / (timeDomain.length - 1)) * 200;
    const v = ((timeDomain[i] - 128) / 128) * 3;
    const y = midY + v * (midY * 0.5);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return points.length > 0 ? `M ${points.join(' L ')}` : '';
}

export interface AudioSpectrumProps {
  /** Time-domain PCM samples (uint8 values 0-255). */
  timeDomain: number[];
  height?: number;
  active?: boolean;
  /** Single color or gradient stops for the waveform line. */
  colors?: string | string[];
  /** Current frame amplitude [0-1] — drives glow and stroke thickness. */
  amplitude?: number;
  /** Background fill color */
  backgroundColor?: string;
}

export const AudioSpectrum: React.FC<AudioSpectrumProps> = ({
  timeDomain,
  height = 120,
  active = true,
  colors = "#00f0ff",
  amplitude = 0,
  backgroundColor = "#050a10",
}) => {
  const svgWidth = 200;
  const padding = 3;

  const waveColorStops: string[] = Array.isArray(colors) ? colors : [colors, colors];

  // Average amplitude from samples for glow
  let ampSum = 0;
  for (let i = 0; i < timeDomain.length; i++) {
    ampSum += Math.abs(timeDomain[i] - 128);
  }
  const avgAmp = Math.min(1, ampSum / (timeDomain.length * 128));

  // Waveform section — full height
  const midWaveY = height / 2;
  const dynamicBlur = Math.min(0.6 + avgAmp * 2, 3);
  const strokeWidth = 1.5 + amplitude * 2;
  const effectiveWaveColor = amplitude > 0.6 ? "#ff006e" : waveColorStops[0];

  const pathD = buildWavePath(timeDomain, midWaveY);

  // Generate a stable filter ID from color to avoid conflicts when multiple instances exist
  const filterId = `osc-glow-${waveColorStops[0].replace('#', '')}`;

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${svgWidth} ${height}`}
      preserveAspectRatio="none"
      style={{ display: 'block', background: backgroundColor }}
    >
      <defs>
        <filter id={filterId}>
          <feGaussianBlur in="SourceGraphic" stdDeviation={dynamicBlur} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Waveform baseline */}
      <line x1={padding} y1={midWaveY} x2={svgWidth - padding} y2={midWaveY} stroke={effectiveWaveColor} strokeWidth="0.05" opacity="0.12" />

      {/* Main waveform line with glow — the core visual signal */}
      <path
        d={active ? pathD : `M${padding},${midWaveY} L${svgWidth - padding},${midWaveY}`}
        fill="none"
        stroke={effectiveWaveColor}
        strokeWidth={strokeWidth / 3}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${filterId})`}
      />

      {/* Glow overlay on high activity */}
      {avgAmp > 0.4 && (
        <rect
          x={padding} y={padding}
          width={svgWidth - padding * 2}
          height={(height - padding * 2) * avgAmp * 0.4}
          fill={waveColorStops[waveColorStops.length - 1]}
          opacity={(avgAmp - 0.4) * 0.06}
        />
      )}
    </svg>
  );
};
