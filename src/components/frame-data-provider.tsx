import React from "react";
import { AudioDataContext, FrameWaveformData } from "./audio-context";

/** Per-frame data extracted from audio context for passing to standalone components */
export interface FrameData {
  /** Time-domain PCM samples (uint8 values 0-255) for the current frame. */
  timeDomain: number[];
  /** Frequency band magnitudes [0-1], low to high frequency. */
  freqData: number[];
  /** Current frame RMS amplitude [0-1]. */
  amplitude: number;
  /** Recent waveform frames (newest first) for AudioHistory. */
  historyFrames: number[][];
  /** Recent amplitude values for AudioMeter sparkline. */
  ampHistory: number[];
}

const FrameDataInternal = React.createContext<FrameData>({
  timeDomain: [],
  freqData: [],
  amplitude: 0,
  historyFrames: [],
  ampHistory: [],
});

/** Hook to access current frame data (must be used inside FrameDataProvider). */
export const useFrameData = () => React.useContext(FrameDataInternal);

/**
 * Bridges AudioDataContext → standalone component props.
 *
 * Reads the raw audio context, extracts per-frame time domain + frequency
 * data + amplitude history, and provides them via FrameData context so
 * you don't have to repeat the same extraction logic everywhere.
 */
export const FrameDataProvider: React.FC<{
  /** How many past frames to include in history (default: 10). */
  historyDepth?: number;
  children: React.ReactNode;
}> = ({ children, historyDepth = 10 }) => {
  const ctx = React.useContext(AudioDataContext);
  const frame = ctx.currentFrame;
  const frameData = (ctx.waveformData?.frames[frame] as any) ?? {};

  // Build waveform history — last N frames (newest first)
  const historyFrames: number[][] = [];
  for (let i = 0; i < historyDepth && frame - i >= 0; i++) {
    const fd = ctx.waveformData?.frames[frame - i] as FrameWaveformData | undefined;
    if (fd) historyFrames.push(fd.timeDomain ?? []);
  }

  // Build amplitude history for sparkline
  const ampHistory: number[] = [];
  for (let i = 0; i < historyDepth && frame - i >= 0; i++) {
    ampHistory.push(ctx.amplitudes[frame - i] ?? 0);
  }

  return (
    <FrameDataInternal.Provider value={{
      timeDomain: frameData.timeDomain ?? [],
      freqData: frameData.frequencyDomain ?? [],
      amplitude: ctx.amplitudes[frame] ?? 0,
      historyFrames,
      ampHistory,
    }}>
      {children}
    </FrameDataInternal.Provider>
  );
};
