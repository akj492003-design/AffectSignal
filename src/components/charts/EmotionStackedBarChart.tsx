import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMOTION_ORDER, EMOTIONS } from '../../constants/emotions';
import type { BatchSummary, DistributionItem, EmotionLabel } from '../../types/emotiscope';

interface EmotionStackedBarChartProps {
  data: DistributionItem[];
  total: number;
  label?: string;
  batches?: BatchSummary[];
  compareBatches?: boolean;
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

interface StackedRow {
  name: string;
  total: number;
  [key: string]: string | number;
}

function renderSegmentLabel(props: {
  x?: string | number;
  y?: string | number;
  width?: string | number;
  height?: string | number;
  value?: string | number | boolean | null | undefined;
}) {
  const width = Number(props.width ?? 0);
  const val = Number(props.value ?? 0);
  if (width < 40 || val < 7) return null;
  const x = Number(props.x ?? 0) + width / 2;
  const y = Number(props.y ?? 0) + Number(props.height ?? 0) / 2;
  return (
    <text
      x={x}
      y={y}
      fill="#0B0B0C"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize="10"
      fontWeight="700"
      fontFamily="JetBrains Mono, monospace"
    >
      {`${val.toFixed(0)}%`}
    </text>
  );
}

/**
 * Chart 3 — 100% Stacked Horizontal Bar Chart displaying percentage composition
 * across all six emotion classes (for the current batch, combined session, or real multi-batch comparison).
 */
export function EmotionStackedBarChart({
  data,
  total,
  label = 'Share',
  batches = [],
  compareBatches = false,
  height = 170,
  emptyTitle = 'No percentage composition yet',
  emptyDescription = 'Run an analysis to calculate the six-class percentage breakdown.',
}: EmotionStackedBarChartProps) {
  const useBatchMode = compareBatches && batches.length >= 2;

  const rows: StackedRow[] = useBatchMode
    ? batches.slice(-6).map((batch) => {
        const row: StackedRow = {
          name: `${batch.label} (#${batch.batch_number})`,
          total: batch.total_processed,
        };
        EMOTION_ORDER.forEach((em) => {
          row[em] = batch.percentages[em] ?? 0;
          row[`${em}_count`] = batch.counts[em] ?? 0;
        });
        return row;
      })
    : total > 0
      ? (() => {
          const row: StackedRow = { name: label, total };
          EMOTION_ORDER.forEach((em) => {
            const match = data.find((d) => d.emotion === em);
            row[em] = match ? match.percentage : 0;
            row[`${em}_count`] = match ? match.count : 0;
          });
          return [row];
        })()
      : [];

  if (rows.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center"
      >
        <p className="text-sm font-medium text-white/80">{emptyTitle}</p>
        <p className="mt-1 max-w-xs text-xs text-[#8E8E98]">{emptyDescription}</p>
      </div>
    );
  }

  const resolvedHeight = useBatchMode ? Math.max(height, rows.length * 46 + 64) : height;

  return (
    <div className="space-y-4">
      <div style={{ height: resolvedHeight }} className="w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.06)"
              horizontal={false}
            />
            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={useBatchMode ? 124 : 92}
              tick={{ fill: '#D4D4DC', fontSize: 11, fontFamily: 'DM Sans, sans-serif' }}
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
              itemStyle={{ color: '#FFFFFF' }}
              formatter={(
                value: unknown,
                name: unknown,
                props: { dataKey?: unknown; payload?: StackedRow }
              ) => {
                const key = String(props?.dataKey ?? '') as EmotionLabel;
                const count = props?.payload?.[`${key}_count`] ?? 0;
                return [
                  `${Number(count).toLocaleString()} · ${Number(value).toFixed(1)}%`,
                  String(name),
                ];
              }}
            />
            {EMOTION_ORDER.map((em) => (
              <Bar
                key={em}
                dataKey={em}
                name={EMOTIONS[em].label}
                stackId="emotion-share"
                fill={EMOTIONS[em].color}
                barSize={useBatchMode ? 28 : 42}
                isAnimationActive
                animationDuration={650}
                label={renderSegmentLabel}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Consistent inline emotion legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-3">
        {EMOTION_ORDER.map((em) => {
          const meta = EMOTIONS[em];
          const match = data.find((d) => d.emotion === em);
          return (
            <span
              key={em}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#A6A6B0]"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{ backgroundColor: meta.color }}
              />
              <span>{meta.label}</span>
              {!useBatchMode && match && (
                <span className="font-mono text-[#7E7E88] tabular-nums">
                  {match.percentage.toFixed(1)}%
                </span>
              )}
            </span>
          );
        })}
      </div>

      {!useBatchMode && total === 1 && (
        <p className="text-xs text-[#A6A6B0]">
          Single record analyzed: 100% belongs to one predicted class until additional entries are
          classified.
        </p>
      )}
    </div>
  );
}
