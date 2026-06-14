import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

// ─── Types ──────────────
export interface FrameWaveformData {
  timeDomain: number[];       // byte values 0-255 for this frame
  frequencyDomain?: number[];
}

interface WaveformData {
  frames: FrameWaveformData[];
  totalFrames: number;
  sampleRate: number;
  durationSec: number;
}

export interface AudioDataContextType {
  loading: boolean;
  waveformData: WaveformData | null;
  amplitudes: number[];
  currentFrame: number;
  fps: number;
  currentTime: number;
  durationSec: number | null;
}

const AudioDataInternal = React.createContext<AudioDataContextType>({
  loading: true,
  waveformData: null,
  amplitudes: [],
  currentFrame: 0,
  fps: 30,
  currentTime: 0,
  durationSec: null,
});

/** Extract PCM data from audio URL */
async function extractAudioData(audioUrl: string) {
  const audioCtx = new OfflineAudioContext(1, 44100 * 30, 44100);
  const response = await fetch(audioUrl);
  const buffer = await response.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(buffer);

  let channelData: Float32Array;
  if (decoded.numberOfChannels === 1) {
    channelData = decoded.getChannelData(0);
  } else {
    const ch0 = decoded.getChannelData(0);
    const ch1 = decoded.getChannelData(1);
    channelData = new Float32Array(ch0.length);
    for (let i = 0; i < ch0.length; i++) {
      channelData[i] = (ch0[i] + ch1[i]) / 2;
    }
  }

  return { pcm: channelData, sr: decoded.sampleRate, duration: decoded.duration };
}

// ─── STFT / FFT helpers ──────────────

/** Radix-2 Cooley-Tukey FFT (in-place, complex arrays). N must be a power of 2. */
function fft(re: number[], im: number[]): void {
  const n = re.length;
  if (n <= 1) return;

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }

  // Butterfly stages
  for (let len = 2; len <= n; len *= 2) {
    const half = len / 2;
    const angle = -2 * Math.PI / len;
    const wRe = Math.cos(angle);
    const wIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let curRe = 1, curIm = 0;
      for (let k = 0; k < half; k++) {
        const tRe = curRe * re[i + k + half] - curIm * im[i + k + half];
        const tIm = curRe * im[i + k + half] + curIm * re[i + k + half];
        re[i + k + half] = re[i + k] - tRe;
        im[i + k + half] = im[i + k] - tIm;
        re[i + k] += tRe;
        im[i + k] += tIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
}

/** Hann window (pre-computed, cached per size) */
const _winCache = new Map<number, number[]>();
function hannWindow(n: number): number[] {
  if (_winCache.has(n)) return _winCache.get(n)!;
  const w: number[] = [];
  for (let i = 0; i < n; i++) {
    w.push(0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1))));
  }
  _winCache.set(n, w);
  return w;
}

interface StftFrame {
  sampleOffset: number;   // starting sample position in the PCM stream
  mags: number[];         // magnitude spectrum [0-1], positive half only
}

/**
 * Compute a dense Short-Time Fourier Transform across the entire audio.
 * Uses large FFT + overlap-add for high resolution and smooth temporal transitions.
 */
function computeSTFT(pcm: Float32Array, fftSize: number, hopSize: number): StftFrame[] {
  const win = hannWindow(fftSize);
  const re = new Array<number>(fftSize);
  const im = new Array<number>(fftSize).fill(0);

  // Reusable magnitude array
  const nBins = fftSize / 2 + 1;
  const mags = new Array<number>(nBins);

  const frames: StftFrame[] = [];
  let globalMaxMag = 0;

  for (let offset = 0; offset < pcm.length - hopSize; offset += hopSize) {
    // Window the samples
    for (let i = 0; i < fftSize; i++) {
      re[i] = (offset + i < pcm.length ? pcm[offset + i] : 0) * win[i];
      im[i] = 0;
    }

    fft(re, im);

    // Magnitudes
    let localMax = 0;
    for (let b = 0; b < nBins; b++) {
      mags[b] = Math.sqrt(re[b] * re[b] + im[b] * im[b]) / fftSize;
      if (mags[b] > localMax) localMax = mags[b];
    }
    if (localMax > globalMaxMag) globalMaxMag = localMax;

    // Store a copy of magnitudes for this frame
    frames.push({ sampleOffset: offset, mags: mags.slice() });
  }

  // Normalize all frames to [0, 1] using the global maximum across entire audio
  if (globalMaxMag > 0) {
    for (const f of frames) {
      for (let b = 0; b < nBins; b++) {
        f.mags[b] /= globalMaxMag;
      }
    }
  }

  return frames;
}

/** Number of frequency bands to display */
const NUM_FREQ_BANDS = 64;

/**
 * Explicit non-overlapping band edges (Hz).
 * Fine resolution in bass/sub-bass region (10 Hz steps below 100 Hz),
 * widening out through mids and highs. Each bar gets a unique bin range.
 */
function buildBandEdges(): number[] {
  const edges: number[] = [20];

  // Sub-bass / bass: 10 Hz steps from 30 to 90 Hz (bars 1-8)
  for (let f = 30; f <= 90; f += 10) edges.push(f);

  // Bass / low-mid transition: 25 Hz steps 90→240 (bars 9-15)
  for (let f = 115; f <= 240; f += 25) edges.push(f);

  // Mids: wider steps 265, 350, 450, 600, 800 (bars 16-20)
  for (const f of [265, 350, 450, 600, 800]) edges.push(f);

  // Upper mids / presence: 250 Hz steps to 2kHz (bars 21-28)
  for (let f = 1050; f <= 2000; f += 250) edges.push(f);

  // Highs / brilliance: wider octave-ish steps (bars 29-36+)
  for (const f of [2500, 3200, 4000, 5000, 6500, 8500, 11000]) edges.push(f);

  // Air / ultrasonic tail: final bands
  for (const f of [14000, 18000]) edges.push(f);
  edges.push(22050); // Nyquist cap

  return edges;
}

const FREQ_BAND_EDGES_HZ = buildBandEdges();

/** Map a frequency in Hz to an FFT bin index. */
function freqToBin(freq: number, sampleRate: number, nBins: number): number {
  return Math.round((freq / sampleRate) * (nBins - 1));
}

/** Collapse linear FFT magnitude bins into explicit musical frequency bands. */
function collapseToBands(magnitudes: number[], sampleRate: number): number[] {
  const nBins = magnitudes.length;
  const edges = FREQ_BAND_EDGES_HZ;
  const bands: number[] = [];

  for (let b = 0; b < edges.length - 1; b++) {
    const binStart = freqToBin(edges[b], sampleRate, nBins);
    const binEnd = freqToBin(edges[b + 1], sampleRate, nBins);
    const start = Math.max(0, binStart);
    const end = Math.min(nBins - 1, binEnd);

    let sum = 0, count = 0;
    for (let i = start; i <= end && i < nBins; i++) {
      sum += magnitudes[i];
      count++;
    }
    bands.push(count > 0 ? sum / count : 0);
  }

  while (bands.length < NUM_FREQ_BANDS) bands.push(0);
  return bands.slice(0, NUM_FREQ_BANDS);
}

/** Build per-frame time-domain slices AND real frequency data via dense STFT */
function buildFrameTD(pcm: Float32Array, fps: number): FrameWaveformData[] {
  const totalFrames = Math.ceil(pcm.length / 44100 * fps) + fps;
  const samplesPerFrame = Math.floor(44100 / fps);

  // High-resolution FFT with overlap-add for independent bass band animation
  const fftSize = 4096;       // ~10.8 Hz/bin — resolves sub-50 Hz independently
  const hopSize = fftSize >> 2; // 75% overlap (hop=1024) → smooth temporal transitions

  // Compute dense STFT grid across entire audio upfront
  const stftFrames = computeSTFT(pcm, fftSize, hopSize);

  // Helper: find which STFT frames bracket a given sample position and interpolate
  function getFreqBandsForSample(samplePos: number): number[] {
    if (stftFrames.length === 0) return new Array(NUM_FREQ_BANDS).fill(0);

    const idx = stftFrames.findIndex(f => f.sampleOffset >= samplePos);
    // Use the nearest STFT frame (or average two adjacent ones for smoothness)
    let bands: number[];
    if (idx <= 0) {
      bands = collapseToBands(stftFrames[0].mags, 44100);
    } else {
      const prev = stftFrames[idx - 1];
      const curr = stftFrames[idx] ?? prev;
      // Linear interpolation between adjacent STFT frames
      const dist = curr.sampleOffset - prev.sampleOffset;
      const t = dist > 0 ? (samplePos - prev.sampleOffset) / dist : 0;

      const bandsPrev = collapseToBands(prev.mags, 44100);
      const bandsCurr = collapseToBands(curr.mags, 44100);
      bands = new Array(NUM_FREQ_BANDS);
      for (let b = 0; b < NUM_FREQ_BANDS; b++) {
        bands[b] = bandsPrev[b] * (1 - t) + bandsCurr[b] * t;
      }
    }

    return bands;
  }

  const frames: FrameWaveformData[] = [];

  for (let f = 0; f < totalFrames; f++) {
    const startS = f * samplesPerFrame;
    const endS = Math.min(startS + samplesPerFrame, pcm.length);

    if (startS >= pcm.length) {
      frames.push({ timeDomain: new Array(512).fill(128), frequencyDomain: new Array(NUM_FREQ_BANDS).fill(0) });
      continue;
    }

    // Time-domain bytes for waveform display
    const td: number[] = [];
    for (let i = startS; i < endS && td.length < 512; i++) {
      td.push(Math.max(0, Math.min(255, Math.round((pcm[i] * 0.5 + 0.5) * 255))));
    }
    while (td.length < 512) td.push(128);

    // Frequency bands: sample at the center of this frame's time window
    const centerSample = startS + Math.floor(samplesPerFrame / 2);
    const freqBands = getFreqBandsForSample(centerSample);

    frames.push({ timeDomain: td, frequencyDomain: freqBands });
  }

  return frames;
}

/** Per-frame RMS amplitude */
function computeFrameRMS(pcm: Float32Array, fps: number): number[] {
  const totalFrames = Math.ceil(pcm.length / 44100 * fps) + fps;
  const samplesPerFrame = Math.floor(44100 / fps);
  const amplitudes: number[] = [];

  for (let f = 0; f < totalFrames; f++) {
    const startS = f * samplesPerFrame;
    const endS = Math.min(startS + samplesPerFrame, pcm.length);
    if (startS >= pcm.length) { amplitudes.push(0); continue; }

    let sumSq = 0;
    for (let i = startS; i < endS; i++) sumSq += pcm[i] * pcm[i];
    amplitudes.push(Math.min(1, Math.sqrt(sumSq / samplesPerFrame) * 3));
  }

  return amplitudes;
}

export const AudioDataProvider: React.FC<{ audioSource: string; children: React.ReactNode }> = ({
  audioSource,
  children,
}) => {
  const currentFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = currentFrame / fps;

  // Load audio data once on mount (memoized)
  const [loading, setLoading] = React.useState(true);
  const [waveformData, setWaveformData] = React.useState<WaveformData | null>(null);
  const [amplitudes, setAmplitudes] = React.useState<number[]>([]);

  React.useEffect(() => {
    extractAudioData(audioSource).then(({ pcm, sr, duration }) => {
      const frames = buildFrameTD(pcm, fps);
      setWaveformData({ frames, totalFrames: frames.length, sampleRate: sr, durationSec: duration });
      setAmplitudes(computeFrameRMS(pcm, fps));
      setLoading(false);
    });
  }, [audioSource]);

  const value = React.useMemo<AudioDataContextType>(() => ({
    loading,
    waveformData,
    amplitudes,
    currentFrame,
    fps,
    currentTime,
    durationSec: waveformData?.durationSec ?? null,
  }), [loading, waveformData, amplitudes, currentFrame, fps, currentTime]);

  return (
    <AudioDataInternal.Provider value={value}>
      {children}
    </AudioDataInternal.Provider>
  );
};

// Re-export the context for consumers
export const AudioDataContext = AudioDataInternal;
