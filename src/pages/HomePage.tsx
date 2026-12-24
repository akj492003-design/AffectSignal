import { useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Clock,
  Cpu,
  FileSpreadsheet,
  Loader2,
  MessageSquareText,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { HeroSignalVisual } from '../components/motion/HeroSignalVisual';
import {
  EMOTION_ORDER,
  EMOTIONS,
  formatEmotionLabel,
  getEmotionMeta,
} from '../constants/emotions';
import { emotiscopeApi } from '../services/api';
import type {
  AnalyticsSummary,
  BulkPredictResponse,
  PageRoute,
  PredictResponse,
} from '../types/emotiscope';
import { parseCsvPreview, type ParsedCsvPreview } from '../utils/csv';

interface HomePageProps {
  summary: AnalyticsSummary | null;
  maxTextLength: number;
  modelName: string;
  onNavigate: (page: PageRoute) => void;
  onPredictionComplete: () => Promise<void> | void;
}

const MAX_CSV_BYTES = 10 * 1024 * 1024;

const FEATURE_CARDS = [
  {
    number: '01',
    title: 'Real-Time Analysis',
    desc: 'Classify sentences, reviews, or messages across six human emotions in milliseconds using a pre-trained TF-IDF and Linear SVM pipeline.',
    icon: Zap,
  },
  {
    number: '02',
    title: 'Advanced Analytics',
    desc: 'Inspect live distribution donut charts, frequency bars, 100% stacked compositions, and timestamped activity timelines inline after every run.',
    icon: BarChart3,
  },
  {
    number: '03',
    title: 'Secure & Reliable',
    desc: 'Stateless session architecture validates every input and processes CSV uploads strictly in memory without persisting raw user text.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Powered by ML',
    desc: 'Built on classical Linear Support Vector Machine hyperplanes with inspectable positive TF-IDF feature weights and held-out test benchmarks.',
    icon: Cpu,
  },
];

export function HomePage({
  summary,
  maxTextLength,
  modelName,
  onNavigate,
  onPredictionComplete,
}: HomePageProps) {
  // Quick Text Analysis state
  const [quickText, setQuickText] = useState('');
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [textResult, setTextResult] = useState<PredictResponse | null>(null);

  // Quick CSV Upload state
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<ParsedCsvPreview | null>(null);
  const [selectedColumn, setSelectedColumn] = useState('');
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvResult, setCsvResult] = useState<BulkPredictResponse | null>(null);

  const totalAnalyzed = summary?.total_texts_analyzed ?? 0;
  const dominantEmotion = summary?.dominant_emotion ?? null;
  const diversity = summary?.emotion_diversity ?? 0;
  const avgMs = summary?.average_processing_time_ms ?? 0;

  const isOverLimit = quickText.length > maxTextLength;
  const canAnalyzeText = quickText.trim().length > 0 && !isOverLimit && !textLoading;

  const handleQuickTextAnalyze = async () => {
    const trimmed = quickText.trim();
    if (!trimmed) {
      setTextError('Enter text before running emotion analysis.');
      return;
    }
    if (trimmed.length > maxTextLength) {
      setTextError(`Text exceeds ${maxTextLength.toLocaleString()} characters.`);
      return;
    }

    setTextLoading(true);
    setTextError(null);
    try {
      const res = await emotiscopeApi.predictText(trimmed);
      setTextResult(res);
      await onPredictionComplete();
    } catch (err) {
      setTextError(err instanceof Error ? err.message : 'Unable to classify text right now.');
    } finally {
      setTextLoading(false);
    }
  };

  const handleCsvSelected = async (incoming: File | undefined) => {
    if (!incoming) return;
    setCsvError(null);
    setCsvResult(null);

    if (!incoming.name.toLowerCase().endsWith('.csv')) {
      setCsvError('Invalid file format. Please select a .csv file.');
      return;
    }
    if (incoming.size === 0) {
      setCsvError('The selected CSV file is empty.');
      return;
    }
    if (incoming.size > MAX_CSV_BYTES) {
      setCsvError('CSV file exceeds the 10 MB upload limit.');
      return;
    }

    try {
      const content = await incoming.text();
      const parsed = parseCsvPreview(content, 4);
      if (parsed.headers.length === 0 || parsed.totalRowCount === 0) {
        setCsvError('No columns or data rows were found in this CSV file.');
        return;
      }
      setCsvFile(incoming);
      setCsvPreview(parsed);
      const guess = parsed.headers.find((h) =>
        /text|message|comment|review|sentence|content|body/i.test(h)
      );
      setSelectedColumn(guess || parsed.headers[0]);
    } catch {
      setCsvError('Could not read the selected CSV file.');
    }
  };

  const handleCsvDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleCsvSelected(e.dataTransfer.files[0]);
  };

  const handleQuickCsvAnalyze = async () => {
    if (!csvFile || !selectedColumn) return;
    setCsvLoading(true);
    setCsvError(null);
    try {
      const res = await emotiscopeApi.predictBulkCsv(csvFile, selectedColumn);
      setCsvResult(res);
      await onPredictionComplete();
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'CSV classification failed.');
    } finally {
      setCsvLoading(false);
    }
  };

  const handleClearCsv = () => {
    setCsvFile(null);
    setCsvPreview(null);
    setSelectedColumn('');
    setCsvResult(null);
    setCsvError(null);
    if (csvInputRef.current) csvInputRef.current.value = '';
  };

  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const textMeta = textResult ? getEmotionMeta(textResult.emotion) : null;
  const TextIcon = textMeta?.icon || Sparkles;

  const csvDominant = csvResult
    ? Object.entries(csvResult.batch_distribution).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    : null;
  const csvDominantMeta = getEmotionMeta(csvDominant);

  return (
    <div className="space-y-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F0F12]/90 bg-architectural-grid p-6 sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-[#89F336]/[0.09] blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-[#89F336]/[0.04] blur-[110px]"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6 lg:col-span-6 relative z-10"
          >
            <div className="flex items-center gap-3">
              <img
                src="/affectsignal-symbol.png"
                alt="AffectSignal logo"
                className="h-7 w-auto object-contain"
              />
              <div className="inline-flex items-center gap-2 rounded-full border border-[#89F336]/30 bg-[#89F336]/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#89F336]">
                <span>[ every.word.carries.a.signal ]</span>
              </div>
            </div>

            <h1 className="max-w-xl font-display text-[clamp(2.5rem,4.5vw,4rem)] font-bold leading-[1.04] tracking-tight text-white [text-wrap:balance]">
              AFFECTSIGNAL <span className="text-[#89F336]">INTELLIGENCE</span>
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-white/90 sm:text-lg">
              Transform textual data into deep emotion insights through six-class classification and interactive neural analytics.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-6 py-3 text-sm font-semibold text-[#0B0B0C] shadow-[0_0_32px_rgba(137,243,54,0.28)] transition-all hover:bg-[#9FF759] whitespace-nowrap"
              >
                Launch Analyzer
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('quick-analysis')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#89F336]/40 bg-[#89F336]/[0.05] px-6 py-3 text-sm font-medium text-white transition-colors hover:border-[#89F336] hover:text-[#89F336] whitespace-nowrap"
              >
                Explore Workspace
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-5">
              {EMOTION_ORDER.map((key) => {
                const em = EMOTIONS[key];
                return (
                  <span
                    key={key}
                    className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#A6A6B0]"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: em.color }}
                    />
                    {em.label}
                  </span>
                );
              })}
            </div>
          </motion.div>

          {/* Futuristic Neural-Brain Hologram + 6 Floating Emotion Nodes */}
          <div className="lg:col-span-6">
            <HeroSignalVisual
              dominantEmotion={dominantEmotion}
              totalAnalyzed={totalAnalyzed}
            />
          </div>
        </div>
      </section>

      {/* 2. FOUR FEATURE CARDS */}
      <section id="capabilities" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
              Platform Architecture
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Engineered for Interpretability &amp; Speed
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#89F336] hover:underline whitespace-nowrap"
          >
            Inspect ML Pipeline
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="transition-transform duration-200 hover:-translate-y-1"
              >
                <BlueprintCard delay={idx * 0.05} className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#89F336]/30 bg-[#89F336]/10 text-[#89F336]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs text-[#6E6E78]">{card.number}</span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A6A6B0]">{card.desc}</p>
                  </div>
                </BlueprintCard>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. QUICK ANALYSIS SECTION (2 BALANCED PANELS) */}
      <section id="quick-analysis" className="space-y-6">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            Quick Signal Workspace
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Analyze Text or Process a CSV Batch
          </h2>
          <p className="max-w-2xl text-sm text-[#A6A6B0]">
            Run live predictions directly from the home console. Every submission executes real
            Linear SVM inference on the Flask backend and updates session metrics immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left Panel — Analyze Text */}
          <BlueprintCard highlight className="flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#89F336]/35 bg-[#89F336]/10 text-[#89F336]">
                    <MessageSquareText className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">Analyze Text</h3>
                    <p className="text-xs text-[#8E8E98]">Single record emotion classification</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#7E7E88] tabular-nums">
                  {quickText.length.toLocaleString()} / {maxTextLength.toLocaleString()}
                </span>
              </div>

              <textarea
                value={quickText}
                onChange={(e) => {
                  setQuickText(e.target.value);
                  if (textError) setTextError(null);
                }}
                rows={5}
                placeholder="Type or paste a sentence, review, or message to detect its emotional signal..."
                aria-label="Quick text analysis input"
                className="w-full resize-none rounded-xl border border-white/[0.1] bg-[#0B0B0C] p-4 text-sm leading-relaxed text-white placeholder-[#5D5D66] transition-colors focus:border-[#89F336]/70 focus:outline-none"
              />

              {textError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2 text-xs text-[#F4B5A4]"
                >
                  {textError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleQuickTextAnalyze}
                  disabled={!canAnalyzeText}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {textLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Analyze Emotion
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('analyze')}
                  className="text-xs font-medium text-[#A6A6B0] transition-colors hover:text-[#89F336]"
                >
                  Full Text Analyzer →
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {textResult && textMeta ? (
                <motion.div
                  key={textResult.prediction_id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-xl border bg-[#0B0B0C]/90 p-4"
                  style={{ borderColor: `${textMeta.color}55` }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-lg border"
                        style={{
                          backgroundColor: `${textMeta.color}18`,
                          borderColor: `${textMeta.color}45`,
                          color: textMeta.color,
                        }}
                      >
                        <TextIcon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E7E88]">
                          Predicted Emotion
                        </p>
                        <p
                          className="font-display text-xl font-semibold"
                          style={{ color: textMeta.color }}
                        >
                          {textMeta.label}
                        </p>
                      </div>
                    </div>

                    <div className="text-right font-mono text-xs text-[#A6A6B0] tabular-nums">
                      <div className="flex items-center justify-end gap-1.5 text-white">
                        <Clock className="h-3.5 w-3.5 text-[#89F336]" />
                        {textResult.processing_time_ms.toFixed(2)} ms
                      </div>
                      <div className="text-[11px] text-[#7E7E88]">{textResult.model}</div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0B0B0C]/60 px-4 py-3.5 text-xs text-[#7E7E88]">
                  Submit text above to inspect the Linear SVM classification and inference latency.
                </div>
              )}
            </AnimatePresence>
          </BlueprintCard>

          {/* Right Panel — Upload CSV */}
          <BlueprintCard className="flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.12] bg-[#16161B] text-[#89F336]">
                    <FileSpreadsheet className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">Upload CSV</h3>
                    <p className="text-xs text-[#8E8E98]">Batch emotion classification</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#7E7E88]">Max 10 MB · .csv</span>
              </div>

              {!csvFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleCsvDrop}
                  onClick={() => csvInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      csvInputRef.current?.click();
                    }
                  }}
                  className={`flex min-h-[144px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                    dragging
                      ? 'border-[#89F336] bg-[#89F336]/[0.07]'
                      : 'border-white/[0.12] bg-[#0B0B0C] hover:border-white/[0.28]'
                  }`}
                >
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => void handleCsvSelected(e.target.files?.[0])}
                  />
                  <UploadCloud className="h-6 w-6 text-[#89F336]" />
                  <p className="mt-2.5 text-sm font-medium text-white">
                    Drop a CSV file here, or click to select
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#7E7E88]">
                    Select text column and classify up to 10,000 rows in memory
                  </p>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-white/[0.1] bg-[#0B0B0C] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{csvFile.name}</p>
                      <p className="font-mono text-[11px] text-[#7E7E88] tabular-nums">
                        {(csvFile.size / 1024).toFixed(1)} KB ·{' '}
                        {csvPreview?.totalRowCount.toLocaleString() ?? 0} rows
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearCsv}
                      disabled={csvLoading}
                      aria-label="Remove CSV file"
                      className="rounded-lg border border-white/[0.1] p-1.5 text-[#A6A6B0] hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="home-csv-col"
                      className="block font-mono text-[10px] uppercase tracking-wider text-[#7E7E88]"
                    >
                      Text Column
                    </label>
                    <select
                      id="home-csv-col"
                      value={selectedColumn}
                      onChange={(e) => setSelectedColumn(e.target.value)}
                      disabled={csvLoading}
                      className="w-full rounded-lg border border-white/[0.12] bg-[#121216] px-3 py-2 text-xs text-white focus:border-[#89F336]/70 focus:outline-none"
                    >
                      {csvPreview?.headers.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {csvError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2 text-xs text-[#F4B5A4]"
                >
                  {csvError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleQuickCsvAnalyze}
                  disabled={!csvFile || !selectedColumn || csvLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {csvLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing CSV...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Analyze CSV
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('bulk')}
                  className="text-xs font-medium text-[#A6A6B0] transition-colors hover:text-[#89F336]"
                >
                  Full Bulk CSV Studio →
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {csvResult ? (
                <motion.div
                  key={csvResult.batch_id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-xl border border-[#89F336]/45 bg-[#0B0B0C]/90 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#89F336]">
                        Batch Classified · {csvResult.batch_label}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
                        {csvResult.processed_count.toLocaleString()} records · Top:{' '}
                        <span style={{ color: csvDominantMeta.color }}>
                          {csvDominant ? formatEmotionLabel(csvDominant) : '—'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard')}
                      className="rounded-lg border border-[#89F336]/40 bg-[#89F336]/10 px-3 py-1.5 text-xs font-semibold text-[#89F336] hover:bg-[#89F336]/20"
                    >
                      View Dashboard
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0B0B0C]/60 px-4 py-3.5 text-xs text-[#7E7E88]">
                  Upload a CSV to preview columns and run vectorized six-class emotion scoring.
                </div>
              )}
            </AnimatePresence>
          </BlueprintCard>
        </div>
      </section>

      {/* 4. BOTTOM REAL-TIME STATISTICS STRIP (REAL METRICS ONLY) */}
      <section aria-label="Live session statistics" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
              Live Session Telemetry
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              Real-Time Platform Metrics
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#89F336] hover:underline whitespace-nowrap"
          >
            Open Full Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BlueprintCard highlight className="p-5">
            <p className="text-xs text-[#A6A6B0]">Successful Predictions</p>
            <div className="mt-2">
              <AnimatedCounter
                value={totalAnalyzed}
                className="text-3xl font-semibold tracking-tight text-white"
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {summary?.single_count ?? 0} single · {summary?.bulk_count ?? 0} bulk CSV
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Dominant Signal</p>
            <p
              className="mt-2 font-display text-2xl font-semibold tracking-tight"
              style={{
                color: dominantEmotion ? getEmotionMeta(dominantEmotion).color : '#6E6E78',
              }}
            >
              {dominantEmotion ? formatEmotionLabel(dominantEmotion) : 'Awaiting Input'}
            </p>
            <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {dominantEmotion && totalAnalyzed > 0
                ? `${summary?.most_frequent_count ?? 0} detections (${(((summary?.most_frequent_count ?? 0) / totalAnalyzed) * 100).toFixed(1)}%)`
                : 'No session predictions yet'}
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Emotion Categories</p>
            <div className="mt-2 font-mono text-3xl font-semibold text-[#89F336] tabular-nums">
              6
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {diversity} of 6 observed this session
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Average Inference Time</p>
            <div className="mt-2">
              {totalAnalyzed > 0 ? (
                <AnimatedCounter
                  value={avgMs}
                  decimals={2}
                  suffix=" ms"
                  className="text-3xl font-semibold tracking-tight text-white"
                />
              ) : (
                <span className="font-display text-2xl font-semibold text-white">Ready</span>
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#7E7E88]">
              {modelName} · In-memory session
            </p>
          </BlueprintCard>
        </div>
      </section>
    </div>
  );
}
