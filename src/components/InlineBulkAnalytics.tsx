import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BatchComparisonChart } from './charts/BatchComparisonChart';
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
  BatchSummary,
  BulkPredictResponse,
  DistributionItem,
  HistoryEvent,
  TimelineRangeFilter,
} from '../types/emotiscope';

type BulkAnalyticsScope = 'batch' | 'session';
type BatchCompareMode = 'counts' | 'percentages';

interface InlineBulkAnalyticsProps {
  batchResult: BulkPredictResponse;
  batches: BatchSummary[];
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  timeline: AnalyticsTimeline | null;
  timelineRange: TimelineRangeFilter;
  onTimelineRangeChange: (next: TimelineRangeFilter) => void;
  recentEvents: HistoryEvent[];
  has7dData: boolean;
}

/**
 * Inline analytics sections rendered directly underneath the Bulk CSV results table.
 * Defaults to "Current CSV Batch" and supports instant client-side toggling to
 * "Combined Session Analytics" without re-running inference.
 */
export function InlineBulkAnalytics({
  batchResult,
  batches,
  summary,
  distribution,
  timeline,
  timelineRange,
  onTimelineRangeChange,
  recentEvents,
  has7dData,
}: InlineBulkAnalyticsProps) {
  const [scope, setScope] = useState<BulkAnalyticsScope>('batch');
  const [compareMode, setCompareMode] = useState<BatchCompareMode>('counts');

  // Derive exact current-batch distribution items across all six classes
  const batchDistribution: DistributionItem[] = useMemo(() => {
    const total = batchResult.processed_count;
    return EMOTION_ORDER.map((em) => {
      const count = batchResult.batch_distribution[em] ?? 0;
      const percentage = total > 0 ? (count / total) * 100 : 0;
      return { emotion: em, count, percentage };
    });
  }, [batchResult]);

  const batchDominant = useMemo(() => {
    const sorted = [...batchDistribution].sort((a, b) => b.count - a.count);
    return sorted[0] && sorted[0].count > 0 ? sorted[0].emotion : null;
  }, [batchDistribution]);

  const batchDominantItem = batchDistribution.find((d) => d.emotion === batchDominant) ?? null;

  const sessionDistribution: DistributionItem[] =
    distribution?.distribution ??
    EMOTION_ORDER.map((em) => ({
      emotion: em,
      count: summary?.emotion_counts?.[em] ?? 0,
      percentage: summary?.emotion_percentages?.[em] ?? 0,
    }));

  const sessionTotal = summary?.total_texts_analyzed ?? distribution?.total ?? 0;
  const sessionDominant = distribution?.dominant_emotion ?? summary?.dominant_emotion ?? null;

  const activeData = scope === 'batch' ? batchDistribution : sessionDistribution;
  const activeTotal = scope === 'batch' ? batchResult.processed_count : sessionTotal;
  const activeDominant = scope === 'batch' ? batchDominant : sessionDominant;
  const activeScopeLabel =
    scope === 'batch' ? batchResult.batch_label : 'Combined Session';

  const failedInferenceCount = Math.max(
    0,
    batchResult.total_rows - batchResult.processed_count - batchResult.skipped_empty_count
  );
  const dominantBatchMeta = getEmotionMeta(batchDominant);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-10"
    >
      {/* SECTION A — Bulk Processing Summary */}
      <section aria-label="Bulk processing summary" className="space-y-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            Section A · Bulk Processing Summary
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
            {batchResult.batch_label}
          </h2>
          <p className="text-sm text-[#A6A6B0]">
            Real backend inference metrics for this CSV upload. Empty rows are excluded from
            prediction counts and never fabricated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <BlueprintCard highlight className="p-5">
            <p className="text-xs text-[#A6A6B0]">Total Rows Processed</p>
            <div className="mt-2">
              <AnimatedCounter
                value={batchResult.total_rows}
                className="text-3xl font-semibold tracking-tight text-white"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#7E7E88]">
              {batchResult.text_column ? `Column: ${batchResult.text_column}` : batchResult.batch_id}
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Successful Predictions</p>
            <div className="mt-2">
              <AnimatedCounter
                value={batchResult.processed_count}
                className="text-3xl font-semibold tracking-tight text-[#89F336]"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {batchResult.total_rows > 0
                ? `${((batchResult.processed_count / batchResult.total_rows) * 100).toFixed(1)}% of rows`
                : '0% of rows'}
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Skipped / Failed</p>
            <div className="mt-2">
              <AnimatedCounter
                value={batchResult.skipped_empty_count + failedInferenceCount}
                className="text-3xl font-semibold tracking-tight text-white"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {batchResult.skipped_empty_count.toLocaleString()} empty ·{' '}
              {failedInferenceCount.toLocaleString()} failed
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Processing Duration</p>
            <div className="mt-2">
              <AnimatedCounter
                value={batchResult.total_processing_time_ms}
                decimals={2}
                suffix=" ms"
                className="text-3xl font-semibold tracking-tight text-white"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              Avg {batchResult.average_processing_time_ms.toFixed(2)} ms / row
            </p>
          </BlueprintCard>

          <BlueprintCard className="p-5">
            <p className="text-xs text-[#A6A6B0]">Most Frequent Emotion</p>
            <div
              className="mt-2 font-display text-2xl font-semibold tracking-tight"
              style={{ color: batchDominant ? dominantBatchMeta.color : '#6E6E78' }}
            >
              {batchDominant ? formatEmotionLabel(batchDominant) : 'None'}
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {batchDominantItem
                ? `${batchDominantItem.count.toLocaleString()} · ${batchDominantItem.percentage.toFixed(1)}%`
                : 'No records classified'}
            </p>
          </BlueprintCard>
        </div>
      </section>

      {/* SECTION B — CSV Emotion Analytics with Instant Scope Switch */}
      <section aria-label="CSV emotion analytics" className="space-y-6 border-t border-white/[0.08] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
              Section B · {scope === 'batch' ? 'Current CSV Batch Analytics' : 'Combined Session Analytics'}
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              Emotion Distribution &amp; Frequency
            </h2>
            <p className="text-sm text-[#A6A6B0]">
              {scope === 'batch'
                ? `Showing ${batchResult.processed_count.toLocaleString()} records from ${batchResult.batch_label}. Switch to Combined Session Analytics to include prior predictions.`
                : `Showing all ${sessionTotal.toLocaleString()} successful predictions across single-text and bulk CSV runs in this session.`}
            </p>
          </div>

          {/* Required Segmented Control */}
          <div
            role="tablist"
            aria-label="Analytics scope"
            className="flex rounded-lg border border-white/[0.12] bg-[#0B0B0C] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'batch'}
              onClick={() => setScope('batch')}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                scope === 'batch'
                  ? 'bg-[#89F336] text-[#0B0B0C]'
                  : 'text-[#A6A6B0] hover:text-white'
              }`}
            >
              Current CSV Batch
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'session'}
              onClick={() => setScope('session')}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                scope === 'session'
                  ? 'bg-[#89F336] text-[#0B0B0C]'
                  : 'text-[#A6A6B0] hover:text-white'
              }`}
            >
              Combined Session Analytics
            </button>
          </div>
        </div>

        {/* Six Emotion Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {activeData.map((item) => {
            const meta = getEmotionMeta(item.emotion);
            const Icon = meta.icon;
            const isDom = activeTotal > 1 && activeDominant === item.emotion && item.count > 0;
            return (
              <div
                key={item.emotion}
                className={`rounded-xl border bg-[#111113] p-4 transition-colors ${
                  isDom ? 'border-[#89F336]/55' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-xs font-medium ${
                      isDom ? 'text-[#89F336]' : 'text-[#A6A6B0]'
                    }`}
                  >
                    {meta.label}
                  </span>
                  <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: meta.color }} />
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                  {item.count.toLocaleString()}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#7E7E88] tabular-nums">
                  {item.percentage.toFixed(1)}%{isDom ? ' · Top' : ''}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts 1 & 2 */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <BlueprintCard className="min-w-0 p-6">
            <div className="mb-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Emotion Distribution
              </h3>
              <p className="text-xs text-[#8E8E98]">
                {activeScopeLabel} · {activeTotal.toLocaleString()} total{' '}
                {activeTotal === 1 ? 'record' : 'records'}
              </p>
            </div>
            <EmotionDonutChart
              data={activeData}
              total={activeTotal}
              dominantEmotion={activeDominant}
              height={265}
            />
          </BlueprintCard>

          <BlueprintCard className="min-w-0 p-6">
            <div className="mb-3">
              <h3 className="font-display text-lg font-semibold text-white">
                Emotion Frequency
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Horizontal counts sorted highest to lowest ({activeScopeLabel})
              </p>
            </div>
            <EmotionFrequencyBarChart
              data={activeData}
              dominantEmotion={activeDominant}
              showSourceFilter={false}
              height={265}
            />
          </BlueprintCard>
        </div>

        {/* Chart 3: 100% Stacked Percentage Bar Chart */}
        <BlueprintCard className="min-w-0 p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Emotion Percentage Composition
              </h3>
              <p className="text-xs text-[#8E8E98]">
                100% stacked composition for {activeScopeLabel}
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {activeTotal.toLocaleString()} {activeTotal === 1 ? 'record' : 'records'}
            </span>
          </div>
          <EmotionStackedBarChart
            data={activeData}
            total={activeTotal}
            label={scope === 'batch' ? 'This Batch' : 'Session'}
            height={130}
          />
        </BlueprintCard>

        {/* Batch-level Comparison (real temporary batches only) */}
        <BlueprintCard className="min-w-0 space-y-5 p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Batch-Level Statistics &amp; Comparison
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Compare actual uploaded CSV batches held temporarily in backend memory ({batches.length}{' '}
                {batches.length === 1 ? 'batch' : 'batches'} recorded)
              </p>
            </div>

            {batches.length >= 2 && (
              <div className="flex rounded-lg border border-white/[0.1] bg-[#0B0B0C] p-0.5">
                <button
                  type="button"
                  onClick={() => setCompareMode('counts')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    compareMode === 'counts'
                      ? 'bg-[#89F336] text-[#0B0B0C]'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Counts
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode('percentages')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    compareMode === 'percentages'
                      ? 'bg-[#89F336] text-[#0B0B0C]'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  100% Share
                </button>
              </div>
            )}
          </div>

          {compareMode === 'percentages' && batches.length >= 2 ? (
            <EmotionStackedBarChart
              data={batchDistribution}
              total={batchResult.processed_count}
              batches={batches}
              compareBatches
              height={220}
            />
          ) : (
            <BatchComparisonChart batches={batches} height={300} />
          )}

          {batches.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[#0D0D0F]">
                  <tr>
                    <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                      Batch
                    </th>
                    <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                      Timestamp
                    </th>
                    <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                      Classified
                    </th>
                    <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                      Skipped
                    </th>
                    <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                      Dominant
                    </th>
                    <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[...batches].reverse().map((b) => {
                    const meta = getEmotionMeta(b.dominant_emotion);
                    const isCurrent = b.batch_id === batchResult.batch_id;
                    return (
                      <tr key={b.batch_id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-medium text-white whitespace-nowrap">
                          {b.label} (#{b.batch_number})
                          {isCurrent && (
                            <span className="ml-2 font-mono text-[10px] text-[#89F336]">
                              Current
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#8E8E98] tabular-nums whitespace-nowrap">
                          {formatTimestamp(b.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-white tabular-nums">
                          {b.total_processed.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[#7E7E88] tabular-nums">
                          {b.skipped_empty_count.toLocaleString()}
                        </td>
                        <td
                          className="px-4 py-2.5 font-medium whitespace-nowrap"
                          style={{ color: b.dominant_emotion ? meta.color : '#6E6E78' }}
                        >
                          {b.dominant_emotion ? meta.label : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[#8E8E98] tabular-nums whitespace-nowrap">
                          {b.total_processing_time_ms.toFixed(2)} ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </BlueprintCard>
      </section>

      {/* SECTION C — Live Session Analytics (Timeline & Recent Events) */}
      <section aria-label="Live session activity" className="space-y-5 border-t border-white/[0.08] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
              Section C · Live Session Activity
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              Prediction Timeline &amp; Recent Events
            </h2>
            <p className="text-sm text-[#A6A6B0]">
              Cumulative session total:{' '}
              <span className="font-mono font-medium text-white tabular-nums">
                {sessionTotal.toLocaleString()}
              </span>{' '}
              predictions ({summary?.single_count ?? 0} single · {summary?.bulk_count ?? 0} bulk ·{' '}
              {summary?.batch_count ?? 0} {summary?.batch_count === 1 ? 'batch' : 'batches'}).
              Bulk records keep their actual processing timestamp without synthetic spreading.
            </p>
          </div>
          {sessionDominant && (
            <span className="font-mono text-xs text-[#A6A6B0]">
              Session top class:{' '}
              <span className="font-semibold" style={{ color: getEmotionMeta(sessionDominant).color }}>
                {formatEmotionLabel(sessionDominant)}
              </span>
            </span>
          )}
        </div>

        {/* Chart 4: Session Activity Time-Series Line Chart */}
        <BlueprintCard className="min-w-0 p-6">
          <div className="mb-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Emotion Activity Over Time
            </h3>
            <p className="text-xs text-[#8E8E98]">
              Six-emotion trend lines plotted strictly from recorded UTC timestamps
            </p>
          </div>
          <TimelineChart
            data={timeline?.timeline ?? []}
            range={timelineRange}
            onRangeChange={onTimelineRangeChange}
            has7dData={has7dData}
            granularity={timeline?.granularity}
            height={280}
          />
        </BlueprintCard>

        {/* Recent Prediction Events */}
        <BlueprintCard className="min-w-0 p-6">
          <h3 className="font-display text-lg font-semibold text-white">
            Recent Prediction Events
          </h3>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Most recent events logged in temporary backend memory
          </p>

          {recentEvents.length === 0 ? (
            <div className="mt-4 flex h-32 items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center text-xs text-[#7E7E88]">
              Waiting for session events to synchronize.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {recentEvents.slice(0, 10).map((ev) => {
                const meta = getEmotionMeta(ev.emotion);
                const isFromCurrentBatch = ev.batch_id === batchResult.batch_id;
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
                        {isFromCurrentBatch ? ' · This batch' : ''}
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
      </section>
    </motion.div>
  );
}
