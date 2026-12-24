import { formatEmotionLabel, getEmotionMeta } from '../constants/emotions';
import type { AnalyticsSummary } from '../types/emotiscope';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { BlueprintCard } from './motion/BlueprintCard';

interface KpiGridProps {
  summary: AnalyticsSummary | null;
  loading?: boolean;
}

export function KpiGrid({ summary, loading = false }: KpiGridProps) {
  const total = summary?.total_texts_analyzed ?? 0;
  const joy = summary?.joy_detections ?? 0;
  const sadness = summary?.sadness_detections ?? 0;
  const diversity = summary?.emotion_diversity ?? 0;
  const totalClasses = summary?.total_emotion_classes ?? 6;
  const avgMs = summary?.average_processing_time_ms ?? 0;
  const topEmotion = summary?.most_frequent_emotion ?? null;
  const topMeta = getEmotionMeta(topEmotion);

  const cards = [
    {
      label: 'Total Texts Analyzed',
      highlight: true,
      content: (
        <AnimatedCounter
          value={total}
          className="text-3xl font-semibold tracking-tight text-white"
        />
      ),
      detail:
        total > 0
          ? `${summary?.single_count ?? 0} single · ${summary?.bulk_count ?? 0} bulk`
          : 'Awaiting first analysis',
    },
    {
      label: 'Joy Detections',
      highlight: false,
      content: (
        <AnimatedCounter
          value={joy}
          className="text-3xl font-semibold tracking-tight text-[#89F336]"
        />
      ),
      detail: total > 0 ? `${((joy / total) * 100).toFixed(1)}% of session` : '0.0% of session',
    },
    {
      label: 'Sadness Detections',
      highlight: false,
      content: (
        <AnimatedCounter
          value={sadness}
          className="text-3xl font-semibold tracking-tight text-white"
        />
      ),
      detail:
        total > 0 ? `${((sadness / total) * 100).toFixed(1)}% of session` : '0.0% of session',
    },
    {
      label: 'Dominant Emotion',
      highlight: false,
      content: (
        <span
          className="font-display text-2xl font-semibold tracking-tight"
          style={{ color: topEmotion ? topMeta.color : '#6E6E78' }}
        >
          {topEmotion ? formatEmotionLabel(topEmotion) : 'None yet'}
        </span>
      ),
      detail: topEmotion
        ? `${summary?.most_frequent_count ?? 0} detections`
        : 'No predictions recorded',
    },
    {
      label: 'Emotion Diversity',
      highlight: false,
      content: (
        <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
          <AnimatedCounter value={diversity} />
          <span className="ml-1 text-base font-normal text-[#6E6E78]">/ {totalClasses}</span>
        </span>
      ),
      detail: 'Distinct classes observed',
    },
    {
      label: 'Avg Processing Time',
      highlight: false,
      content: (
        <AnimatedCounter
          value={avgMs}
          decimals={2}
          suffix=" ms"
          className="text-3xl font-semibold tracking-tight text-white"
        />
      ),
      detail: 'TF-IDF transform + SVM',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card, idx) => (
        <div
          key={card.label}
          className="transition-transform duration-200 hover:-translate-y-0.5"
        >
          <BlueprintCard highlight={card.highlight} delay={idx * 0.04} className="p-5">
            <div className="flex items-start justify-between">
              <span className="text-xs font-medium tracking-wide text-[#A6A6B0]">
                {card.label}
              </span>
              {card.highlight && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#89F336]" aria-hidden="true" />
              )}
            </div>
            <div className="mt-3 min-h-[38px]">
              {loading ? (
                <div className="h-8 w-24 animate-pulse rounded bg-white/[0.07]" />
              ) : (
                card.content
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#7E7E88] tabular-nums">
              {card.detail}
            </p>
          </BlueprintCard>
        </div>
      ))}
    </div>
  );
}
