import { ArrowRight, BarChart3, FileSpreadsheet, MessageSquareText } from 'lucide-react';
import { motion } from 'framer-motion';
import { KpiGrid } from '../components/KpiGrid';
import { EmotionDonutChart } from '../components/charts/EmotionDonutChart';
import { EmotionFrequencyBarChart } from '../components/charts/EmotionFrequencyBarChart';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { PerspectiveCard } from '../components/motion/PerspectiveCard';
import {
  formatEmotionLabel,
  formatTimestamp,
  getEmotionMeta,
} from '../constants/emotions';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  HistoryEvent,
  PageRoute,
  PredictionSourceFilter,
} from '../types/emotiscope';

interface DashboardPageProps {
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  filteredDistribution: AnalyticsDistribution | null;
  sourceFilter: PredictionSourceFilter;
  onSourceFilterChange: (next: PredictionSourceFilter) => void;
  sourceLoading: boolean;
  loading: boolean;
  recentEvents: HistoryEvent[];
  onNavigate: (page: PageRoute) => void;
}

export function DashboardPage({
  summary,
  distribution,
  filteredDistribution,
  sourceFilter,
  onSourceFilterChange,
  sourceLoading,
  loading,
  recentEvents,
  onNavigate,
}: DashboardPageProps) {
  const totalAnalyzed = summary?.total_texts_analyzed ?? 0;

  return (
    <div className="space-y-10">
      {/* Workspace Welcome Banner with Official AffectSignal Logo */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F0F12]/90 bg-architectural-grid p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#89F336]/[0.08] blur-[110px]"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 lg:col-span-7"
          >
            <div className="flex items-center gap-2.5">
              <img
                src="/affectsignal-symbol.png"
                alt="AffectSignal logo"
                className="h-6 w-auto object-contain"
              />
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#89F336]">
                AffectSignal Workspace · Live Command Center
              </p>
            </div>

            <h1 className="max-w-xl font-display text-3xl font-semibold leading-[1.08] tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-[2.75rem]">
              Emotion Intelligence <span className="text-[#89F336]">Dashboard</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#A6A6B0] sm:text-base">
              Monitor live six-class emotion signals, processing throughput, and recent predictions
              from your active backend session, or launch a new text or CSV classification run.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759]"
              >
                New Text Analysis
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('bulk')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-transparent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#89F336]/55 hover:text-[#89F336]"
              >
                Upload Bulk CSV
              </button>
            </div>
          </motion.div>

          {/* Official Supplied AffectSignal Logo Showcase */}
          <div className="lg:col-span-5">
            <PerspectiveCard maxTilt={2.5}>
              <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0C]/95 p-5 sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(137,243,54,0.12),transparent_64%)]"
                />
                <div className="relative flex flex-col items-center justify-center">
                  <img
                    src="/affectsignal-logo.png"
                    alt="AffectSignal logo"
                    className="w-full max-w-[340px] object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-white/[0.08] pt-3 font-mono text-[11px] text-[#8E8E98] tabular-nums">
                    <span>TF-IDF + Linear SVM</span>
                    <span aria-hidden="true" className="text-[#44444C]">
                      ·
                    </span>
                    <span className="text-[#89F336]">
                      {totalAnalyzed.toLocaleString()} {totalAnalyzed === 1 ? 'record' : 'records'}
                    </span>
                  </div>
                </div>
              </div>
            </PerspectiveCard>
          </div>
        </div>
      </section>

      {/* Six Live KPI Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              Session Telemetry Overview
            </h2>
            <p className="mt-1 text-sm text-[#8E8E98]">
              Live metrics update immediately from real predictions made during this backend session.
            </p>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#6E6E78]">
            In-memory · Resets on server restart
          </span>
        </div>

        <KpiGrid summary={summary} loading={loading} />
      </section>

      {/* Chart 1 (Donut) & Chart 2 (Frequency Bar with Source Filter) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BlueprintCard className="p-6" delay={0.08}>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Emotion Distribution
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Six-class share across live session predictions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="text-xs font-medium text-[#89F336] hover:underline"
            >
              Analyze Text
            </button>
          </div>
          <EmotionDonutChart
            data={distribution?.distribution ?? []}
            total={distribution?.total ?? 0}
            height={275}
          />
        </BlueprintCard>

        <BlueprintCard className="p-6" delay={0.12}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Emotion Frequency
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Total prediction count with dominant class highlighted
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#89F336] hover:underline"
            >
              View History
            </button>
          </div>
          <EmotionFrequencyBarChart
            data={filteredDistribution?.distribution ?? distribution?.distribution ?? []}
            dominantEmotion={
              filteredDistribution?.dominant_emotion ?? distribution?.dominant_emotion ?? null
            }
            source={sourceFilter}
            onSourceChange={onSourceFilterChange}
            loading={sourceLoading}
            height={250}
          />
        </BlueprintCard>
      </section>

      {/* Recent Analysis Activity */}
      <BlueprintCard className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Recent Analysis Activity
            </h2>
            <p className="text-xs text-[#8E8E98]">
              Latest emotion classifications recorded in temporary backend memory
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-[#89F336] hover:underline"
          >
            Full History Log →
          </button>
        </div>

        {recentEvents.length === 0 ? (
          <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#0B0B0C] px-4 text-center">
            <p className="text-sm font-medium text-white/80">No recent analysis events yet</p>
            <p className="mt-1 text-xs text-[#7E7E88]">
              Submit text or upload a CSV batch to see live classification records appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  <th className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Emotion
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Source
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Length
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Duration
                  </th>
                  <th className="py-2.5 pl-4 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {recentEvents.slice(0, 6).map((ev) => {
                  const meta = getEmotionMeta(ev.emotion);
                  return (
                    <tr key={ev.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-4 font-medium whitespace-nowrap">
                        <span className="inline-flex items-center gap-2" style={{ color: meta.color }}>
                          <span
                            className="h-2 w-2 rounded-sm"
                            style={{ backgroundColor: meta.color }}
                          />
                          {formatEmotionLabel(ev.emotion)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#A6A6B0] uppercase">
                        {ev.input_type === 'bulk' ? 'Bulk CSV' : 'Single'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[#8E8E98] tabular-nums">
                        {ev.text_length.toLocaleString()} ch
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-white tabular-nums">
                        {ev.processing_time_ms.toFixed(2)} ms
                      </td>
                      <td className="py-2.5 pl-4 text-right font-mono text-[#8E8E98] tabular-nums whitespace-nowrap">
                        {formatTimestamp(ev.timestamp)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </BlueprintCard>

      {/* Quick Workflow Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            page: 'analyze' as PageRoute,
            icon: MessageSquareText,
            title: 'Single Text Analysis',
            desc: 'Inspect an individual message, journal note, or review with instant Linear SVM classification and inline live analytics.',
            cta: 'Open Analyzer',
          },
          {
            page: 'bulk' as PageRoute,
            icon: FileSpreadsheet,
            title: 'Bulk CSV & Batch Compare',
            desc: 'Upload CSV datasets, classify in one vectorized pass, switch between batch and session analytics, and export results.',
            cta: 'Upload CSV',
          },
          {
            page: 'performance' as PageRoute,
            icon: BarChart3,
            title: 'Evaluation & Weights',
            desc: 'Inspect verified classical ML evaluation charts and real Linear SVM TF-IDF feature weights.',
            cta: 'View Evaluation',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <BlueprintCard
              key={item.page}
              delay={0.05 * idx}
              className="flex flex-col justify-between p-6"
            >
              <div>
                <Icon className="h-5 w-5 text-[#89F336]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A6A6B0]">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(item.page)}
                className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#89F336] transition-opacity hover:opacity-80"
              >
                {item.cta}
                <ArrowRight className="h-4 w-4" />
              </button>
            </BlueprintCard>
          );
        })}
      </section>
    </div>
  );
}
