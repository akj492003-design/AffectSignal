import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMOTION_ORDER, EMOTIONS } from '../../constants/emotions';
import type { EmotionLabel, TimelineBucket, TimelineRangeFilter } from '../../types/emotiscope';

interface TimelineChartProps {
  data: TimelineBucket[];
  range?: TimelineRangeFilter;
  onRangeChange?: (next: TimelineRangeFilter) => void;
  has7dData?: boolean;
  height?: number;
  granularity?: string;
}

/**
 * Chart 4 — Six-Emotion Activity Time-Series Line Chart.
 * Uses real UTC prediction timestamps from Flask memory with interactive series toggles
 * and time-window filters. Last 7d filter appears only when actual retained data spans > 24h.
 */
export function TimelineChart({
  data,
  range = 'session',
  onRangeChange,
  has7dData = false,
  height = 285,
  granularity,
}: TimelineChartProps) {
  const [visibleSeries, setVisibleSeries] = useState<Record<EmotionLabel, boolean>>({
    sadness: true,
    joy: true,
    love: true,
    anger: true,
    fear: true,
    surprise: true,
  });

  const toggleSeries = (emotion: EmotionLabel) => {
    setVisibleSeries((prev) => {
      const activeCount = EMOTION_ORDER.filter((em) => prev[em]).length;
      if (prev[emotion] && activeCount === 1) {
        return prev; // Keep at least one series visible
      }
      return { ...prev, [emotion]: !prev[emotion] };
    });
  };

  const showAllSeries = () => {
    setVisibleSeries({
      sadness: true,
      joy: true,
      love: true,
      anger: true,
      fear: true,
      surprise: true,
    });
  };

  const rangeOptions: Array<{ id: TimelineRangeFilter; label: string }> = [
    { id: 'session', label: 'Current session' },
    { id: 'hour', label: 'Last hour' },
    { id: '24h', label: 'Last 24 hours' },
    ...(has7dData ? [{ id: '7d' as TimelineRangeFilter, label: 'Last 7 days' }] : []),
  ];

  const allSelected = EMOTION_ORDER.every((em) => visibleSeries[em]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onRangeChange && (
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0B0B0C] p-0.5">
            {rangeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onRangeChange(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  range === opt.id
                    ? 'bg-[#89F336] text-[#0B0B0C]'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {granularity && data.length > 0 && (
          <span className="font-mono text-[11px] text-[#7E7E88]">
            Bucket granularity: {granularity}
          </span>
        )}
      </div>

      {/* Interactive legend allowing individual emotion series to be toggled */}
      <div className="flex flex-wrap items-center gap-2">
        {EMOTION_ORDER.map((em) => {
          const meta = EMOTIONS[em];
          const active = visibleSeries[em];
          return (
            <button
              key={em}
              type="button"
              onClick={() => toggleSeries(em)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-white/[0.18] bg-white/[0.05] text-white'
                  : 'border-white/[0.06] bg-transparent text-[#6E6E78] hover:text-[#A6A6B0]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-sm transition-opacity"
                style={{
                  backgroundColor: meta.color,
                  opacity: active ? 1 : 0.25,
                }}
              />
              {meta.label}
            </button>
          );
        })}

        {!allSelected && (
          <button
            type="button"
            onClick={showAllSeries}
            className="px-2 py-1 text-[11px] font-medium text-[#89F336] hover:underline whitespace-nowrap"
          >
            Reset legend
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div
          style={{ height }}
          className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center"
        >
          <p className="text-sm font-medium text-white/80">
            Insufficient timestamp data for this window
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#8E8E98]">
            Timeline activity reflects only real prediction timestamps recorded in this session. No
            historical or synthetic events are generated.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div style={{ height }} className="w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 14, left: -16, bottom: 4 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="bucket"
                  tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  tickLine={false}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  wrapperStyle={{ zIndex: 30, pointerEvents: 'none' }}
                  contentStyle={{
                    backgroundColor: '#161619',
                    borderColor: 'rgba(255,255,255,0.16)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono, monospace',
                    color: '#FFFFFF',
                  }}
                  itemStyle={{ padding: '1px 0' }}
                  labelFormatter={(label) => `Time: ${String(label)}`}
                />
                {EMOTION_ORDER.map((em) =>
                  visibleSeries[em] ? (
                    <Line
                      key={em}
                      type="monotone"
                      dataKey={em}
                      name={EMOTIONS[em].label}
                      stroke={EMOTIONS[em].color}
                      strokeWidth={2}
                      dot={{ r: data.length <= 2 ? 4.5 : 3, fill: '#0B0B0C', strokeWidth: 1.75 }}
                      activeDot={{ r: 5, fill: EMOTIONS[em].color, stroke: '#0B0B0C', strokeWidth: 2 }}
                      isAnimationActive
                      animationDuration={650}
                    />
                  ) : null
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {data.length === 1 && (
            <p className="text-xs text-[#8E8E98]">
              Only one timestamp bucket exists so far. Additional predictions at later timestamps
              will connect into multi-point trend lines.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
