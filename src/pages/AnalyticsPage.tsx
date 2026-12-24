import { RefreshCw } from 'lucide-react';
import { EmotionDonutChart } from '../components/charts/EmotionDonutChart';
import { TimelineChart } from '../components/charts/TimelineChart';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { formatEmotionLabel, formatTimestamp, getEmotionMeta } from '../constants/emotions';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  HistoryEvent,
  TimelineRangeFilter,
} from '../types/emotiscope';

interface AnalyticsPageProps {
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  timeline: AnalyticsTimeline | null;
  timelineRange: TimelineRangeFilter;
  onTimelineRangeChange: (next: TimelineRangeFilter) => void;
  recentEvents: HistoryEvent[];
  onRefresh: () => void;
}

export function AnalyticsPage({
  summary,
  distribution,
  timeline,
  timelineRange,
  onTimelineRangeChange,
  recentEvents,
  onRefresh,
}: AnalyticsPageProps) {
  const total = summary?.total_texts_analyzed ?? 0;
  const dominant = distribution?.dominant_emotion ?? summary?.dominant_emotion ?? null;
  const dominantMeta = getEmotionMeta(dominant);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            Live Application Session Analytics
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Real-Time Emotion Analytics
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
            Reflects actual single-text and bulk CSV predictions processed during this active
            session. Historical research evaluation benchmarks are kept separate under Model
            Evaluation.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#89F336]/50 hover:text-[#89F336]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Top session counters */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <BlueprintCard highlight className="p-6">
          <p className="text-xs text-[#A6A6B0]">Total Predictions</p>
          <div className="mt-2">
            <AnimatedCounter
              value={total}
              className="text-4xl font-semibold tracking-tight text-white"
            />
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            {summary?.single_count ?? 0} single · {summary?.bulk_count ?? 0} bulk ·{' '}
            {summary?.batch_count ?? 0} batches
          </p>
        </BlueprintCard>

        <BlueprintCard className="p-6">
          <p className="text-xs text-[#A6A6B0]">Dominant Emotion</p>
          <div
            className="mt-2 font-display text-3xl font-semibold tracking-tight"
            style={{ color: dominant ? dominantMeta.color : '#6E6E78' }}
          >
            {dominant ? formatEmotionLabel(dominant) : 'None yet'}
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            {dominant && total > 0
              ? `${summary?.most_frequent_count ?? 0} detections (${(((summary?.most_frequent_count ?? 0) / total) * 100).toFixed(1)}%)`
              : 'Awaiting live events'}
          </p>
        </BlueprintCard>

        <BlueprintCard className="p-6">
          <p className="text-xs text-[#A6A6B0]">Last Activity Stamp</p>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums">
            {formatTimestamp(summary?.last_updated_at)}
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
            Avg inference {(summary?.average_processing_time_ms ?? 0).toFixed(2)} ms
          </p>
        </BlueprintCard>
      </div>

      {/* Chart 1 (Donut) + Chart 3 (Time-Series with Range Filters) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BlueprintCard className="p-6">
          <div className="mb-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Emotion Distribution
            </h2>
            <p className="text-xs text-[#8E8E98]">
              Six-class live breakdown with centered session count
            </p>
          </div>
          <EmotionDonutChart
            data={distribution?.distribution ?? []}
            total={distribution?.total ?? 0}
            height={285}
          />
        </BlueprintCard>

        <BlueprintCard className="p-6">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Prediction Activity Over Time
            </h2>
            <p className="text-xs text-[#8E8E98]">
              Real UTC timestamps · {timeline?.granularity ?? 'event'} buckets
            </p>
          </div>
          <TimelineChart
            data={timeline?.timeline ?? []}
            range={timelineRange}
            onRangeChange={onTimelineRangeChange}
            granularity={timeline?.granularity}
            height={250}
          />
        </BlueprintCard>
      </div>

      {/* Emotion-wise Percentages + Recent Prediction Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <BlueprintCard className="p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-white">
            Emotion Comparison &amp; Share
          </h2>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Proportion of total live session classifications per emotion class
          </p>

          <div className="mt-6 space-y-4">
            {(distribution?.distribution ?? []).map((item) => {
              const meta = getEmotionMeta(item.emotion);
              return (
                <div key={item.emotion} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-white">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[#A6A6B0] tabular-nums">
                      {item.count.toLocaleString()} · {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, item.percentage)}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </BlueprintCard>

        <BlueprintCard className="p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Recent Prediction Activity
          </h2>
          <p className="mt-1 text-xs text-[#8E8E98]">Latest events recorded this session</p>

          {recentEvents.length === 0 ? (
            <div className="mt-6 flex h-56 items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center text-xs text-[#7E7E88]">
              No session events yet. Run a text or CSV prediction to populate live activity.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {recentEvents.slice(0, 8).map((ev) => {
                const meta = getEmotionMeta(ev.emotion);
                return (
                  <div key={ev.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-medium text-white">{meta.label}</span>
                      <span className="font-mono text-[10px] uppercase text-[#6E6E78]">
                        {ev.input_type}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#7E7E88] tabular-nums">
                      {ev.processing_time_ms.toFixed(2)} ms · {formatTimestamp(ev.timestamp)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </BlueprintCard>
      </div>
    </div>
  );
}
