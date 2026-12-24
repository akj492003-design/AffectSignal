import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, Eraser, Info, Loader2, Sparkles } from 'lucide-react';
import {
  InlineAnalyticsSkeleton,
  InlineLiveAnalytics,
} from '../components/InlineLiveAnalytics';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { PerspectiveCard } from '../components/motion/PerspectiveCard';
import { ExplainablePredictionCard } from '../components/ExplainablePredictionCard';
import { PredictionReviewWidget } from '../components/PredictionReviewWidget';
import { formatTimestamp, getEmotionMeta } from '../constants/emotions';
import { emotiscopeApi } from '../services/api';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  HistoryEvent,
  PredictResponse,
  TimelineRangeFilter,
} from '../types/emotiscope';

interface AnalyzePageProps {
  maxTextLength: number;
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  timeline: AnalyticsTimeline | null;
  timelineRange: TimelineRangeFilter;
  onTimelineRangeChange: (next: TimelineRangeFilter) => void;
  recentEvents: HistoryEvent[];
  has7dData: boolean;
  onPredictionComplete: () => Promise<void> | void;
}

const SAMPLE_PROMPTS = [
  'I am thrilled and grateful for how smoothly our team launch went today.',
  'I feel deeply lonely and discouraged after losing something so important.',
  'I truly adore spending quiet evenings with the people I love most.',
  'I am furious that nobody took responsibility for this careless mistake.',
  'I feel anxious and scared walking through the empty parking garage.',
  'I was genuinely shocked when they announced my name on stage.',
];

export function AnalyzePage({
  maxTextLength,
  summary,
  distribution,
  timeline,
  timelineRange,
  onTimelineRangeChange,
  recentEvents,
  has7dData,
  onPredictionComplete,
}: AnalyzePageProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);

  const charCount = text.length;
  const isOverLimit = charCount > maxTextLength;
  const canSubmit = text.trim().length > 0 && !isOverLimit && !loading;

  const handleAnalyze = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Enter some text before running emotion analysis.');
      return;
    }
    if (trimmed.length > maxTextLength) {
      setError(`Text exceeds the maximum length of ${maxTextLength.toLocaleString()} characters.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await emotiscopeApi.predictText(trimmed);
      setResult(response);
      setRefreshingAnalytics(true);
      try {
        await onPredictionComplete();
      } finally {
        setRefreshingAnalytics(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to classify text right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setText('');
    setResult(null);
    setError(null);
  };

  const meta = result ? getEmotionMeta(result.emotion) : null;
  const EmotionIcon = meta?.icon || Sparkles;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <img
            src="/affectsignal-symbol.png"
            alt="AffectSignal logo"
            className="h-5 w-auto object-contain"
          />
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            AffectSignal · Individual Inference
          </p>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Single Text Emotion Analysis
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
          Submit a sentence, paragraph, or short document to classify its dominant emotion using
          the pre-trained TF-IDF vectorizer and Linear SVM classifier. Live session analytics appear
          automatically below each prediction.
        </p>
      </div>

      {/* Section A — Input Workspace + Prediction Result */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <BlueprintCard className="p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <label htmlFor="emotion-input" className="text-sm font-medium text-white">
              Input Text
            </label>
            <span
              className={`font-mono text-xs tabular-nums ${
                isOverLimit ? 'text-[#E86F51]' : 'text-[#7E7E88]'
              }`}
            >
              {charCount.toLocaleString()} / {maxTextLength.toLocaleString()} chars
            </span>
          </div>

          <textarea
            id="emotion-input"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                void handleAnalyze();
              }
            }}
            placeholder="Write or paste a message to classify its underlying emotion..."
            rows={8}
            className="w-full resize-none rounded-xl border border-white/[0.1] bg-[#0B0B0C] p-4 text-[15px] leading-relaxed text-white placeholder-[#5D5D66] transition-colors focus:border-[#89F336]/65 focus:outline-none"
          />

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2.5 text-xs text-[#F4B5A4]"
            >
              {error}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!canSubmit}
                className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {loading ? (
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
                onClick={handleClear}
                disabled={loading || (!text && !result && !error)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2.5 text-sm font-medium text-[#A6A6B0] transition-colors hover:border-white/[0.25] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Eraser className="h-4 w-4" />
                Clear
              </button>
            </div>

            <span className="hidden font-mono text-[11px] text-[#6E6E78] sm:inline">
              Ctrl / Cmd + Enter to analyze
            </span>
          </div>

          {/* Try-an-example quick loader (populates input only; never auto-creates history) */}
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-[#6E6E78]">
              Load an example sentence
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setText(sample);
                    setError(null);
                  }}
                  className="rounded-lg border border-white/[0.07] bg-[#0D0D0F] px-3 py-2 text-left text-xs text-[#A6A6B0] transition-colors hover:border-[#89F336]/40 hover:text-white"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </BlueprintCard>

        {/* Animated Prediction Result Card */}
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#111113] p-8 text-center"
              >
                <Loader2 className="h-8 w-8 animate-spin text-[#89F336]" />
                <p className="mt-5 font-display text-lg font-medium text-white">
                  Transforming TF-IDF features
                </p>
                <p className="mt-1.5 text-xs text-[#8E8E98]">
                  Running Linear SVM one-vs-rest classification on the backend.
                </p>
              </motion.div>
            ) : result && meta ? (
              <motion.div
                key={result.prediction_id}
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <PerspectiveCard maxTilt={3}>
                  <div
                    className="relative overflow-hidden rounded-xl border bg-[#111113] p-7"
                    style={{ borderColor: `${meta.color}55` }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full blur-[70px]"
                      style={{ backgroundColor: `${meta.color}22` }}
                    />

                    <div className="relative space-y-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8E8E98]">
                            Predicted Emotion · 1 Record
                          </p>
                          <h2
                            className="font-display text-4xl font-semibold tracking-tight"
                            style={{ color: meta.color }}
                          >
                            {meta.label}
                          </h2>
                          <p className="text-xs text-[#A6A6B0]">{meta.shortNote}</p>
                        </div>

                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: `${meta.color}18`,
                            borderColor: `${meta.color}45`,
                            color: meta.color,
                          }}
                        >
                          <EmotionIcon className="h-6 w-6" />
                        </div>
                      </div>

                      <p className="text-sm leading-relaxed text-[#C4C4CC]">{meta.description}</p>

                      <div className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-4">
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
                            Processing Time
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-medium text-white tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[#89F336]" />
                            {result.processing_time_ms.toFixed(2)} ms
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
                            Timestamp
                          </div>
                          <div className="mt-1 font-mono text-sm font-medium text-white tabular-nums">
                            {formatTimestamp(result.timestamp)}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
                            Classifier
                          </div>
                          <div className="mt-1 font-mono text-sm text-white">{result.model}</div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
                            Length
                          </div>
                          <div className="mt-1 font-mono text-sm text-white tabular-nums">
                            {result.character_count.toLocaleString()} chars
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
                          Analyzed Text
                        </div>
                        <blockquote className="rounded-lg border border-white/[0.07] bg-[#0B0B0C] p-3.5 text-sm leading-relaxed text-[#D4D4DC]">
                          {result.text}
                        </blockquote>
                      </div>

                      <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#8E8E98]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#89F336]" />
                        <span>
                          Probability percentages are intentionally omitted because Linear SVM
                          optimizes margin distances rather than calibrated class probabilities.
                        </span>
                      </div>
                    </div>
                  </div>
                </PerspectiveCard>

                <div className="mt-6 space-y-4">
                  <ExplainablePredictionCard text={result.text} />
                  <PredictionReviewWidget
                    text={result.text}
                    predictionId={result.prediction_id}
                    initialEmotion={result.emotion}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#0E0E10] p-8 text-center"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-[#141416] text-[#89F336]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-medium text-white">
                  Ready to classify
                </h2>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#8E8E98]">
                  Enter text on the left and run analysis to reveal the predicted emotion, inference
                  duration, and live session analytics directly below.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Section B — Inline Live Analytics (revealed automatically after prediction) */}
      <AnimatePresence mode="wait">
        {loading && !result ? (
          <motion.div
            key="analytics-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <InlineAnalyticsSkeleton />
          </motion.div>
        ) : result ? (
          <InlineLiveAnalytics
            key="analytics-live"
            currentResult={result}
            summary={summary}
            distribution={distribution}
            timeline={timeline}
            timelineRange={timelineRange}
            onTimelineRangeChange={onTimelineRangeChange}
            recentEvents={recentEvents}
            has7dData={has7dData}
            refreshing={refreshingAnalytics}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
