import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMOTION_ORDER, formatEmotionLabel } from '../../constants/emotions';
import type { ModelComparisonRow, PerClassMetricRow } from '../../types/emotiscope';

type ComparisonMetric =
  | 'all'
  | 'accuracy'
  | 'precision_macro'
  | 'recall_macro'
  | 'f1_macro'
  | 'f1_weighted';

const METRIC_LABELS: Record<ComparisonMetric, string> = {
  all: 'All Metrics (Grouped)',
  accuracy: 'Accuracy',
  precision_macro: 'Macro Precision',
  recall_macro: 'Macro Recall',
  f1_macro: 'Macro F1',
  f1_weighted: 'Weighted F1',
};

interface ModelComparisonChartProps {
  data: ModelComparisonRow[];
}

/**
 * Chart 6 — Classical Machine Learning Model Comparison (Validation Results).
 * Highlights Linear SVM as the selected model with interactive metric dropdown.
 */
export function ModelComparisonChart({ data }: ModelComparisonChartProps) {
  const [selectedMetric, setSelectedMetric] = useState<ComparisonMetric>('all');

  const toScore = (val: number | null | undefined) => {
    if (val === null || val === undefined) return undefined;
    return Number((val <= 1 ? val : val / 100).toFixed(4));
  };

  const formatted = useMemo(
    () =>
      data
        .filter((row) => !row.model.toLowerCase().includes('linear regression'))
        .map((row) => ({
          model: row.model,
          isSelected: row.model.toLowerCase().includes('linear svm'),
          accuracy: toScore(row.accuracy),
          precision_macro: toScore(row.precision_macro),
          recall_macro: toScore(row.recall_macro),
          f1_macro: toScore(row.f1_macro),
          f1_weighted: toScore(row.f1_weighted),
        })),
    [data]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#7E7E88]">
          Validation results · Linear SVM selected
        </span>

        <label className="flex items-center gap-2 text-xs text-[#A6A6B0]">
          <span>Metric:</span>
          <select
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value as ComparisonMetric)}
            className="rounded-lg border border-white/[0.12] bg-[#0B0B0C] px-2.5 py-1.5 text-xs text-white focus:border-[#89F336]/65 focus:outline-none"
          >
            {Object.entries(METRIC_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formatted} margin={{ top: 12, right: 12, left: -12, bottom: 8 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.06)"
              vertical={false}
            />
            <XAxis
              dataKey="model"
              tick={{ fill: '#A6A6B0', fontSize: 11, fontFamily: 'DM Sans, sans-serif' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 1]}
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
              formatter={(value: unknown) => [Number(value).toFixed(4)]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#A6A6B0' }} />

            {selectedMetric === 'all' ? (
              <>
                <Bar dataKey="accuracy" name="Accuracy" fill="#89F336" radius={[4, 4, 0, 0]} />
                <Bar dataKey="precision_macro" name="Macro Precision" fill="#FFFFFF" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall_macro" name="Macro Recall" fill="#A6A6B0" radius={[4, 4, 0, 0]} />
                <Bar dataKey="f1_macro" name="Macro F1" fill="#73A6D6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="f1_weighted" name="Weighted F1" fill="#6E6E78" radius={[4, 4, 0, 0]} />
              </>
            ) : (
              <Bar
                dataKey={selectedMetric}
                name={METRIC_LABELS[selectedMetric]}
                radius={[6, 6, 0, 0]}
                maxBarSize={58}
                isAnimationActive
                animationDuration={650}
              >
                {formatted.map((entry) => (
                  <Cell
                    key={entry.model}
                    fill={entry.isSelected ? '#89F336' : '#FFFFFF'}
                    fillOpacity={entry.isSelected ? 1 : 0.45}
                  />
                ))}
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface PerClassMetricsChartProps {
  data: PerClassMetricRow[];
}

/**
 * Chart 7 — Emotion-Wise Precision, Recall & F1-Score grouped bar chart.
 * Y-axis strictly between 0 and 1, with emotion filter pills.
 */
export function PerClassMetricsChart({ data }: PerClassMetricsChartProps) {
  const [selectedEmotion, setSelectedEmotion] = useState<string>('all');

  const toScore = (val: number) => Number((val <= 1 ? val : val / 100).toFixed(4));

  const formatted = useMemo(() => {
    const filtered =
      selectedEmotion === 'all'
        ? data
        : data.filter((r) => r.emotion.toLowerCase() === selectedEmotion);
    return filtered.map((row) => ({
      emotionKey: row.emotion.toLowerCase(),
      emotion: formatEmotionLabel(row.emotion),
      precision: toScore(row.precision),
      recall: toScore(row.recall),
      f1: toScore(row.f1_score),
    }));
  }, [data, selectedEmotion]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedEmotion('all')}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
            selectedEmotion === 'all'
              ? 'bg-[#89F336] text-[#0B0B0C]'
              : 'border border-white/[0.1] text-[#8E8E98] hover:text-white'
          }`}
        >
          All Classes
        </button>
        {EMOTION_ORDER.filter((em) =>
          data.some((row) => row.emotion.toLowerCase() === em)
        ).map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => setSelectedEmotion(em)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
              selectedEmotion === em
                ? 'bg-white text-[#0B0B0C]'
                : 'border border-white/[0.1] text-[#8E8E98] hover:text-white'
            }`}
          >
            {formatEmotionLabel(em)}
          </button>
        ))}
      </div>

      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formatted} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.06)"
              vertical={false}
            />
            <XAxis
              dataKey="emotion"
              tick={{ fill: '#A6A6B0', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 1]}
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
              formatter={(value: unknown) => [Number(value).toFixed(4)]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#A6A6B0' }} />
            <Bar
              dataKey="precision"
              name="Precision"
              fill="#89F336"
              radius={[4, 4, 0, 0]}
              isAnimationActive
              animationDuration={650}
            />
            <Bar
              dataKey="recall"
              name="Recall"
              fill="#FFFFFF"
              fillOpacity={0.85}
              radius={[4, 4, 0, 0]}
              isAnimationActive
              animationDuration={650}
            />
            <Bar
              dataKey="f1"
              name="F1-Score"
              fill="#73A6D6"
              radius={[4, 4, 0, 0]}
              isAnimationActive
              animationDuration={650}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
