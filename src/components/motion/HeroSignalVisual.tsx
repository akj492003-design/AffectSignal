import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EMOTION_ORDER, EMOTIONS } from '../../constants/emotions';
import type { EmotionLabel } from '../../types/emotiscope';
import { PerspectiveCard } from './PerspectiveCard';

interface HeroSignalVisualProps {
  dominantEmotion?: string | null;
  totalAnalyzed: number;
}

const ORBITAL_POSITIONS: Array<{
  key: EmotionLabel;
  side: 'left' | 'right';
}> = [
  { key: 'joy', side: 'left' },
  { key: 'love', side: 'left' },
  { key: 'surprise', side: 'left' },
  { key: 'sadness', side: 'right' },
  { key: 'anger', side: 'right' },
  { key: 'fear', side: 'right' },
];

const NEURAL_NODES = [
  { cx: 180, cy: 84, r: 3.5 },
  { cx: 146, cy: 102, r: 3 },
  { cx: 214, cy: 102, r: 3 },
  { cx: 132, cy: 134, r: 3.5 },
  { cx: 168, cy: 126, r: 4 },
  { cx: 202, cy: 128, r: 3.5 },
  { cx: 228, cy: 136, r: 3 },
  { cx: 150, cy: 164, r: 3.5 },
  { cx: 184, cy: 160, r: 4.5 },
  { cx: 216, cy: 166, r: 3.5 },
  { cx: 166, cy: 196, r: 3 },
  { cx: 198, cy: 196, r: 3 },
];

const NEURAL_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
  [3, 4],
  [4, 5],
  [5, 6],
  [3, 7],
  [4, 7],
  [4, 8],
  [5, 8],
  [5, 9],
  [6, 9],
  [7, 8],
  [8, 9],
  [7, 10],
  [8, 10],
  [8, 11],
  [9, 11],
];

/**
 * Futuristic Neural-Brain Hologram surrounded by six interactive emotion indicators
 * and animated signal rings in Midnight Black (#0B0B0C), Pure White (#FFFFFF), and Lime (#89F336).
 */
export function HeroSignalVisual({
  dominantEmotion,
  totalAnalyzed,
}: HeroSignalVisualProps) {
  const prefersReduced = useReducedMotion();
  const initialActive =
    dominantEmotion && EMOTION_ORDER.includes(dominantEmotion.toLowerCase() as EmotionLabel)
      ? (dominantEmotion.toLowerCase() as EmotionLabel)
      : 'joy';

  const [selectedEmotion, setSelectedEmotion] = useState<EmotionLabel>(initialActive);
  const activeKey: EmotionLabel =
    totalAnalyzed > 0 && dominantEmotion && !selectedEmotion
      ? (dominantEmotion.toLowerCase() as EmotionLabel)
      : selectedEmotion;

  const activeMeta = EMOTIONS[activeKey];
  const leftNodes = ORBITAL_POSITIONS.filter((n) => n.side === 'left');
  const rightNodes = ORBITAL_POSITIONS.filter((n) => n.side === 'right');

  return (
    <PerspectiveCard maxTilt={3.5}>
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D0D10]/95 p-5 shadow-[0_0_80px_rgba(137,243,54,0.06)] backdrop-blur-xl sm:p-7">
        {/* Subtle internal grid + lime signal aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(137, 243, 54, 0.16) 0%, rgba(137, 243, 54, 0.04) 36%, transparent 72%)',
          }}
        />

        {/* Corner framing reticles */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t border-l border-[#89F336]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t border-r border-[#89F336]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l border-[#89F336]/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b border-r border-[#89F336]/45"
        />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Hologram + 6 Floating Emotion Indicators */}
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            {/* Left Floating Emotion Indicators */}
            <div className="order-2 grid grid-cols-3 gap-2 sm:order-1 sm:col-span-3 sm:grid-cols-1 sm:gap-3">
              {leftNodes.map((item, idx) => {
                const meta = EMOTIONS[item.key];
                const Icon = meta.icon;
                const isActive = activeKey === item.key;
                return (
                  <motion.button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedEmotion(item.key)}
                    onMouseEnter={() => setSelectedEmotion(item.key)}
                    initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                    animate={
                      prefersReduced
                        ? { opacity: 1, x: 0 }
                        : { opacity: 1, x: 0, y: [0, -3, 0] }
                    }
                    transition={{
                      opacity: { duration: 0.4, delay: idx * 0.08 },
                      x: { duration: 0.4, delay: idx * 0.08 },
                      y: {
                        duration: 3.6 + idx * 0.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      isActive
                        ? 'border-[#89F336]/65 bg-[#89F336]/12 shadow-[0_0_24px_rgba(137,243,54,0.12)]'
                        : 'border-white/[0.09] bg-[#121216]/90 hover:border-white/[0.22]'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: isActive ? '#89F336' : `${meta.color}45`,
                        backgroundColor: `${meta.color}18`,
                        color: meta.color,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{meta.label}</div>
                      <div className="hidden truncate font-mono text-[10px] text-[#8E8E98] sm:block">
                        Signal 0{EMOTION_ORDER.indexOf(item.key) + 1}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Central Neural-Brain Hologram SVG */}
            <div className="order-1 flex items-center justify-center sm:order-2 sm:col-span-6">
              <div className="relative flex aspect-square w-full max-w-[270px] items-center justify-center">
                <svg
                  viewBox="0 0 360 320"
                  className="h-full w-full"
                  role="img"
                  aria-label="AffectSignal futuristic neural emotion hologram"
                >
                  <defs>
                    <radialGradient id="hologramGlow" cx="50%" cy="46%" r="48%">
                      <stop offset="0%" stopColor="#89F336" stopOpacity="0.28" />
                      <stop offset="65%" stopColor="#89F336" stopOpacity="0.05" />
                      <stop offset="100%" stopColor="#89F336" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="headOutlineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                      <stop offset="55%" stopColor="#89F336" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.45" />
                    </linearGradient>
                  </defs>

                  <circle cx="180" cy="156" r="136" fill="url(#hologramGlow)" />

                  {/* Outer rotating orbital signal ring */}
                  <motion.circle
                    cx="180"
                    cy="156"
                    r="134"
                    fill="none"
                    stroke="rgba(137, 243, 54, 0.28)"
                    strokeWidth="1"
                    strokeDasharray="6 8"
                    animate={prefersReduced ? undefined : { rotate: 360 }}
                    transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
                    style={{ transformOrigin: '180px 156px' }}
                  />

                  {/* Middle counter-rotating orbital ring */}
                  <motion.circle
                    cx="180"
                    cy="156"
                    r="112"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.14)"
                    strokeWidth="1"
                    strokeDasharray="24 10 4 10"
                    animate={prefersReduced ? undefined : { rotate: -360 }}
                    transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                    style={{ transformOrigin: '180px 156px' }}
                  />

                  {/* Inner pulse ring */}
                  <motion.circle
                    cx="180"
                    cy="156"
                    r="90"
                    fill="none"
                    stroke="rgba(137, 243, 54, 0.22)"
                    strokeWidth="1.25"
                    animate={prefersReduced ? undefined : { scale: [0.98, 1.03, 0.98], opacity: [0.55, 0.95, 0.55] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ transformOrigin: '180px 156px' }}
                  />

                  {/* Stylized Human Neural Head Silhouette */}
                  <motion.path
                    d="M 152 248 L 152 224 C 132 216 118 194 118 164 C 118 118 144 74 184 72 C 224 70 250 100 250 138 C 250 154 246 168 242 176 L 252 192 C 254 196 250 201 244 202 L 240 203 L 238 220 C 237 228 230 234 221 234 L 208 234 L 208 250"
                    fill="rgba(137, 243, 54, 0.05)"
                    stroke="url(#headOutlineGrad)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReduced ? false : { pathLength: 0, opacity: 0.2 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                  />

                  {/* Neural network synaptic edges inside cortex */}
                  {NEURAL_EDGES.map(([a, b], i) => {
                    const n1 = NEURAL_NODES[a];
                    const n2 = NEURAL_NODES[b];
                    return (
                      <motion.line
                        key={`edge-${a}-${b}`}
                        x1={n1.cx}
                        y1={n1.cy}
                        x2={n2.cx}
                        y2={n2.cy}
                        stroke={i % 3 === 0 ? '#89F336' : 'rgba(255,255,255,0.28)'}
                        strokeOpacity={i % 3 === 0 ? 0.55 : 0.4}
                        strokeWidth={i % 3 === 0 ? 1.25 : 0.9}
                        initial={prefersReduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.7, delay: 0.1 + i * 0.025 }}
                      />
                    );
                  })}

                  {/* Neural nodes */}
                  {NEURAL_NODES.map((node, i) => (
                    <motion.circle
                      key={`node-${i}`}
                      cx={node.cx}
                      cy={node.cy}
                      r={node.r}
                      fill={i % 2 === 0 ? '#89F336' : '#FFFFFF'}
                      animate={
                        prefersReduced
                          ? undefined
                          : { opacity: [0.65, 1, 0.65], scale: [1, 1.15, 1] }
                      }
                      transition={{
                        duration: 2.2 + (i % 4) * 0.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      style={{ transformOrigin: `${node.cx}px ${node.cy}px` }}
                    />
                  ))}

                  {/* ECG Emotional Signal Waveform */}
                  <motion.path
                    d="M 52 162 L 116 162 L 130 162 L 142 138 L 154 186 L 168 118 L 182 194 L 196 142 L 208 162 L 234 162 L 246 148 L 256 162 L 308 162"
                    fill="none"
                    stroke="#89F336"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReduced ? false : { pathLength: 0, opacity: 0.3 }}
                    animate={{ pathLength: 1, opacity: 0.95 }}
                    transition={{ duration: 1.4, ease: 'easeOut' }}
                  />

                  {/* Orbital satellite dots */}
                  <circle cx="180" cy="22" r="3" fill="#89F336" />
                  <circle cx="180" cy="290" r="2.5" fill="rgba(255,255,255,0.65)" />
                  <circle cx="46" cy="156" r="2.5" fill="rgba(255,255,255,0.65)" />
                  <circle cx="314" cy="156" r="3" fill="#89F336" />
                </svg>
              </div>
            </div>

            {/* Right Floating Emotion Indicators */}
            <div className="order-3 grid grid-cols-3 gap-2 sm:col-span-3 sm:grid-cols-1 sm:gap-3">
              {rightNodes.map((item, idx) => {
                const meta = EMOTIONS[item.key];
                const Icon = meta.icon;
                const isActive = activeKey === item.key;
                return (
                  <motion.button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedEmotion(item.key)}
                    onMouseEnter={() => setSelectedEmotion(item.key)}
                    initial={prefersReduced ? false : { opacity: 0, x: 10 }}
                    animate={
                      prefersReduced
                        ? { opacity: 1, x: 0 }
                        : { opacity: 1, x: 0, y: [0, -3, 0] }
                    }
                    transition={{
                      opacity: { duration: 0.4, delay: idx * 0.08 },
                      x: { duration: 0.4, delay: idx * 0.08 },
                      y: {
                        duration: 3.8 + idx * 0.45,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      isActive
                        ? 'border-[#89F336]/65 bg-[#89F336]/12 shadow-[0_0_24px_rgba(137,243,54,0.12)]'
                        : 'border-white/[0.09] bg-[#121216]/90 hover:border-white/[0.22]'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: isActive ? '#89F336' : `${meta.color}45`,
                        backgroundColor: `${meta.color}18`,
                        color: meta.color,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{meta.label}</div>
                      <div className="hidden truncate font-mono text-[10px] text-[#8E8E98] sm:block">
                        Signal 0{EMOTION_ORDER.indexOf(item.key) + 1}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Interactive Selected Emotion Readout Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0C]/85 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: activeMeta.color }}
              />
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                {activeMeta.label}
              </span>
              <span className="text-[#44444C]" aria-hidden="true">
                ·
              </span>
              <span className="truncate text-xs text-[#A6A6B0]">{activeMeta.shortNote}</span>
            </div>

            <span className="font-mono text-[11px] text-[#89F336] tabular-nums whitespace-nowrap">
              Trained Linear SVM · 6 Classes
            </span>
          </div>
        </div>
      </div>
    </PerspectiveCard>
  );
}
