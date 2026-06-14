# remotion-motion

Composable, props-driven audio visualization components for [Remotion](https://www.remotion.dev/). Pure SVG — no text-as-data, minimal chrome, fully dynamic. All widgets accept data directly via props so they work anywhere: Remotion compositions, React apps, or standalone demos.

## Installation

```bash
npm install remotion-motion
# or
yarn add remotion-motion
```

Requires `remotion ^4.0` and `react ^18.0` as peer dependencies.

## Components

### AudioSpectrum
Waveform oscillator visualization from time-domain PCM samples.

```tsx
import { AudioSpectrum } from 'remotion-motion';

<AudioSpectrum
  timeDomain={frameData.timeDomain}  // uint8[] values 0-255
  amplitude={frameData.amplitude}    // [0-1] drives glow + stroke thickness
  height={400}
  colors="#00f0ff"                   // string | string[] gradient stops
  active={true}
  backgroundColor="#050a10"
/>
```

### AudioFreqBars
Frequency spectrum bars with color interpolation based on amplitude.

```tsx
import { AudioFreqBars } from 'remotion-motion';

<AudioFreqBars
  frequencies={frameData.freqData}   // number[] magnitudes [0-1]
  colors={["#00f0ff", "#ff006e"]}    // gradient stops: low→high amplitude
  bandCount={32}                     // how many bands to display
  gapRatio={0.3}                     // gap as fraction of bar width (0 = touching)
  height={120}
  active={true}
/>
```

### AudioMeter
Telemetry-style circular gauge with sparkline history and threshold indicator.

```tsx
import { AudioMeter } from 'remotion-motion';

<AudioMeter
  amplitude={frameData.amplitude}           // [0-1] current frame level
  historyAmplitudes={frameData.ampHistory}  // recent frames for sparkline
  width={280}
  height={350}
  colors={["#1a3a4a", "#00f0ff", "#ff006e"]}
/>
```

### AudioHistory
Oscilloscope persistence effect — stacked waveform lines with fading opacity.

```tsx
import { AudioHistory } from 'remotion-motion';

<AudioHistory
  waveformFrames={frameData.historyFrames}  // number[][], newest first
  height={300}
  colors="#00f0ff"
  active={true}
/>
```

## Data Providers (Remotion integration)

Bridge audio files to component props automatically.

### AudioDataProvider
Extracts PCM data from an audio source and makes it available via React context.

```tsx
import { AudioDataProvider } from 'remotion-motion';

<AudioDataProvider audioSource="/audio/my-track.wav">
  <FrameDataProvider>
    {/* your scene here — use useFrameData() hook */}
  </FrameDataProvider>
</AudioDataProvider>
```

### FrameDataProvider + `useFrameData()`
Bridges `AudioDataContext` into clean per-frame props for the widgets.

```tsx
import { FrameDataProvider, useFrameData } from 'remotion-motion';

const MyScene = () => {
  const fd = useFrameData();
  return (
    <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} />
  );
};
```

Returns a `FrameData` object with:
- `timeDomain`: number[] — PCM samples for the current frame
- `freqData`: number[] — frequency band magnitudes [0-1]
- `amplitude`: number — RMS amplitude [0-1]
- `historyFrames`: number[][] — recent waveform frames (newest first)
- `ampHistory`: number[] — recent amplitude values

### useAnimeTimeline
Drive an anime.js timeline via Remotion's frame clock.

```tsx
import { useAnimeTimeline } from 'remotion-motion';

useAnimeTimeline(() => {
  return anime.timeline({ autoplay: false, loop: true })
    .add({ targets: '.bar', scaleY: [0, 1], duration: 1000 });
}, []);
```

## Architecture

All components are **pure props-driven** — no internal context dependencies. Feed them data and they render. The providers (`AudioDataProvider`, `FrameDataProvider`) exist solely to bridge audio files into the prop shape your widgets expect.

This means you can:
- Use these components in any Remotion composition
- Drop them into a regular React app with pre-computed waveform data
- Combine multiple widgets freely without provider nesting conflicts

## Development

```bash
npm start          # Launch Remotion Studio (demo compositions)
npm run build:lib  # Compile TypeScript to dist/
npm run render:demo # Render the widget demo scene to MP4
```

## License

MIT
