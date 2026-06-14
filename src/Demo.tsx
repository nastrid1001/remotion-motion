import React from "react";
import { registerRoot, Composition, AbsoluteFill, Audio } from "remotion";
import melodyAudio from "../public/audio/melody_reference.wav";
import { AudioSpectrum } from "./components/AudioSpectrum";
import { AudioFreqBars } from "./components/AudioFreqBars";
import { AudioMeter } from "./components/AudioMeter";
import { AudioHistory } from "./components/AudioHistory";
import { AudioDataProvider } from "./components/audio-context";
import { FrameDataProvider, useFrameData } from "./components/frame-data-provider";

// ─── Color palette configs for testing ──────────────
const PALETTES = {
  default:   { bars: ["#00f0ff", "#ff006e"], wave: "#00f0ff", label: "DEFAULT" },
  hacker:    { bars: ["#003b00", "#00ff41"], wave: "#00ff41", label: "HACKER" },
  fire:      { bars: ["#ffff00", "#ff8c00", "#ff0000"], wave: "#ff8c00", label: "FIRE" },
  violet:    { bars: ["#9d4edd", "#e0aaff"], wave: "#9d4edd", label: "VIOLET" },
  amber:     { bars: ["#ffb703", "#fb8500"], wave: "#ffb703", label: "AMBER" },
  mono:      { bars: "#ffffff",              wave: "#ffffff", label: "MONO" },
} as const;

// ─── Widget Demo Scene (3-panel showcase) ──────────────
const WidgetsScene: React.FC = () => {
  const W = 1920, H = 1080;
  const margin = 60;
  const sectionWidth = (W - margin * 3) / 3;
  const sectionHeight = H - margin * 2;

  return (
    <AudioDataProvider audioSource={melodyAudio}>
      <FrameDataProvider>
        <AbsoluteFill style={{ background: '#050a10' }}>
          <Audio src={melodyAudio} />

          {(() => {
            const fd = useFrameData();
            return (
              <div style={{ position: 'absolute', left: margin, top: margin, width: sectionWidth, height: sectionHeight, border: '2px solid rgba(0,240,255,0.3)', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 16, top: 12, fontSize: 10, color: '#00f0ff', opacity: 0.4, letterSpacing: 2 }}>OSCILLATOR</div>
                <div style={{ position: 'absolute', top: 36, bottom: 0, left: 0, right: 0 }}>
                  <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} height={sectionHeight - 36} active />
                </div>
              </div>
            );
          })()}

          {(() => {
            const fd = useFrameData();
            return (
              <div style={{ position: 'absolute', left: margin + sectionWidth + margin, top: margin, width: sectionWidth, height: sectionHeight, border: '2px solid rgba(255,0,110,0.3)', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 16, top: 12, fontSize: 10, color: '#ff006e', opacity: 0.4, letterSpacing: 2 }}>TELEMETRY</div>
                <div style={{ position: 'absolute', top: 36, bottom: 0, left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AudioMeter amplitude={fd.amplitude} historyAmplitudes={fd.ampHistory} height={Math.min(400, sectionHeight - 36)} width={sectionWidth - 40} />
                </div>
              </div>
            );
          })()}

          {(() => {
            const fd = useFrameData();
            return (
              <div style={{ position: 'absolute', left: margin + (sectionWidth + margin) * 2, top: margin, width: sectionWidth, height: sectionHeight, border: '2px solid rgba(0,240,255,0.3)', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 16, top: 12, fontSize: 10, color: '#00f0ff', opacity: 0.4, letterSpacing: 2 }}>HISTORY</div>
                <div style={{ position: 'absolute', top: 36, bottom: 0, left: 0, right: 0 }}>
                  <AudioHistory waveformFrames={fd.historyFrames} height={sectionHeight - 36} active />
                </div>
              </div>
            );
          })()}
        </AbsoluteFill>
      </FrameDataProvider>
    </AudioDataProvider>
  );
};

// ─── Color Test Scene (grid of palette variants) ──────────────
const ColorTestScene: React.FC = () => (
  <AudioDataProvider audioSource={melodyAudio}>
    <FrameDataProvider>
      <AbsoluteFill style={{ background: '#050a10' }}>
        <ColorTestGrid />
      </AbsoluteFill>
    </FrameDataProvider>
  </AudioDataProvider>
);

const ColorTestGrid: React.FC = () => {
  const W = 1920, H = 1080;
  const margin = 30;
  const cellW = (W - margin * 4) / 3;
  const rowHeights = [160, 120, 90, 50];
  const fd = useFrameData();

  return (
    <>
      <Row label="AudioSpectrum — height variants" rowIdx={0} cellW={cellW}>
        <Cell title={`${PALETTES.default.label} (h=160)`}>
          <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} height={rowHeights[0] - 28} colors={PALETTES.default.wave} />
        </Cell>
        <Cell title={`${PALETTES.hacker.label} (h=160)`}>
          <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} height={rowHeights[0] - 28} colors={PALETTES.hacker.wave} />
        </Cell>
        <Cell title={`${PALETTES.fire.label} (h=160)`}>
          <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} height={rowHeights[0] - 28} colors={PALETTES.fire.wave} />
        </Cell>
      </Row>

      <Row label="AudioFreqBars — color variants" rowIdx={1} cellW={cellW}>
        <Cell title={`${PALETTES.violet.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.violet.bars as any} height={rowHeights[1] - 28} active />
        </Cell>
        <Cell title={`${PALETTES.amber.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.amber.bars as any} height={rowHeights[1] - 28} active />
        </Cell>
        <Cell title={`${PALETTES.mono.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.mono.bars as any} height={rowHeights[1] - 28} active />
        </Cell>
      </Row>

      <Row label="AudioFreqBars — spacing variants" rowIdx={2} cellW={cellW}>
        <Cell title={`bands=64 gap=0.1 (tight)`}>
          <AudioFreqBars frequencies={fd.freqData} bandCount={64} gapRatio={0.1} height={rowHeights[2] - 28} active />
        </Cell>
        <Cell title={`bands=32 gap=0.3 (default)`}>
          <AudioFreqBars frequencies={fd.freqData} bandCount={32} gapRatio={0.3} height={rowHeights[2] - 28} active />
        </Cell>
        <Cell title={`bands=16 gap=0.8 (wide)`}>
          <AudioFreqBars frequencies={fd.freqData} bandCount={16} gapRatio={0.8} height={rowHeights[2] - 28} active />
        </Cell>
      </Row>

      <Row label="AudioFreqBars — ultra-thin (h=50)" rowIdx={3} cellW={cellW}>
        <Cell title={`compact + ${PALETTES.default.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.default.bars as any} height={rowHeights[3] - 28} active />
        </Cell>
        <Cell title={`compact + ${PALETTES.fire.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.fire.bars as any} height={rowHeights[3] - 28} active />
        </Cell>
        <Cell title={`compact + ${PALETTES.hacker.label}`}>
          <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.hacker.bars as any} height={rowHeights[3] - 28} active />
        </Cell>
      </Row>
    </>
  );
};

// ─── Width Test Scene ──────────────
const WidthTestScene: React.FC = () => (
  <AudioDataProvider audioSource={melodyAudio}>
    <FrameDataProvider>
      <AbsoluteFill style={{ background: '#050a10' }}>
        <WidthTestGrid />
      </AbsoluteFill>
    </FrameDataProvider>
  </AudioDataProvider>
);

const WidthTestGrid: React.FC = () => {
  const W = 1920, H = 1080;
  const margin = 30;
  const widths = [100, 200, 400, 800, 1600];
  const labels = ['x-narrow', 'narrow', 'medium', 'wide', 'full'];
  const rowH = (H - margin * 4) / 3;
  const cellHeights = [140, 80, rowH - 28];
  const fd = useFrameData();

  const row1Top = margin;
  const row2Top = margin + cellHeights[0] + margin;
  const row3Top = margin + cellHeights[0] + margin + cellHeights[1] + margin;

  return (
    <>
      <div style={{ position: 'absolute', left: margin, top: row1Top - 18, fontSize: 9, color: '#4a6a7a', letterSpacing: 2 }}>
        AUDIOSPECTRUM (waveform-only) — WIDTH VARIANTS (h={cellHeights[0]})
      </div>
      <WidthRow top={row1Top}>
        {widths.map((w, i) => (
          <div key={i} style={{ width: w, height: cellHeights[0], position: 'relative' }}>
            <div style={{ fontSize: 8, color: '#3a5a6a', letterSpacing: 1.5 }}>{labels[i]} ({w}px)</div>
            <AudioSpectrum timeDomain={fd.timeDomain} amplitude={fd.amplitude} height={cellHeights[0] - 20} />
          </div>
        ))}
      </WidthRow>

      <div style={{ position: 'absolute', left: margin, top: row2Top - 18, fontSize: 9, color: '#4a6a7a', letterSpacing: 2 }}>
        AUDIOFREQBARS — WIDTH VARIANTS (h={cellHeights[1]}, bands=32)
      </div>
      <WidthRow top={row2Top}>
        {widths.map((w, i) => (
          <div key={i} style={{ width: w, height: cellHeights[1], position: 'relative' }}>
            <div style={{ fontSize: 8, color: '#3a5a6a', letterSpacing: 1.5 }}>{labels[i]} ({w}px)</div>
            <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.default.bars as any} bandCount={32} gapRatio={0.3} height={cellHeights[1] - 20} active />
          </div>
        ))}
      </WidthRow>

      <div style={{ position: 'absolute', left: margin, top: row3Top - 18, fontSize: 9, color: '#4a6a7a', letterSpacing: 2 }}>
        COMPARISON — ADJUSTED BAND COUNTS (bands=8 vs bands=128)
      </div>
      <div style={{ position: 'absolute', left: margin, top: row3Top, display: 'flex', gap: margin, width: W - margin * 2 }}>
        <div style={{ flex: 1, height: cellHeights[2], border: '1px solid #1a2a3a', borderRadius: 4, padding: 8, position: 'relative' }}>
          <div style={{ fontSize: 9, color: '#5a7a8a', letterSpacing: 1.5, marginBottom: 4 }}>FULL WIDTH (bands=8 fire) vs FULL WIDTH (bands=128 violet)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, height: cellHeights[2] - 20 }}>
            <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.fire.bars as any} bandCount={8} gapRatio={0.5} height={(cellHeights[2] - 20) / 2} active />
            <AudioFreqBars frequencies={fd.freqData} colors={PALETTES.violet.bars as any} bandCount={128} gapRatio={0.1} height={(cellHeights[2] - 20) / 2} active />
          </div>
        </div>
      </div>
    </>
  );
};

// ─── Layout helpers ──────────────
const WidthRow: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
  <div style={{ position: 'absolute', left: 30, top, display: 'flex', gap: 30 }}>{children}</div>
);

const Row: React.FC<{ label: string; rowIdx: number; cellW: number; children: React.ReactNode }> = ({ label, rowIdx, children }) => {
  const W = 1920, H = 1080;
  const margin = 30;
  const rowHeights = [160, 120, 90, 50];
  let topOffset = margin;
  for (let r = 0; r < rowIdx; r++) {
    topOffset += rowHeights[r] + margin;
  }
  return (
    <>
      <div style={{ position: 'absolute', left: margin, top: topOffset - 18, fontSize: 9, color: '#4a6a7a', letterSpacing: 2 }}>{label.toUpperCase()}</div>
      <div style={{ position: 'absolute', left: margin, top: topOffset, display: 'flex', gap: margin }}>{children}</div>
    </>
  );
};

const Cell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ position: 'relative' }}>
    <div style={{ fontSize: 8, color: '#3a5a6a', letterSpacing: 1.5, marginBottom: 2 }}>{title}</div>
    <div style={{ overflow: 'hidden' }}>{children}</div>
  </div>
);

// ─── Register ──────────────
const RemotionRoot: React.FC = () => (
  <>
    <Composition id="WidgetsDemo" component={WidgetsScene} durationInFrames={12 * 30} fps={30} width={1920} height={1080} />
    <Composition id="ColorTestDemo" component={ColorTestScene} durationInFrames={6 * 30} fps={30} width={1920} height={1080} />
    <Composition id="WidthTestDemo" component={WidthTestScene} durationInFrames={6 * 30} fps={30} width={1920} height={1080} />
  </>
);

registerRoot(RemotionRoot);
