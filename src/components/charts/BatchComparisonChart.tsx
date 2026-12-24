import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMOTION_ORDER, EMOTIONS } from '../../constants/emotions';
import type { BatchSummary } from '../../types/emotiscope';

interface BatchComparisonChartProps {
  batches: BatchSummary[];
  height?: number;
}

/**
 * Chart 4 — Grouped Bar Chart comparing emotion distributions across multiple
 * temporary CSV batches. Only renders chart bars when >= 2 batches exist.
 */
export function BatchComparisonChart({ batches, height = 320 }: BatchComparisonChartProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Default to selecting the latest batches (up to 6) whenever batch list grows
  useEffect(() => {
    setSelectedIds((prev) => {
      const validPrev = prev.filter((id) => batches.some((b) => b.batch_id === id));
      if (validPrev.length >= 2) return validPrev;
      return batches.slice(-6).map((b) => b.batch_id);
    });
  }, [batches]);

  const toggleBatch = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const chartData = useMemo(() => {
    return batches
      .filter((b) => selectedIds.includes(b.batch_id))
      .map((batch) => ({
        name: `${batch.label} (#${batch.batch_number})`,
        total: batch.total_processed,
        sadness: batch.counts.sadness ?? 0,
        joy: batch.counts.joy ?? 0,
        love: batch.counts.love ?? 0,
        anger: batch.counts.anger ?? 0,
        fear: batch.counts.fear ?? 0,
        surprise: batch.counts.surprise ?? 0,
      }));
  }, [batches, selectedIds]);

  if (batches.length < 2) {
    return (
      <div
        style={{ height: 220 }}
        className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#0D0D0F] px-6 text-center"
      >
        <p className="font-display text-base font-medium text-white">
          {batches.length === 0
            ? 'Upload at least two CSV batches to compare'
            : 'One CSV batch recorded — upload another to compare'}
        </p>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#8E8E98]">
          Each uploaded CSV becomes a uniquely identified temporary batch held only in backend
          memory. Batch comparison never fabricates placeholder batches.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Interactive Batch Selection Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
          Batches:
        </span>
        {batches.map((b) => {
          const active = selectedIds.includes(b.batch_id);
          return (
            <button
              key={b.batch_id}
              type="button"
              onClick={() => toggleBatch(b.batch_id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-[#89F336] text-[#0B0B0C]'
                  : 'border border-white/[0.12] text-[#A6A6B0] hover:text-white'
              }`}
            >
              {b.label} (#{b.batch_number}) · {b.total_processed}
            </button>
          );
        })}
      </div>

      {chartData.length === 0 ? (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] text-xs text-[#8E8E98]"
        >
          Select at least one batch above to display its emotion counts.
        </div>
      ) : (
        <div style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: '#A6A6B0', fontSize: 11, fontFamily: 'DM Sans, sans-serif' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                contentStyle={{
                  backgroundColor: '#161619',
                  borderColor: 'rgba(255,255,255,0.16)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#FFFFFF',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#A6A6B0' }} />
              {EMOTION_ORDER.map((em) => (
                <Bar
                  key={em}
                  dataKey={em}
                  name={EMOTIONS[em].label}
                  fill={EMOTIONS[em].color}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive
                  animationDuration={650}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
