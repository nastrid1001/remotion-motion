/**
 * remotion-animation-lib
 * Composable, props-driven audio visualization components for Remotion.
 *
 * All widgets are pure SVG — no text-as-data, minimal chrome, fully dynamic.
 */

// ─── Components (pure widgets) ──────────────
export { AudioSpectrum } from './components/AudioSpectrum';
export type { AudioSpectrumProps } from './components/AudioSpectrum';

export { AudioFreqBars } from './components/AudioFreqBars';
export type { AudioFreqBarsProps } from './components/AudioFreqBars';

export { AudioMeter } from './components/AudioMeter';
export type { AudioMeterProps } from './components/AudioMeter';

export { AudioHistory } from './components/AudioHistory';
export type { AudioHistoryProps } from './components/AudioHistory';

// ─── Data providers (bridge audio → widget props) ──────────────
export { AudioDataProvider, AudioDataContext } from './components/audio-context';
export type { AudioDataContextType, FrameWaveformData } from './components/audio-context';

export { FrameDataProvider, useFrameData } from './components/frame-data-provider';
export type { FrameData } from './components/frame-data-provider';

// ─── Animation hooks ──────────────
export { useAnimeTimeline } from './hooks/useAnimeTimeline';
