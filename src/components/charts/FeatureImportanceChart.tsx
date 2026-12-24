import { useEffect, useState } from 'react';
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
import { Info } from 'lucide-react';
import { EMOTION_ORDER, EMOTIONS, getEmotionMeta } from '../../constants/emotions';
import { emotiscopeApi } from '../../services/api';
import type { EmotionLabel, FeatureImportanceResponse } from '../../types/emotiscope';

/**
 * Chart 8 — Linear SVM Feature Importance horizontal bar chart.
 * Reads top 10 positive TF-IDF feature weights directly from the loaded trained model.
 */
export function FeatureImportanceChart() {
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionLabel>('joy');
  const [payload, setPayload] = useState<FeatureImportanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    emotiscopeApi
      .getFeatureImportance(selectedEmotion, 10)
      .then((res) => {
        if (active) setPayload(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load feature weights from the trained model.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedEmotion]);

  const meta = getEmotionMeta(selectedEmotion);
  const chartData = (payload?.features ?? []).map((item) => ({
    ...item,
    weight: Number(item.coefficient.toFixed(4)),
  }));

  return (
    <div className="space-y-5">
      {/* Emotion Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {EMOTION_ORDER.map((em) => {
            const emMeta = EMOTIONS[em];
            const active = selectedEmotion === em;
            return (
              <button
                key={em}
                type="button"
                onClick={() => setSelectedEmotion(em)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#89F336] text-[#0B0B0C]'
                    : 'border border-white/[0.1] text-[#A6A6B0] hover:border-white/[0.25] hover:text-white'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: active ? '#0B0B0C' : emMeta.color }}
                />
                {emMeta.label}
              </button>
            );
          })}
        </div>

        {payload && !loading && (
          <span className="font-mono text-[11px] text-[#7E7E88] tabular-nums">
            Top 10 of {payload.total_positive_features.toLocaleString()} positive features
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-[340px] animate-pulse rounded-lg border border-white/[0.06] bg-white/[0.03]" />
      ) : error ? (
        <div className="flex h-[240px] items-center justify-center rounded-lg border border-[#E86F51]/35 bg-[#E86F51]/10 px-6 text-center text-xs text-[#F4B5A4]">
          {error}
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] text-xs text-[#8E8E98]">
          No positive feature coefficients found for this class.
        </div>
      ) : (
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fill: '#7E7E88', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="feature"
                width={118}
                tick={{ fill: '#FFFFFF', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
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
                formatter={(value: unknown) => [Number(value).toFixed(4), 'SVM Weight']}
              />
              <Bar
                dataKey="weight"
                radius={[0, 6, 6, 0]}
                maxBarSize={24}
                isAnimationActive
                animationDuration={650}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.feature}
                    fill={idx === 0 ? '#89F336' : meta.color}
                    fillOpacity={Math.max(0.45, 1 - idx * 0.055)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex items-start gap-2.5 border-t border-white/[0.08] pt-4 text-xs leading-relaxed text-[#8E8E98]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#89F336]" />
        <span>
          {payload?.note ||
            'These positive coefficients show TF-IDF terms that carry high weight for the selected class in the trained Linear SVM model. They reflect global class-level influence, not causal explanations of individual predictions.'}
        </span>
      </div>
    </div>
  );
}
