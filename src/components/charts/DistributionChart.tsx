import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getEmotionMeta } from '../../constants/emotions';
import type { DistributionItem } from '../../types/emotiscope';

interface DistributionChartProps {
  data: DistributionItem[];
  height?: number;
}

export function DistributionChart({ data, height = 280 }: DistributionChartProps) {
  const hasData = data.some((d) => d.count > 0);

  if (!hasData) {
    return (
      <div
        style={{ height }}
        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center"
      >
        <p className="text-sm font-medium text-white/80">No predictions recorded yet</p>
        <p className="mt-1 max-w-xs text-xs text-[#8E8E98]">
          Analyze text or upload a CSV to populate live emotion distribution metrics.
        </p>
      </div>
    );
  }

  const chartData = data.map((item) => {
    const meta = getEmotionMeta(item.emotion);
    return {
      ...item,
      name: meta.label,
      color: meta.color,
    };
  });

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#A6A6B0', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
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
              borderColor: 'rgba(255,255,255,0.14)',
              borderRadius: '10px',
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
              color: '#FFFFFF',
            }}
            formatter={(value: unknown, _name: unknown, props: { payload?: { percentage?: number } }) => [
              `${Number(value)} (${(props?.payload?.percentage ?? 0).toFixed(1)}%)`,
              'Detections',
            ]}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={54} animationDuration={650}>
            {chartData.map((entry) => (
              <Cell key={entry.emotion} fill={entry.color} fillOpacity={entry.count > 0 ? 0.92 : 0.25} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
