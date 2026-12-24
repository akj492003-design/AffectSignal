import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { getEmotionMeta } from '../../constants/emotions';
import type { DistributionItem } from '../../types/emotiscope';

interface EmotionDonutChartProps {
  data: DistributionItem[];
  total: number;
  dominantEmotion?: string | null;
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Chart 1 — Interactive Emotion Distribution Donut Chart with centered total count,
 * dominant class emphasis, and six-class counts/percentages.
 */
export function EmotionDonutChart({
  data,
  total,
  dominantEmotion = null,
  height = 290,
  emptyTitle = 'No emotion distribution yet',
  emptyDescription = 'Analyze individual text or upload a CSV batch to populate the six-class donut breakdown.',
}: EmotionDonutChartProps) {
  const activeSlices = data
    .filter((d) => d.count > 0)
    .map((item) => {
      const meta = getEmotionMeta(item.emotion);
      const isDominant = dominantEmotion ? item.emotion === dominantEmotion : false;
      return {
        ...item,
        name: meta.label,
        color: meta.color,
        isDominant,
      };
    });

  const computedDominant =
    dominantEmotion ??
    (activeSlices.length > 0
      ? [...activeSlices].sort((a, b) => b.count - a.count)[0].emotion
      : null);

  if (total === 0 || activeSlices.length === 0) {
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

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div style={{ height }} className="relative w-full min-w-0 sm:col-span-7">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activeSlices}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="58%"
                outerRadius="84%"
                paddingAngle={activeSlices.length > 1 ? 2.5 : 0}
                stroke="#0B0B0C"
                strokeWidth={2}
                isAnimationActive
                animationDuration={650}
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                  const pct = Number(percent ?? 0) * 100;
                  if (pct < 8 || activeSlices.length === 1) return null;
                  const RADIAN = Math.PI / 180;
                  const radius =
                    Number(innerRadius) + (Number(outerRadius) - Number(innerRadius)) * 0.52;
                  const x = Number(cx) + radius * Math.cos(-(midAngle ?? 0) * RADIAN);
                  const y = Number(cy) + radius * Math.sin(-(midAngle ?? 0) * RADIAN);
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
                      {`${pct.toFixed(0)}%`}
                    </text>
                  );
                }}
                labelLine={false}
              >
                {activeSlices.map((slice) => {
                  const isDom = slice.emotion === computedDominant && total > 1;
                  return (
                    <Cell
                      key={slice.emotion}
                      fill={slice.color}
                      stroke={isDom ? '#FFFFFF' : '#0B0B0C'}
                      strokeWidth={isDom ? 2 : 2}
                    />
                  );
                })}
              </Pie>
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
                itemStyle={{ color: '#FFFFFF' }}
                formatter={(
                  value: unknown,
                  name: unknown,
                  props: { payload?: { percentage?: number; emotion?: string } }
                ) => {
                  const domTag =
                    total > 1 && props?.payload?.emotion === computedDominant
                      ? ' · Dominant'
                      : '';
                  return [
                    `${Number(value).toLocaleString()} (${(props?.payload?.percentage ?? 0).toFixed(1)}%)${domTag}`,
                    String(name),
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Centered Total Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums">
              {total.toLocaleString()}
            </span>
            <span className="font-mono text-[10px] tracking-[0.12em] text-[#7E7E88]">
              {total === 1 ? 'record' : 'records'}
            </span>
          </div>
        </div>

        {/* Six-class legend with exact counts and percentages */}
        <div className="min-w-0 space-y-2.5 sm:col-span-5">
          {data.map((item) => {
            const meta = getEmotionMeta(item.emotion);
            const isDom = total > 1 && item.emotion === computedDominant && item.count > 0;
            return (
              <div key={item.emotion} className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{
                      backgroundColor: meta.color,
                      opacity: item.count > 0 ? 1 : 0.28,
                    }}
                  />
                  <span
                    className={`truncate ${
                      isDom
                        ? 'font-semibold text-[#89F336]'
                        : item.count > 0
                          ? 'text-white'
                          : 'text-[#6E6E78]'
                    }`}
                  >
                    {meta.label}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[#A6A6B0] tabular-nums">
                  {item.count.toLocaleString()} · {item.percentage.toFixed(1)}%
                  {isDom ? ' · Top' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {total === 1 && (
        <p className="border-t border-white/[0.06] pt-3 text-xs text-[#A6A6B0]">
          Single observation only (1 record): this chart reflects one detected emotion and does not
          represent a meaningful six-class distribution yet.
        </p>
      )}
    </div>
  );
}
