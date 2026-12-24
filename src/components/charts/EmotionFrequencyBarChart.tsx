import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getEmotionMeta } from '../../constants/emotions';
import type { DistributionItem, PredictionSourceFilter } from '../../types/emotiscope';

interface EmotionFrequencyBarChartProps {
  data: DistributionItem[];
  dominantEmotion: string | null;
  source?: PredictionSourceFilter;
  onSourceChange?: (next: PredictionSourceFilter) => void;
  showSourceFilter?: boolean;
  loading?: boolean;
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

const SOURCE_OPTIONS: Array<{ id: PredictionSourceFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'single', label: 'Individual' },
  { id: 'bulk', label: 'Bulk CSV' },
];

/**
 * Chart 2 — Horizontal Emotion Frequency Bar Chart sorted highest to lowest,
 * highlighting the most frequently detected emotion with exact counts.
 */
export function EmotionFrequencyBarChart({
  data,
  dominantEmotion,
  source = 'all',
  onSourceChange,
  showSourceFilter = true,
  loading = false,
  height = 280,
  emptyTitle,
  emptyDescription,
}: EmotionFrequencyBarChartProps) {
  const hasData = data.some((d) => d.count > 0);
  const totalCount = data.reduce((sum, d) => sum + d.count, 0);

  const sortedData = [...data]
    .sort((a, b) => b.count - a.count)
    .map((item) => {
      const meta = getEmotionMeta(item.emotion);
      const isDominant = dominantEmotion === item.emotion && item.count > 0;
      return {
        ...item,
        name: meta.label,
        color: isDominant ? '#89F336' : meta.color,
        isDominant,
      };
    });

  const resolvedEmptyTitle =
    emptyTitle ?? `No ${source === 'all' ? '' : `${source} `}predictions recorded yet`;
  const resolvedEmptyDescription =
    emptyDescription ??
    (source === 'bulk'
      ? 'Upload and classify a CSV batch to see bulk emotion frequencies.'
      : source === 'single'
        ? 'Classify an individual text entry to see single-text counts.'
        : 'Analyze text or upload a CSV to populate live emotion frequencies.');

  const maxValue = sortedData.length > 0 ? Math.max(...sortedData.map((d) => d.count), 1) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono text-[11px] text-[#8E8E98]">
          {dominantEmotion && hasData ? (
            <>
              {totalCount === 1 ? 'Detected' : 'Most frequent'}:{' '}
              <span className="font-semibold text-[#89F336]">
                {getEmotionMeta(dominantEmotion).label}
              </span>
            </>
          ) : (
            'Sorted highest to lowest across six classes'
          )}
        </div>

        {showSourceFilter && onSourceChange && (
          <div className="flex rounded-lg border border-white/[0.1] bg-[#0B0B0C] p-0.5">
            {SOURCE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSourceChange(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  source === opt.id
                    ? 'bg-[#89F336] text-[#0B0B0C]'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div
          style={{ height }}
          className="rounded-lg border border-white/[0.06] bg-white/[0.03]"
        />
      ) : !hasData ? (
        <div
          style={{ height }}
          className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center"
        >
          <p className="text-sm font-medium text-white/80">{resolvedEmptyTitle}</p>
          <p className="mt-1 max-w-xs text-xs text-[#8E8E98]">{resolvedEmptyDescription}</p>
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sortedData}
              layout="vertical"
              margin={{ top: 6, right: 38, left: 4, bottom: 6 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                domain={[0, Math.max(maxValue, 1)]}
                tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={76}
                tick={{ fill: '#D4D4DC', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                wrapperStyle={{ zIndex: 30, pointerEvents: 'none' }}
                contentStyle={{
                  backgroundColor: '#161619',
                  borderColor: 'rgba(255,255,255,0.16)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#FFFFFF',
                }}
                formatter={(
                  value: unknown,
                  _name: unknown,
                  props: { payload?: { percentage?: number; isDominant?: boolean } }
                ) => [
                  `${Number(value).toLocaleString()} (${(props?.payload?.percentage ?? 0).toFixed(1)}%)${
                    totalCount > 1 && props?.payload?.isDominant ? ' · Dominant' : ''
                  }`,
                  'Predictions',
                ]}
              />
              <Bar
                dataKey="count"
                radius={[0, 6, 6, 0]}
                barSize={22}
                isAnimationActive
                animationDuration={650}
              >
                {sortedData.map((entry) => (
                  <Cell
                    key={entry.emotion}
                    fill={entry.color}
                    fillOpacity={entry.isDominant ? 1 : entry.count > 0 ? 0.78 : 0.18}
                    stroke={entry.isDominant && totalCount > 1 ? '#FFFFFF' : 'none'}
                    strokeWidth={entry.isDominant && totalCount > 1 ? 1 : 0}
                  />
                ))}
                <LabelList
                  dataKey="count"
                  position="right"
                  formatter={(v: unknown) => Number(v ?? 0).toLocaleString()}
                  style={{
                    fill: '#D4D4DC',
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
