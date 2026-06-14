import React from "react";

export interface AudioMeterProps {
  /** Current frame amplitude [0-1]. */
  amplitude: number;
  height?: number;
  width?: number;
  /** Array of recent amplitudes for the sparkline (default: fills with zeros). */
  historyAmplitudes?: number[];
  /** Single color or gradient stops. Low = first, high = last. */
  colors?: string | string[];
  /** Background fill color */
  backgroundColor?: string;
}

export const AudioMeter: React.FC<AudioMeterProps> = ({
  amplitude,
  height = 200,
  width = 160,
  historyAmplitudes,
  colors = ["#1a3a4a", "#00f0ff", "#ff006e"],
  backgroundColor = "#050a10",
}) => {
  const colorStops: string[] = Array.isArray(colors) ? colors : [colors, colors];

  // Threshold state for the pulsing dot
  let thresholdColor: string;
  if (amplitude > 0.5) thresholdColor = "#ff006e";
  else if (amplitude > 0.2) thresholdColor = "#00f0ff";
  else thresholdColor = colorStops[0];

  // Sparkline: use provided history or fill with zeros
  const sparkHistory: number[] = historyAmplitudes ?? new Array(10).fill(0);
  while (sparkHistory.length < 10) sparkHistory.unshift(0);
  const sparkSlice = sparkHistory.slice(-10);

  // Circular amplitude gauge — radius based on amplitude
  const centerX = width / 2;
  const centerY = 65;
  const gaugeRadius = 35 + amplitude * 15; // pulsing size
  const circumference = 2 * Math.PI * gaugeRadius;
  const progressDash = (amplitude * 0.8) * circumference; // max 80% fill

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', background: backgroundColor }}
    >
      {/* Pulsing threshold dot at top */}
      <circle
        cx={centerX} cy={25} r={3 + amplitude * 2}
        fill={thresholdColor}
        opacity={0.4 + Math.sin(amplitude * 15) * 0.3}
      />

      {/* Circular amplitude gauge — no text, pure visual */}
      <circle
        cx={centerX} cy={centerY} r={gaugeRadius}
        fill="none"
        stroke="#1a3a4a"
        strokeWidth="2"
        opacity="0.3"
      />
      <circle
        cx={centerX} cy={centerY} r={gaugeRadius}
        fill="none"
        stroke={amplitude > 0.6 ? "#ff006e" : "#00f0ff"}
        strokeWidth="2"
        strokeDasharray={`${progressDash} ${circumference}`}
        strokeLinecap="round"
        transform={`rotate(-90, ${centerX}, ${centerY})`}
        opacity={0.6 + amplitude * 0.3}
      />

      {/* Phase angle as rotating indicator line */}
      {(() => {
        const phaseAngle = (amplitude * 180) % 360;
        const rad = (phaseAngle - 90) * Math.PI / 180;
        const lineLen = gaugeRadius + 5;
        return (
          <line
            x1={centerX} y1={centerY}
            x2={centerX + Math.cos(rad) * lineLen}
            y2={centerY + Math.sin(rad) * lineLen}
            stroke="#ff006e"
            strokeWidth="1.5"
            opacity={0.4 + amplitude * 0.3}
          />
        );
      })()}

      {/* Sparkline bars — 10 recent frames, no text */}
      <g transform={`translate(20, ${height - 60})`}>
        {sparkSlice.map((val, i) => (
          <rect
            key={i}
            x={i * ((width - 40) / 10)}
            y={-Math.min(val, 1) * 35}
            width={(width - 40) / 10 - 2}
            height={Math.max(1, Math.min(val, 1) * 35)}
            fill="#ff006e"
            opacity={0.3 + Math.min(val, 1) * 0.5}
            rx={1}
          />
        ))}
      </g>

      {/* Frequency estimate as horizontal meter bar */}
      <rect
        x={20} y={height - 25} width={width - 40} height="3"
        fill="#1a3a4a" rx="1.5" opacity="0.3"
      />
      <rect
        x={20} y={height - 25} width={(width - 40) * amplitude} height="3"
        fill="#00f0ff" rx="1.5" opacity={0.6 + amplitude * 0.3}
      />
    </svg>
  );
};
