import { motion } from 'framer-motion';
import { EmotionDonutChart } from './charts/EmotionDonutChart';
import { EmotionFrequencyBarChart } from './charts/EmotionFrequencyBarChart';
import { EmotionStackedBarChart } from './charts/EmotionStackedBarChart';
import { TimelineChart } from './charts/TimelineChart';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { BlueprintCard } from './motion/BlueprintCard';
import {
  EMOTION_ORDER,
  formatEmotionLabel,
  formatTimestamp,
  getEmotionMeta,
} from '../constants/emotions';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  HistoryEvent,
  PredictResponse,
  TimelineRangeFilter,
} from '../types/emotiscope';

interface InlineLiveAnalyticsProps {
  currentResult: PredictResponse;
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  timeline: AnalyticsTimeline | null;
  timelineRange: TimelineRangeFilter;
  onTimelineRangeChange: (next: TimelineRangeFilter) => void;
  recentEvents: HistoryEvent[];
  has7dData: boolean;
  refreshing?: boolean;
}

/**
 * Shared inline Live Analytics section rendered directly underneath the Single Text
 * prediction result card. Clearly separates the current 1-record submission from
 * cumulative backend-session statistics.
 */
export function InlineLiveAnalytics({
  currentResult,
  summary,
  distribution,
  timeline,
  timelineRange,
  onTimelineRangeChange,
  recentEvents,
  has7dData,
  refreshing = false,
}: InlineLiveAnalyticsProps) {
  const total = summary?.total_texts_analyzed ?? distribution?.total ?? 0;
  const dominant = distribution?.dominant_emotion ?? summary?.dominant_emotion ?? null;
  const dominantMeta = getEmotionMeta(dominant);
  const currentMeta = getEmotionMeta(currentResult.emotion);
  const CurrentIcon = currentMeta.icon;
  const diversity = summary?.emotion_diversity ?? 0;
  const avgMs = summary?.average_processing_time_ms ?? 0;
  const dominantCount = summary?.most_frequent_count ?? 0;
  const dominantPct = total > 0 ? (dominantCount / total) * 100 : 0;

  const distItems =
    distribution?.distribution ??
    EMOTION_ORDER.map((em) => ({
      emotion: em,
      count: summary?.emotion_counts?.[em] ?? 0,
      percentage: summary?.emotion_percentages?.[em] ?? 0,
    }));

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Live session analytics"
      className="space-y-6 border-t border-white/[0.08] pt-8"
    >
      {/* Section Heading + Current vs Session Clarity */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            Live Analytics · Current Backend Session
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Session Emotion Breakdown
          </h2>
          <p className="max-w-2xl text-sm text-[#A6A6B0]">
            The latest submission contains <span className="font-medium text-white">1 record</span>{' '}
            classified as{' '}
            <span className="font-medium" style={{ color: currentMeta.color }}>
              {currentMeta.label}
            </span>
            . A single prediction does not represent a meaningful six-class distribution — charts
            below aggregate all <span className="font-mono text-white tabular-nums">{total.toLocaleString()}</span>{' '}
            successful {total === 1 ? 'prediction' : 'predictions'} recorded in this session.
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-[#A6A6B0]">
          <CurrentIcon className="h-4 w-4 shrink-0" style={{ color: currentMeta.color }} />
          <span>
            Current prediction:{' '}
            <span className="font-medium text-white">{currentMeta.label}</span>
          </span>
          <span aria-hidden="true" className="text-[#44444C]">
            ·
          </span>
          <span className="font-mono tabular-nums">
            {currentResult.processing_time_ms.toFixed(2)} ms
          </span>
        </div>
      </div>

      {/* 4 Required KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BlueprintCard highlight className="p-5">
          <p className="text-xs text-[#A6A6B0]">Total Session Predictions</p>
          <div className="mt-2">
            {refreshing && total === 0 ? (
              <div className="h-9 w-20 rounded bg-white/[0.06]" />
            ) : (
              <AnimatedCounter
                value={total}
                className="text-3xl font-semibold tracking-tight text-white"
              />
            )}
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            {summary?.single_count ?? 0} single · {summary?.bulk_count ?? 0} bulk CSV
          </p>
        </BlueprintCard>

        <BlueprintCard className="p-5">
          <p className="text-xs text-[#A6A6B0]">Most Frequent Emotion</p>
          <div
            className="mt-2 font-display text-2xl font-semibold tracking-tight"
            style={{ color: dominant ? dominantMeta.color : '#6E6E78' }}
          >
            {dominant ? formatEmotionLabel(dominant) : 'Pending'}
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            {dominant && total > 0
              ? `${dominantCount.toLocaleString()} · ${dominantPct.toFixed(1)}% of session`
              : 'Awaiting session records'}
          </p>
        </BlueprintCard>

        <BlueprintCard className="p-5">
          <p className="text-xs text-[#A6A6B0]">Detected Emotion Categories</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <AnimatedCounter
              value={diversity}
              className="text-3xl font-semibold tracking-tight text-white"
            />
            <span className="font-mono text-sm text-[#7E7E88]">
              / {summary?.total_emotion_classes ?? 6}
            </span>
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88]">
            Distinct classes observed
          </p>
        </BlueprintCard>

        <BlueprintCard className="p-5">
          <p className="text-xs text-[#A6A6B0]">Average Processing Time</p>
          <div className="mt-2">
            <AnimatedCounter
              value={avgMs}
              decimals={2}
              suffix=" ms"
              className="text-3xl font-semibold tracking-tight text-white"
            />
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            Latest: {currentResult.processing_time_ms.toFixed(2)} ms
          </p>
        </BlueprintCard>
      </div>

      {/* Charts 1 & 2: Donut + Horizontal Frequency Bar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BlueprintCard className="min-w-0 p-6">
          <div className="mb-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Emotion Distribution
            </h3>
            <p className="text-xs text-[#8E8E98]">
              Six-class session breakdown · {total.toLocaleString()} total{' '}
              {total === 1 ? 'record' : 'records'}
            </p>
          </div>
          <EmotionDonutChart
            data={distItems}
            total={total}
            dominantEmotion={dominant}
            height={265}
          />
        </BlueprintCard>

        <BlueprintCard className="min-w-0 p-6">
          <div className="mb-3">
            <h3 className="font-display text-lg font-semibold text-white">
              Emotion Frequency
            </h3>
            <p className="text-xs text-[#8E8E98]">
              Horizontal count comparison sorted highest to lowest
            </p>
          </div>
          <EmotionFrequencyBarChart
            data={distItems}
            dominantEmotion={dominant}
            showSourceFilter={false}
            height={265}
          />
        </BlueprintCard>
      </div>

      {/* Chart 3: 100% Stacked Percentage Composition */}
      <BlueprintCard className="min-w-0 p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Emotion Percentage Composition
            </h3>
            <p className="text-xs text-[#8E8E98]">
              100% stacked share across all six classes in the current session
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#7E7E88] tabular-nums">
            {total.toLocaleString()} {total === 1 ? 'record' : 'records'}
          </span>
        </div>
        <EmotionStackedBarChart
          data={distItems}
          total={total}
          label="Session"
          height={130}
        />
      </BlueprintCard>

      {/* Chart 4: 6-Emotion Time-Series Line Chart */}
      <BlueprintCard className="min-w-0 p-6">
        <div className="mb-4">
          <h3 className="font-display text-lg font-semibold text-white">
            Emotion Activity Timeline
          </h3>
          <p className="text-xs text-[#8E8E98]">
            Classification counts by real UTC timestamp across all six emotion series
          </p>
        </div>
        <TimelineChart
          data={timeline?.timeline ?? []}
          range={timelineRange}
          onRangeChange={onTimelineRangeChange}
          has7dData={has7dData}
          granularity={timeline?.granularity}
          height={270}
        />
      </BlueprintCard>

      {/* Emotion Counts/Percentages + Recent Prediction Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <BlueprintCard className="min-w-0 p-6 lg:col-span-6">
          <h3 className="font-display text-lg font-semibold text-white">
            Emotion Counts &amp; Percentages
          </h3>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Exact cumulative figures across the six supported emotion classes
          </p>
          <div className="mt-5 divide-y divide-white/[0.06]">
            {distItems.map((item) => {
              const meta = getEmotionMeta(item.emotion);
              const isDom = total > 1 && item.emotion === dominant && item.count > 0;
              return (
                <div
                  key={item.emotion}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <span className="inline-flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{
                        backgroundColor: meta.color,
                        opacity: item.count > 0 ? 1 : 0.25,
                      }}
                    />
                    <span className={isDom ? 'font-semibold text-[#89F336]' : 'text-white'}>
                      {meta.label}
                    </span>
                    {isDom && (
                      <span className="font-mono text-[10px] text-[#8E8E98]">Top class</span>
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-[#A6A6B0] tabular-nums">
                    {item.count.toLocaleString()} · {item.percentage.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        </BlueprintCard>

        <BlueprintCard className="min-w-0 p-6 lg:col-span-6">
          <h3 className="font-display text-lg font-semibold text-white">
            Recent Prediction Activity
          </h3>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Newest successful classifications recorded in this session
          </p>

          {recentEvents.length === 0 ? (
            <div className="mt-5 flex h-44 items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center text-xs text-[#7E7E88]">
              Waiting for session activity log to synchronize.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {recentEvents.slice(0, 8).map((ev) => {
                const meta = getEmotionMeta(ev.emotion);
                const isLatest = ev.id === currentResult.prediction_id;
                return (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-medium text-white">{meta.label}</span>
                      <span className="text-[#44444C]">·</span>
                      <span className="font-mono text-[11px] text-[#7E7E88]">
                        {ev.input_type === 'bulk' ? 'Bulk CSV' : 'Single'}
                        {isLatest ? ' · Current' : ''}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#8E8E98] tabular-nums">
                      {ev.processing_time_ms.toFixed(2)} ms · {formatTimestamp(ev.timestamp)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </BlueprintCard>
      </div>
    </motion.section>
  );
}

/**
 * Matching loading skeleton shown underneath the input area while a single-text
 * prediction request is in flight.
 */
export function InlineAnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live analytics"
      className="space-y-6 border-t border-white/[0.08] pt-8"
    >
      <div className="space-y-2">
        <div className="h-3 w-48 rounded bg-white/[0.06]" />
        <div className="h-7 w-72 rounded bg-white/[0.08]" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-white/[0.07] bg-[#111113] p-5"
          >
            <div className="h-3 w-28 rounded bg-white/[0.06]" />
            <div className="mt-4 h-7 w-16 rounded bg-white/[0.09]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-80 rounded-xl border border-white/[0.07] bg-[#111113]" />
        <div className="h-80 rounded-xl border border-white/[0.07] bg-[#111113]" />
      </div>
    </div>
  );
}
